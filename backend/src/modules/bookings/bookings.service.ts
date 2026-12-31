import type { Request } from 'express';
import type { BookingRequest, BookingStatus, MarketplaceSlug, PublicUser } from '@mosa/shared';
import { getDb, withTransaction } from '../../db/connection.ts';
import { getClientIp, recordAuditEvent } from '../../security/audit.ts';
import { generateSecureToken } from '../../security/crypto.ts';
import { AppError } from '../../security/errors.ts';
import { applyCredibilityDelta } from '../credibility/credibility.service.ts';
import type { CreateBookingInput, UpdateBookingStatusInput } from './bookings.schemas.ts';

export interface BookingRow {
  id: string;
  listing_id: string;
  listing_title: string;
  marketplace: MarketplaceSlug;
  customer_id: string;
  customer_name: string;
  customer_credibility_score: number;
  seller_id: string;
  seller_name: string;
  seller_credibility_score: number;
  preferred_date: string;
  notes: string;
  contact_channel: string;
  status: BookingStatus;
  cancelled_by: string | null;
  created_at: string;
}

export const BOOKING_BASE_SELECT = `
  SELECT
    b.id,
    b.listing_id,
    l.title AS listing_title,
    l.marketplace,
    b.customer_id,
    u.name AS customer_name,
    u.credibility_score AS customer_credibility_score,
    b.seller_id,
    s.name AS seller_name,
    s.credibility_score AS seller_credibility_score,
    b.preferred_date,
    b.notes,
    b.contact_channel,
    b.status,
    b.cancelled_by,
    b.created_at
  FROM bookings b
  INNER JOIN listings l ON l.id = b.listing_id
  INNER JOIN users u ON u.id = b.customer_id
  INNER JOIN users s ON s.id = b.seller_id
`;

export function mapBookingRow(row: BookingRow): BookingRequest {
  return {
    id: row.id,
    listingId: row.listing_id,
    listingTitle: row.listing_title,
    marketplace: row.marketplace,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerCredibilityScore: Number(row.customer_credibility_score ?? 100),
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    sellerCredibilityScore: Number(row.seller_credibility_score ?? 100),
    preferredDate: row.preferred_date,
    notes: row.notes,
    contactChannel: row.contact_channel,
    status: row.status,
    cancelledBy: row.cancelled_by,
    createdAt: row.created_at,
  };
}

export function listCustomerBookings(customerId: string): BookingRequest[] {
  const db = getDb();
  const rows = db
    .prepare(
      `${BOOKING_BASE_SELECT}
       WHERE b.customer_id = ?
       ORDER BY b.created_at DESC`,
    )
    .all(customerId) as unknown as BookingRow[];

  return rows.map(mapBookingRow);
}

export function createBooking(
  customer: PublicUser,
  input: CreateBookingInput,
  ipAddress: string,
): BookingRequest {
  const db = getDb();

  const listing = db
    .prepare(
      `SELECT l.id, l.seller_id, l.title, l.marketplace, l.status,
              u.name AS seller_name, u.credibility_score AS seller_credibility_score
       FROM listings l
       INNER JOIN users u ON u.id = l.seller_id
       WHERE l.id = ?`,
    )
    .get(input.listingId) as
    | {
        id: string;
        seller_id: string;
        title: string;
        marketplace: MarketplaceSlug;
        status: string;
        seller_name: string;
        seller_credibility_score: number;
      }
    | undefined;

  if (!listing || listing.status !== 'approved') {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing is unavailable for booking.');
  }

  if (listing.seller_id === customer.id) {
    throw new AppError(400, 'CANNOT_BOOK_OWN_LISTING', 'You cannot book your own listing.');
  }

  const bookingId = `bkg_${generateSecureToken(12)}`;
  const nowIso = new Date().toISOString();

  db.prepare(
    `INSERT INTO bookings (
      id, listing_id, customer_id, seller_id, preferred_date,
      notes, contact_channel, status, cancelled_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NULL, ?)`,
  ).run(
    bookingId,
    listing.id,
    customer.id,
    listing.seller_id,
    input.preferredDate,
    input.notes,
    input.contactChannel,
    nowIso,
  );

  recordAuditEvent({
    eventType: 'BOOKING_CREATED',
    actorUserId: customer.id,
    actorRole: customer.role,
    ipAddress,
    targetType: 'booking',
    targetId: bookingId,
    outcome: 'success',
    detail: { listingId: listing.id, sellerId: listing.seller_id },
  });

  return {
    id: bookingId,
    listingId: listing.id,
    listingTitle: listing.title,
    marketplace: listing.marketplace,
    customerId: customer.id,
    customerName: customer.name,
    customerCredibilityScore: customer.credibilityScore,
    sellerId: listing.seller_id,
    sellerName: listing.seller_name,
    sellerCredibilityScore: Number(listing.seller_credibility_score ?? 100),
    preferredDate: input.preferredDate,
    notes: input.notes,
    contactChannel: input.contactChannel,
    status: 'pending',
    cancelledBy: null,
    createdAt: nowIso,
  };
}

const TERMINAL_STATUSES = new Set<BookingStatus>([
  'completed',
  'cancelled',
  'no_show',
  'unfulfilled',
]);

export function updateBookingStatus(
  req: Request,
  bookingId: string,
  input: UpdateBookingStatusInput,
): BookingRequest {
  const actor = req.user;
  if (!actor) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
  }

  const db = getDb();
  const row = db
    .prepare(
      `${BOOKING_BASE_SELECT}
       WHERE b.id = ?`,
    )
    .get(bookingId) as BookingRow | undefined;

  if (!row) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
  }

  const isAdmin = actor.role === 'admin';
  const isSellerOwner = actor.id === row.seller_id;
  const isCustomerOwner = actor.id === row.customer_id;
  const ipAddress = getClientIp(req);

  if (!isAdmin && !isSellerOwner && !isCustomerOwner) {
    recordAuditEvent({
      eventType: 'ACCESS_DENIED',
      actorUserId: actor.id,
      actorRole: actor.role,
      ipAddress,
      targetType: 'booking',
      targetId: bookingId,
      outcome: 'denied',
      detail: { reason: 'idor_booking_mutation' },
    });
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to update this booking.');
  }

  if (input.status === 'pending') {
    throw new AppError(400, 'INVALID_BOOKING_TRANSITION', 'Cannot revert booking to pending.');
  }

  if (TERMINAL_STATUSES.has(row.status)) {
    throw new AppError(
      409,
      'INVALID_BOOKING_TRANSITION',
      `Cannot modify a booking that is already ${row.status}.`,
    );
  }

  // Role-specific transition authorization
  if (isCustomerOwner && !isAdmin && !isSellerOwner) {
    if (input.status !== 'cancelled' && input.status !== 'unfulfilled') {
      recordAuditEvent({
        eventType: 'ACCESS_DENIED',
        actorUserId: actor.id,
        actorRole: actor.role,
        ipAddress,
        targetType: 'booking',
        targetId: bookingId,
        outcome: 'denied',
        detail: { reason: 'customer_attempted_privileged_status', requestedStatus: input.status },
      });
      throw new AppError(
        403,
        'FORBIDDEN',
        'Customers can only cancel or report an unfulfilled accepted order.',
      );
    }

    if (input.status === 'unfulfilled' && row.status !== 'accepted') {
      throw new AppError(
        409,
        'INVALID_BOOKING_TRANSITION',
        'Only accepted bookings can be reported as unfulfilled.',
      );
    }
  } else {
    // Seller or Admin transition rules
    if (input.status === 'no_show' && row.status !== 'accepted') {
      throw new AppError(
        409,
        'INVALID_BOOKING_TRANSITION',
        'Only accepted bookings can be marked as no-show.',
      );
    }
    if (input.status === 'completed' && row.status !== 'accepted' && !isAdmin) {
      throw new AppError(
        409,
        'INVALID_BOOKING_TRANSITION',
        'Accept the booking before marking it completed.',
      );
    }
  }

  const cancelledBy =
    input.status === 'cancelled' || input.status === 'no_show' || input.status === 'unfulfilled'
      ? actor.id
      : null;

  withTransaction(db, () => {
    db.prepare('UPDATE bookings SET status = ?, cancelled_by = ? WHERE id = ?').run(
      input.status,
      cancelledBy,
      bookingId,
    );

    // Credibility Score Engine (0..100)
    if (input.status === 'cancelled') {
      if (isCustomerOwner && !isSellerOwner && !isAdmin) {
        const penalty = row.status === 'accepted' ? -10 : -5;
        const reason =
          row.status === 'accepted'
            ? 'Late cancellation after seller accepted booking'
            : 'Cancelled pending booking';
        applyCredibilityDelta({
          userId: row.customer_id,
          bookingId,
          eventType: row.status === 'accepted' ? 'CUSTOMER_CANCEL_ACCEPTED' : 'CUSTOMER_CANCEL_PENDING',
          delta: penalty,
          reason,
          actorUserId: actor.id,
          actorRole: actor.role,
          ipAddress,
        });
      } else if (isSellerOwner) {
        applyCredibilityDelta({
          userId: row.seller_id,
          bookingId,
          eventType: 'SELLER_CANCELLED_ORDER',
          delta: -8,
          reason: 'Seller cancelled or declined an active customer booking',
          actorUserId: actor.id,
          actorRole: actor.role,
          ipAddress,
        });
      }
    } else if (input.status === 'no_show') {
      applyCredibilityDelta({
        userId: row.customer_id,
        bookingId,
        eventType: 'CUSTOMER_NO_SHOW',
        delta: -12,
        reason: 'Buyer missed confirmed appointment / pickup',
        actorUserId: actor.id,
        actorRole: actor.role,
        ipAddress,
      });
    } else if (input.status === 'unfulfilled') {
      applyCredibilityDelta({
        userId: row.seller_id,
        bookingId,
        eventType: 'SELLER_UNFULFILLED',
        delta: -15,
        reason: 'Seller failed to deliver / fulfill confirmed order',
        actorUserId: actor.id,
        actorRole: actor.role,
        ipAddress,
      });
    } else if (input.status === 'completed') {
      applyCredibilityDelta({
        userId: row.seller_id,
        bookingId,
        eventType: 'ORDER_COMPLETED',
        delta: 2,
        reason: 'Order successfully completed',
        actorUserId: actor.id,
        actorRole: actor.role,
        ipAddress,
      });
      applyCredibilityDelta({
        userId: row.customer_id,
        bookingId,
        eventType: 'ORDER_COMPLETED',
        delta: 2,
        reason: 'Order successfully completed',
        actorUserId: actor.id,
        actorRole: actor.role,
        ipAddress,
      });
    }
  });

  recordAuditEvent({
    eventType: 'BOOKING_STATUS_CHANGED',
    actorUserId: actor.id,
    actorRole: actor.role,
    ipAddress,
    targetType: 'booking',
    targetId: bookingId,
    outcome: 'success',
    detail: { fromStatus: row.status, toStatus: input.status },
  });

  const refreshed = db
    .prepare(`${BOOKING_BASE_SELECT} WHERE b.id = ?`)
    .get(bookingId) as unknown as BookingRow;

  return mapBookingRow(refreshed);
}

