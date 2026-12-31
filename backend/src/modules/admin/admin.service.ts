import type { SQLInputValue } from '../../db/types.ts';
import type { AdInquiry, AdSlot, ListingItem, PublicUser } from '@mosa/shared';
import { getDb, withTransaction } from '../../db/connection.ts';
import { type AuditLogEntry, type AuditOutcome, recordAuditEvent } from '../../security/audit.ts';
import { AppError } from '../../security/errors.ts';
import {
  type AdInquiryRow,
  type AdSlotRow,
  mapAdInquiryRow,
  mapAdSlotRow,
} from '../ads/ads.service.ts';
import {
  LISTING_BASE_SELECT,
  type ListingRow,
  mapListingRow,
} from '../listings/listings.service.ts';
import type {
  AdminInquiriesQueryInput,
  AdminListingsQueryInput,
  AuditLogsQueryInput,
  ModerateListingInput,
  ReviewAdInquiryInput,
  UpdateAdSlotInput,
} from './admin.schemas.ts';

interface AuditLogRow {
  id: string;
  event_type: string;
  actor_user_id: string | null;
  actor_role: string | null;
  ip_address: string | null;
  target_type: string | null;
  target_id: string | null;
  outcome: AuditOutcome;
  detail_json: string;
  created_at: string;
}

function mapAuditLogRow(row: AuditLogRow): AuditLogEntry {
  let detail: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(row.detail_json);
    if (parsed && typeof parsed === 'object') {
      detail = parsed as Record<string, unknown>;
    }
  } catch {
    detail = {};
  }

  return {
    id: row.id,
    eventType: row.event_type,
    actorUserId: row.actor_user_id,
    actorRole: row.actor_role,
    ipAddress: row.ip_address,
    targetType: row.target_type,
    targetId: row.target_id,
    outcome: row.outcome,
    detail,
    createdAt: row.created_at,
  };
}

export interface AdminOverviewData {
  counts: {
    users: number;
    sellers: number;
    customers: number;
    approvedListings: number;
    pendingListings: number;
    rejectedListings: number;
    pausedListings: number;
    bookings: number;
    reviews: number;
    openAdSlots: number;
    occupiedAdSlots: number;
    newAdInquiries: number;
    auditEvents: number;
  };
  recentAuditLogs: AuditLogEntry[];
}

export function getAdminOverview(): AdminOverviewData {
  const db = getDb();

  const countScalar = (sql: string): number => {
    const row = db.prepare(sql).get() as { cnt: number };
    return Number(row.cnt ?? 0);
  };

  const recentAuditRows = db
    .prepare(
      `SELECT
        id, event_type, actor_user_id, actor_role, ip_address,
        target_type, target_id, outcome, detail_json, created_at
       FROM audit_logs
       ORDER BY created_at DESC
       LIMIT 15`,
    )
    .all() as unknown as AuditLogRow[];

  return {
    counts: {
      users: countScalar('SELECT COUNT(*) AS cnt FROM users'),
      sellers: countScalar("SELECT COUNT(*) AS cnt FROM users WHERE role = 'seller'"),
      customers: countScalar("SELECT COUNT(*) AS cnt FROM users WHERE role = 'customer'"),
      approvedListings: countScalar("SELECT COUNT(*) AS cnt FROM listings WHERE status = 'approved'"),
      pendingListings: countScalar("SELECT COUNT(*) AS cnt FROM listings WHERE status = 'pending'"),
      rejectedListings: countScalar("SELECT COUNT(*) AS cnt FROM listings WHERE status = 'rejected'"),
      pausedListings: countScalar("SELECT COUNT(*) AS cnt FROM listings WHERE status = 'paused'"),
      bookings: countScalar('SELECT COUNT(*) AS cnt FROM bookings'),
      reviews: countScalar('SELECT COUNT(*) AS cnt FROM reviews'),
      openAdSlots: countScalar("SELECT COUNT(*) AS cnt FROM ad_slots WHERE status = 'open'"),
      occupiedAdSlots: countScalar("SELECT COUNT(*) AS cnt FROM ad_slots WHERE status = 'occupied'"),
      newAdInquiries: countScalar("SELECT COUNT(*) AS cnt FROM ad_inquiries WHERE status = 'new'"),
      auditEvents: countScalar('SELECT COUNT(*) AS cnt FROM audit_logs'),
    },
    recentAuditLogs: recentAuditRows.map(mapAuditLogRow),
  };
}

export function listAdminListings(filters: AdminListingsQueryInput): ListingItem[] {
  const db = getDb();
  const conditions: string[] = [];
  const params: SQLInputValue[] = [];

  if (filters.status) {
    conditions.push('l.status = ?');
    params.push(filters.status);
  }
  if (filters.marketplace) {
    conditions.push('l.marketplace = ?');
    params.push(filters.marketplace);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(
      `${LISTING_BASE_SELECT}
       ${whereClause}
       ORDER BY
         CASE l.status
           WHEN 'pending' THEN 1
           WHEN 'approved' THEN 2
           WHEN 'paused' THEN 3
           ELSE 4
         END ASC,
         l.created_at DESC`,
    )
    .all(...params) as unknown as ListingRow[];

  return rows.map(mapListingRow);
}

export function moderateListing(
  admin: PublicUser,
  listingId: string,
  input: ModerateListingInput,
  ipAddress: string,
): ListingItem {
  const db = getDb();
  const existing = db
    .prepare('SELECT id, seller_id, status, featured FROM listings WHERE id = ?')
    .get(listingId) as
    | { id: string; seller_id: string; status: string; featured: number }
    | undefined;

  if (!existing) {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');
  }

  withTransaction(db, () => {
    const nextFeatured =
      input.featured !== undefined ? (input.featured ? 1 : 0) : existing.featured;

    db.prepare('UPDATE listings SET status = ?, featured = ? WHERE id = ?').run(
      input.status,
      nextFeatured,
      listingId,
    );

    if (input.verifySeller !== undefined) {
      db.prepare('UPDATE users SET verified_seller = ? WHERE id = ?').run(
        input.verifySeller ? 1 : 0,
        existing.seller_id,
      );
    }
  });

  recordAuditEvent({
    eventType: 'LISTING_MODERATED',
    actorUserId: admin.id,
    actorRole: admin.role,
    ipAddress,
    targetType: 'listing',
    targetId: listingId,
    outcome: 'success',
    detail: {
      fromStatus: existing.status,
      toStatus: input.status,
      featured: input.featured,
      verifySeller: input.verifySeller,
      reason: input.reason ?? null,
    },
  });

  const updated = db
    .prepare(`${LISTING_BASE_SELECT} WHERE l.id = ?`)
    .get(listingId) as unknown as ListingRow;

  return mapListingRow(updated);
}

export function listAdInquiries(filters: AdminInquiriesQueryInput): AdInquiry[] {
  const db = getDb();
  const conditions: string[] = [];
  const params: SQLInputValue[] = [];

  if (filters.status) {
    conditions.push('status = ?');
    params.push(filters.status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT
        id, slot_key, business_name, contact_name, contact_email,
        target_url, pitch, budget_tier, status, created_at
       FROM ad_inquiries
       ${whereClause}
       ORDER BY created_at DESC`,
    )
    .all(...params) as unknown as AdInquiryRow[];

  return rows.map(mapAdInquiryRow);
}

export function reviewAdInquiry(
  admin: PublicUser,
  inquiryId: string,
  input: ReviewAdInquiryInput,
  ipAddress: string,
): AdInquiry {
  const db = getDb();
  const existing = db
    .prepare(
      `SELECT
        id, slot_key, business_name, contact_name, contact_email,
        target_url, pitch, budget_tier, status, created_at
       FROM ad_inquiries
       WHERE id = ?`,
    )
    .get(inquiryId) as AdInquiryRow | undefined;

  if (!existing) {
    throw new AppError(404, 'AD_INQUIRY_NOT_FOUND', 'Ad inquiry not found.');
  }

  db.prepare('UPDATE ad_inquiries SET status = ? WHERE id = ?').run(input.status, inquiryId);

  recordAuditEvent({
    eventType: 'AD_INQUIRY_REVIEWED',
    actorUserId: admin.id,
    actorRole: admin.role,
    ipAddress,
    targetType: 'ad_inquiry',
    targetId: inquiryId,
    outcome: 'success',
    detail: {
      fromStatus: existing.status,
      toStatus: input.status,
      reason: input.reason ?? null,
    },
  });

  return mapAdInquiryRow({
    ...existing,
    status: input.status,
  });
}

export function updateAdSlot(
  admin: PublicUser,
  slotKey: string,
  input: UpdateAdSlotInput,
  ipAddress: string,
): AdSlot {
  const db = getDb();
  const existing = db
    .prepare(
      `SELECT
        id, slot_key, title, placement, price_weekly_rub, status,
        advertiser_name, tagline, tagline_ru, badge_text, cta_url,
        icon_emoji, accent_hex, marketplace_scope, impressions, clicks
       FROM ad_slots
       WHERE slot_key = ?`,
    )
    .get(slotKey) as AdSlotRow | undefined;

  if (!existing) {
    throw new AppError(404, 'AD_SLOT_NOT_FOUND', 'Ad slot not found.');
  }

  const updates: string[] = [];
  const params: SQLInputValue[] = [];

  if (input.status !== undefined) {
    updates.push('status = ?');
    params.push(input.status);
  }
  if (input.title !== undefined) {
    updates.push('title = ?');
    params.push(input.title);
  }
  if (input.advertiserName !== undefined) {
    updates.push('advertiser_name = ?');
    params.push(input.advertiserName);
  }
  if (input.tagline !== undefined) {
    updates.push('tagline = ?');
    params.push(input.tagline);
  }
  if (input.taglineRu !== undefined) {
    updates.push('tagline_ru = ?');
    params.push(input.taglineRu);
  }
  if (input.badgeText !== undefined) {
    updates.push('badge_text = ?');
    params.push(input.badgeText);
  }
  if (input.ctaUrl !== undefined) {
    updates.push('cta_url = ?');
    params.push(input.ctaUrl);
  }
  if (input.iconEmoji !== undefined) {
    updates.push('icon_emoji = ?');
    params.push(input.iconEmoji);
  }
  if (input.accentHex !== undefined) {
    updates.push('accent_hex = ?');
    params.push(input.accentHex);
  }
  if (input.marketplaceScope !== undefined) {
    updates.push('marketplace_scope = ?');
    params.push(input.marketplaceScope);
  }
  if (input.priceWeeklyRub !== undefined) {
    updates.push('price_weekly_rub = ?');
    params.push(input.priceWeeklyRub);
  }

  if (updates.length > 0) {
    db.prepare(`UPDATE ad_slots SET ${updates.join(', ')} WHERE slot_key = ?`).run(
      ...params,
      slotKey,
    );

    recordAuditEvent({
      eventType: 'AD_SLOT_UPDATED',
      actorUserId: admin.id,
      actorRole: admin.role,
      ipAddress,
      targetType: 'ad_slot',
      targetId: slotKey,
      outcome: 'success',
      detail: { fieldsUpdated: updates.length },
    });
  }

  const updated = db
    .prepare(
      `SELECT
        id, slot_key, title, placement, price_weekly_rub, status,
        advertiser_name, tagline, tagline_ru, badge_text, cta_url,
        icon_emoji, accent_hex, marketplace_scope, impressions, clicks
       FROM ad_slots
       WHERE slot_key = ?`,
    )
    .get(slotKey) as unknown as AdSlotRow;

  return mapAdSlotRow(updated);
}

export function listAuditLogs(filters: AuditLogsQueryInput): AuditLogEntry[] {
  const db = getDb();
  const conditions: string[] = [];
  const params: SQLInputValue[] = [];

  if (filters.eventType) {
    conditions.push('event_type = ?');
    params.push(filters.eventType);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT
        id, event_type, actor_user_id, actor_role, ip_address,
        target_type, target_id, outcome, detail_json, created_at
       FROM audit_logs
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .all(...params, filters.limit) as unknown as AuditLogRow[];

  return rows.map(mapAuditLogRow);
}
