import type { ListingItem } from '@mosa/shared';
import { getDb } from '../../db/connection.ts';
import { AppError } from '../../security/errors.ts';
import { type ListingRow, mapListingRow } from '../listings/listings.service.ts';

export function listSavedItems(userId: string): {
  items: ListingItem[];
  listingIds: string[];
} {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        l.id,
        l.slug,
        l.seller_id,
        u.name AS seller_name,
        u.verified_seller AS seller_verified,
        l.marketplace,
        l.category_group,
        l.subcategory,
        l.title,
        l.title_ru,
        l.summary,
        l.summary_ru,
        l.description,
        l.description_ru,
        l.price_rub,
        l.price_unit,
        l.action_mode,
        l.location_hub,
        l.location_zone,
        l.languages_json,
        l.communities_json,
        l.intentions_json,
        l.tags_json,
        l.photos_json,
        l.featured,
        l.launch_priority_category,
        l.status,
        l.rating_avg,
        l.rating_count,
        l.created_at
      FROM saved_items s
      INNER JOIN listings l ON l.id = s.listing_id
      INNER JOIN users u ON u.id = l.seller_id
      WHERE s.user_id = ? AND l.status = 'approved'
      ORDER BY s.created_at DESC`,
    )
    .all(userId) as unknown as ListingRow[];

  const items = rows.map(mapListingRow);
  return {
    items,
    listingIds: items.map((item) => item.id),
  };
}

export function saveListing(
  userId: string,
  listingId: string,
): { saved: true; listingId: string; created: boolean } {
  const db = getDb();

  const listing = db
    .prepare('SELECT id, status FROM listings WHERE id = ?')
    .get(listingId) as { id: string; status: string } | undefined;

  if (!listing || listing.status !== 'approved') {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');
  }

  const nowIso = new Date().toISOString();
  const result = db
    .prepare(
      'INSERT OR IGNORE INTO saved_items (user_id, listing_id, created_at) VALUES (?, ?, ?)',
    )
    .run(userId, listingId, nowIso);

  return {
    saved: true,
    listingId,
    created: Number(result.changes) > 0,
  };
}

export function removeSavedListing(
  userId: string,
  listingId: string,
): { saved: false; listingId: string } {
  const db = getDb();
  db.prepare('DELETE FROM saved_items WHERE user_id = ? AND listing_id = ?').run(
    userId,
    listingId,
  );
  return {
    saved: false,
    listingId,
  };
}
