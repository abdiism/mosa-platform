import type { SQLInputValue } from '../../db/types.ts';
import type {
  AdInquiry,
  AdInquiryStatus,
  AdPlacement,
  AdSlot,
  AdSlotStatus,
  MarketplaceSlug,
} from '@mosa/shared';
import { getDb } from '../../db/connection.ts';
import { recordAuditEvent } from '../../security/audit.ts';
import { generateSecureToken } from '../../security/crypto.ts';
import { AppError } from '../../security/errors.ts';
import type { AdSlotsQueryInput, CreateAdInquiryInput } from './ads.schemas.ts';

export interface AdSlotRow {
  id: string;
  slot_key: string;
  title: string;
  placement: AdPlacement;
  price_weekly_rub: number;
  status: AdSlotStatus;
  advertiser_name: string | null;
  tagline: string | null;
  tagline_ru: string | null;
  badge_text: string | null;
  cta_url: string | null;
  icon_emoji: string | null;
  accent_hex: string | null;
  marketplace_scope: MarketplaceSlug | 'all';
  impressions: number;
  clicks: number;
}

export interface AdInquiryRow {
  id: string;
  slot_key: string;
  business_name: string;
  contact_name: string;
  contact_email: string;
  target_url: string;
  pitch: string;
  budget_tier: string;
  status: AdInquiryStatus;
  created_at: string;
}

function sanitizeSafeExternalUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

export function mapAdSlotRow(row: AdSlotRow): AdSlot {
  return {
    id: row.id,
    slotKey: row.slot_key,
    title: row.title,
    placement: row.placement,
    priceWeeklyRub: Number(row.price_weekly_rub),
    status: row.status,
    advertiserName: row.advertiser_name,
    tagline: row.tagline,
    taglineRu: row.tagline_ru,
    badgeText: row.badge_text,
    ctaUrl: sanitizeSafeExternalUrl(row.cta_url),
    iconEmoji: row.icon_emoji,
    accentHex: row.accent_hex,
    marketplaceScope: row.marketplace_scope,
    impressions: Number(row.impressions ?? 0),
    clicks: Number(row.clicks ?? 0),
  };
}

export function mapAdInquiryRow(row: AdInquiryRow): AdInquiry {
  return {
    id: row.id,
    slotKey: row.slot_key,
    businessName: row.business_name,
    contactName: row.contact_name,
    contactEmail: row.contact_email,
    targetUrl: row.target_url,
    pitch: row.pitch,
    budgetTier: row.budget_tier,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function listAdSlots(filters: AdSlotsQueryInput): AdSlot[] {
  const db = getDb();
  const conditions: string[] = [];
  const params: SQLInputValue[] = [];

  if (filters.marketplace) {
    conditions.push("(marketplace_scope = 'all' OR marketplace_scope = ?)");
    params.push(filters.marketplace);
  }

  if (filters.placement) {
    conditions.push('placement = ?');
    params.push(filters.placement);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(
      `SELECT
        id, slot_key, title, placement, price_weekly_rub, status,
        advertiser_name, tagline, tagline_ru, badge_text, cta_url,
        icon_emoji, accent_hex, marketplace_scope, impressions, clicks
       FROM ad_slots
       ${whereClause}
       ORDER BY
         CASE placement
           WHEN 'rail_featured' THEN 1
           WHEN 'rail_grid' THEN 2
           WHEN 'rail_stack' THEN 3
           ELSE 4
         END ASC,
         id ASC`,
    )
    .all(...params) as unknown as AdSlotRow[];

  return rows.map(mapAdSlotRow);
}

export function recordAdSlotClick(slotKey: string): {
  slotKey: string;
  clicks: number;
  ctaUrl: string | null;
} {
  const db = getDb();
  const existing = db
    .prepare('SELECT slot_key, cta_url, clicks FROM ad_slots WHERE slot_key = ?')
    .get(slotKey) as { slot_key: string; cta_url: string | null; clicks: number } | undefined;

  if (!existing) {
    throw new AppError(404, 'AD_SLOT_NOT_FOUND', 'Ad slot not found.');
  }

  db.prepare('UPDATE ad_slots SET clicks = clicks + 1 WHERE slot_key = ?').run(slotKey);

  return {
    slotKey: existing.slot_key,
    clicks: Number(existing.clicks) + 1,
    ctaUrl: sanitizeSafeExternalUrl(existing.cta_url),
  };
}

export function submitAdInquiry(input: CreateAdInquiryInput, ipAddress: string): AdInquiry {
  const db = getDb();
  const id = `adinq_${generateSecureToken(12)}`;
  const nowIso = new Date().toISOString();

  db.prepare(
    `INSERT INTO ad_inquiries (
      id, slot_key, business_name, contact_name, contact_email,
      target_url, pitch, budget_tier, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
  ).run(
    id,
    input.slotKey,
    input.businessName,
    input.contactName,
    input.contactEmail,
    input.targetUrl,
    input.pitch,
    input.budgetTier,
    nowIso,
  );

  recordAuditEvent({
    eventType: 'AD_INQUIRY_SUBMITTED',
    ipAddress,
    targetType: 'ad_inquiry',
    targetId: id,
    outcome: 'success',
    detail: { slotKey: input.slotKey, businessName: input.businessName },
  });

  return {
    id,
    slotKey: input.slotKey,
    businessName: input.businessName,
    contactName: input.contactName,
    contactEmail: input.contactEmail,
    targetUrl: input.targetUrl,
    pitch: input.pitch,
    budgetTier: input.budgetTier,
    status: 'new',
    createdAt: nowIso,
  };
}
