import type { Request } from 'express';
import type { SQLInputValue } from '../../db/types.ts';
import type { BookingRequest, ListingItem, PublicUser } from '@mosa/shared';
import { getDb } from '../../db/connection.ts';
import { getClientIp, recordAuditEvent } from '../../security/audit.ts';
import { generateSecureToken } from '../../security/crypto.ts';
import { AppError } from '../../security/errors.ts';
import { assertOwnerOrAdmin } from '../../security/rbac.ts';
import {
  BOOKING_BASE_SELECT,
  type BookingRow,
  mapBookingRow,
} from '../bookings/bookings.service.ts';
import {
  LISTING_BASE_SELECT,
  type ListingRow,
  mapListingRow,
} from '../listings/listings.service.ts';
import type {
  CreateSellerListingInput,
  UpdateSellerListingInput,
} from './seller.schemas.ts';

function buildUniqueSlug(title: string): string {
  const db = getDb();
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'mosa-listing';

  const existing = db.prepare('SELECT id FROM listings WHERE slug = ?').get(base);
  if (!existing) {
    return base;
  }

  return `${base}-${generateSecureToken(4).toLowerCase()}`;
}

function getListingRowOrThrow(listingId: string): ListingRow {
  const db = getDb();
  const row = db
    .prepare(`${LISTING_BASE_SELECT} WHERE l.id = ?`)
    .get(listingId) as ListingRow | undefined;

  if (!row) {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');
  }
  return row;
}

export function listSellerListings(sellerId: string): ListingItem[] {
  const db = getDb();
  const rows = db
    .prepare(
      `${LISTING_BASE_SELECT}
       WHERE l.seller_id = ?
       ORDER BY l.created_at DESC`,
    )
    .all(sellerId) as unknown as ListingRow[];

  return rows.map(mapListingRow);
}

export function createSellerListing(
  seller: PublicUser,
  input: CreateSellerListingInput,
  ipAddress: string,
): ListingItem {
  const db = getDb();
  const id = `lst_${generateSecureToken(12)}`;
  const slug = buildUniqueSlug(input.title);
  const nowIso = new Date().toISOString();

  const titleRu = input.titleRu && input.titleRu.length > 0 ? input.titleRu : input.title;
  const summaryRu = input.summaryRu && input.summaryRu.length > 0 ? input.summaryRu : input.summary;
  const descriptionRu =
    input.descriptionRu && input.descriptionRu.length > 0
      ? input.descriptionRu
      : input.description;

  // Always force seller_id = authenticated seller, status = 'pending', featured = 0.
  db.prepare(
    `INSERT INTO listings (
      id, slug, seller_id, marketplace, category_group, subcategory,
      title, title_ru, summary, summary_ru, description, description_ru,
      price_rub, price_unit, action_mode, location_hub, location_zone,
      languages_json, communities_json, intentions_json, tags_json, photos_json,
      featured, launch_priority_category, status, rating_avg, rating_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'pending', 0, 0, ?)`,
  ).run(
    id,
    slug,
    seller.id,
    input.marketplace,
    input.categoryGroup,
    input.subcategory,
    input.title,
    titleRu,
    input.summary,
    summaryRu,
    input.description,
    descriptionRu,
    input.priceRub,
    input.priceUnit,
    input.actionMode,
    input.locationHub,
    input.locationZone,
    JSON.stringify(input.languages),
    JSON.stringify(input.communities),
    JSON.stringify(input.intentions),
    JSON.stringify(input.tags),
    JSON.stringify(input.photos ?? []),
    input.launchPriorityCategory ?? null,
    nowIso,
  );

  recordAuditEvent({
    eventType: 'LISTING_CREATED',
    actorUserId: seller.id,
    actorRole: seller.role,
    ipAddress,
    targetType: 'listing',
    targetId: id,
    outcome: 'success',
    detail: { marketplace: input.marketplace, status: 'pending' },
  });

  return mapListingRow(getListingRowOrThrow(id));
}

export function updateSellerListing(
  req: Request,
  listingId: string,
  input: UpdateSellerListingInput,
): ListingItem {
  const existing = getListingRowOrThrow(listingId);
  assertOwnerOrAdmin(req, existing.seller_id, 'listing', listingId);

  const updates: string[] = [];
  const params: SQLInputValue[] = [];

  if (input.marketplace !== undefined) {
    updates.push('marketplace = ?');
    params.push(input.marketplace);
  }
  if (input.categoryGroup !== undefined) {
    updates.push('category_group = ?');
    params.push(input.categoryGroup);
  }
  if (input.subcategory !== undefined) {
    updates.push('subcategory = ?');
    params.push(input.subcategory);
  }
  if (input.title !== undefined) {
    updates.push('title = ?');
    params.push(input.title);
  }
  if (input.titleRu !== undefined) {
    updates.push('title_ru = ?');
    params.push(input.titleRu);
  }
  if (input.summary !== undefined) {
    updates.push('summary = ?');
    params.push(input.summary);
  }
  if (input.summaryRu !== undefined) {
    updates.push('summary_ru = ?');
    params.push(input.summaryRu);
  }
  if (input.description !== undefined) {
    updates.push('description = ?');
    params.push(input.description);
  }
  if (input.descriptionRu !== undefined) {
    updates.push('description_ru = ?');
    params.push(input.descriptionRu);
  }
  if (input.priceRub !== undefined) {
    updates.push('price_rub = ?');
    params.push(input.priceRub);
  }
  if (input.priceUnit !== undefined) {
    updates.push('price_unit = ?');
    params.push(input.priceUnit);
  }
  if (input.actionMode !== undefined) {
    updates.push('action_mode = ?');
    params.push(input.actionMode);
  }
  if (input.locationHub !== undefined) {
    updates.push('location_hub = ?');
    params.push(input.locationHub);
  }
  if (input.locationZone !== undefined) {
    updates.push('location_zone = ?');
    params.push(input.locationZone);
  }
  if (input.languages !== undefined) {
    updates.push('languages_json = ?');
    params.push(JSON.stringify(input.languages));
  }
  if (input.communities !== undefined) {
    updates.push('communities_json = ?');
    params.push(JSON.stringify(input.communities));
  }
  if (input.intentions !== undefined) {
    updates.push('intentions_json = ?');
    params.push(JSON.stringify(input.intentions));
  }
  if (input.tags !== undefined) {
    updates.push('tags_json = ?');
    params.push(JSON.stringify(input.tags));
  }
  if (input.photos !== undefined) {
    updates.push('photos_json = ?');
    params.push(JSON.stringify(input.photos));
  }
  if (input.launchPriorityCategory !== undefined) {
    updates.push('launch_priority_category = ?');
    params.push(input.launchPriorityCategory);
  }
  if (input.status !== undefined) {
    updates.push('status = ?');
    params.push(input.status);
  }

  if (updates.length > 0) {
    const db = getDb();
    db.prepare(`UPDATE listings SET ${updates.join(', ')} WHERE id = ?`).run(
      ...params,
      listingId,
    );

    recordAuditEvent({
      eventType: 'LISTING_UPDATED',
      actorUserId: req.user!.id,
      actorRole: req.user!.role,
      ipAddress: getClientIp(req),
      targetType: 'listing',
      targetId: listingId,
      outcome: 'success',
      detail: { fieldsUpdated: updates.length },
    });
  }

  return mapListingRow(getListingRowOrThrow(listingId));
}

export function deleteSellerListing(
  req: Request,
  listingId: string,
): { deleted: true; id: string } {
  const existing = getListingRowOrThrow(listingId);
  assertOwnerOrAdmin(req, existing.seller_id, 'listing', listingId);

  const db = getDb();
  db.prepare('DELETE FROM listings WHERE id = ?').run(listingId);

  recordAuditEvent({
    eventType: 'LISTING_DELETED',
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    ipAddress: getClientIp(req),
    targetType: 'listing',
    targetId: listingId,
    outcome: 'success',
    detail: { title: existing.title },
  });

  return { deleted: true, id: listingId };
}

export function listSellerBookings(sellerId: string): BookingRequest[] {
  const db = getDb();
  const rows = db
    .prepare(
      `${BOOKING_BASE_SELECT}
       WHERE b.seller_id = ?
       ORDER BY b.created_at DESC`,
    )
    .all(sellerId) as unknown as BookingRow[];

  return rows.map(mapBookingRow);
}
