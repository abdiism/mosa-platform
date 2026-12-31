import type { PublicUser, ReviewItem } from '@mosa/shared';
import { getDb, withTransaction } from '../../db/connection.ts';
import { recordAuditEvent } from '../../security/audit.ts';
import { generateSecureToken } from '../../security/crypto.ts';
import { AppError } from '../../security/errors.ts';
import type { CreateReviewInput } from './reviews.schemas.ts';

interface ReviewRow {
  id: string;
  listing_id: string;
  author_id: string;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

function mapReviewRow(row: ReviewRow): ReviewItem {
  return {
    id: row.id,
    listingId: row.listing_id,
    authorId: row.author_id,
    authorName: row.author_name,
    rating: Number(row.rating),
    comment: row.comment,
    createdAt: row.created_at,
  };
}

export function listReviewsForListing(
  listingId: string,
  viewer?: PublicUser,
): { items: ReviewItem[]; ratingAvg: number; ratingCount: number } {
  const db = getDb();

  const listing = db
    .prepare(
      `SELECT id, seller_id, status, rating_avg, rating_count
       FROM listings
       WHERE id = ?`,
    )
    .get(listingId) as
    | {
        id: string;
        seller_id: string;
        status: string;
        rating_avg: number;
        rating_count: number;
      }
    | undefined;

  const isPrivileged =
    viewer && listing && (viewer.role === 'admin' || viewer.id === listing.seller_id);

  if (!listing || (listing.status !== 'approved' && !isPrivileged)) {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');
  }

  const rows = db
    .prepare(
      `SELECT
        r.id,
        r.listing_id,
        r.author_id,
        u.name AS author_name,
        r.rating,
        r.comment,
        r.created_at
      FROM reviews r
      INNER JOIN users u ON u.id = r.author_id
      WHERE r.listing_id = ?
      ORDER BY r.created_at DESC`,
    )
    .all(listingId) as unknown as ReviewRow[];

  return {
    items: rows.map(mapReviewRow),
    ratingAvg: Number(listing.rating_avg ?? 0),
    ratingCount: Number(listing.rating_count ?? 0),
  };
}

export function createReview(
  author: PublicUser,
  input: CreateReviewInput,
  ipAddress: string,
): { review: ReviewItem; ratingAvg: number; ratingCount: number } {
  const db = getDb();

  const listing = db
    .prepare('SELECT id, seller_id, status FROM listings WHERE id = ?')
    .get(input.listingId) as { id: string; seller_id: string; status: string } | undefined;

  if (!listing || listing.status !== 'approved') {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing is not available for review.');
  }

  if (listing.seller_id === author.id) {
    throw new AppError(403, 'SELF_REVIEW_FORBIDDEN', 'Sellers cannot review their own listings.');
  }

  const reviewId = `rev_${generateSecureToken(12)}`;
  const nowIso = new Date().toISOString();

  const stats = withTransaction(db, () => {
    db.prepare(
      `INSERT INTO reviews (id, listing_id, author_id, rating, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(reviewId, listing.id, author.id, input.rating, input.comment, nowIso);

    const agg = db
      .prepare(
        `SELECT
          ROUND(AVG(rating), 2) AS avg_rating,
          COUNT(*) AS total_reviews
         FROM reviews
         WHERE listing_id = ?`,
      )
      .get(listing.id) as { avg_rating: number | null; total_reviews: number };

    const ratingAvg = Number(agg.avg_rating ?? 0);
    const ratingCount = Number(agg.total_reviews ?? 0);

    db.prepare('UPDATE listings SET rating_avg = ?, rating_count = ? WHERE id = ?').run(
      ratingAvg,
      ratingCount,
      listing.id,
    );

    return { ratingAvg, ratingCount };
  });

  recordAuditEvent({
    eventType: 'REVIEW_CREATED',
    actorUserId: author.id,
    actorRole: author.role,
    ipAddress,
    targetType: 'review',
    targetId: reviewId,
    outcome: 'success',
    detail: { listingId: listing.id, rating: input.rating },
  });

  return {
    review: {
      id: reviewId,
      listingId: listing.id,
      authorId: author.id,
      authorName: author.name,
      rating: input.rating,
      comment: input.comment,
      createdAt: nowIso,
    },
    ratingAvg: stats.ratingAvg,
    ratingCount: stats.ratingCount,
  };
}
