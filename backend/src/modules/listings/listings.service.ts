import type { SQLInputValue } from '../../db/types.ts';
import {
  COMMUNITY_STOREFRONTS,
  LAUNCH_12_CATEGORIES,
  LOCATION_HUBS,
  MARKETPLACES_META,
  type ActionMode,
  type CommunitySlug,
  type IntentionSlug,
  type ListingItem,
  type ListingStatus,
  type LocationHubSlug,
  type MarketplaceSlug,
  type PublicUser,
} from '@mosa/shared';
import { getDb } from '../../db/connection.ts';
import { AppError } from '../../security/errors.ts';
import { escapeSqlLike } from '../../security/sanitize.ts';
import type { ListingQueryInput } from './listings.schemas.ts';

export interface ListingRow {
  id: string;
  slug: string;
  seller_id: string;
  seller_name: string;
  seller_verified: number;
  seller_credibility_score: number;
  marketplace: MarketplaceSlug;
  category_group: string;
  subcategory: string;
  title: string;
  title_ru: string;
  summary: string;
  summary_ru: string;
  description: string;
  description_ru: string;
  price_rub: number;
  price_unit: string;
  action_mode: ActionMode;
  location_hub: LocationHubSlug;
  location_zone: string;
  languages_json: string;
  communities_json: string;
  intentions_json: string;
  tags_json: string;
  photos_json?: string | null;
  featured: number;
  launch_priority_category: string | null;
  status: ListingStatus;
  rating_avg: number;
  rating_count: number;
  created_at: string;
}

export const LISTING_BASE_SELECT = `
  SELECT
    l.id,
    l.slug,
    l.seller_id,
    u.name AS seller_name,
    u.verified_seller AS seller_verified,
    u.credibility_score AS seller_credibility_score,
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
  FROM listings l
  INNER JOIN users u ON u.id = l.seller_id
`;

function parseStringArray<T extends string>(raw: string): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed.filter((item) => typeof item === 'string') as T[]) : [];
  } catch {
    return [];
  }
}

export function mapListingRow(row: ListingRow): ListingItem {
  return {
    id: row.id,
    slug: row.slug,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    sellerVerified: row.seller_verified === 1,
    sellerCredibilityScore: Number(row.seller_credibility_score ?? 100),
    marketplace: row.marketplace,
    categoryGroup: row.category_group,
    subcategory: row.subcategory,
    title: row.title,
    titleRu: row.title_ru,
    summary: row.summary,
    summaryRu: row.summary_ru,
    description: row.description,
    descriptionRu: row.description_ru,
    priceRub: row.price_rub,
    priceUnit: row.price_unit,
    actionMode: row.action_mode,
    locationHub: row.location_hub,
    locationZone: row.location_zone,
    languages: parseStringArray<string>(row.languages_json),
    communities: parseStringArray<CommunitySlug>(row.communities_json),
    intentions: parseStringArray<IntentionSlug>(row.intentions_json),
    tags: parseStringArray<string>(row.tags_json),
    photos: parseStringArray<string>(row.photos_json ?? '[]').slice(0, 4),
    featured: row.featured === 1,
    launchPriorityCategory: row.launch_priority_category,
    status: row.status,
    ratingAvg: Number(row.rating_avg ?? 0),
    ratingCount: Number(row.rating_count ?? 0),
    createdAt: row.created_at,
  };
}

export function queryApprovedListings(filters: ListingQueryInput): {
  items: ListingItem[];
  total: number;
} {
  const db = getDb();
  const conditions: string[] = ["l.status = 'approved'"];
  const params: SQLInputValue[] = [];

  if (filters.marketplace) {
    conditions.push('l.marketplace = ?');
    params.push(filters.marketplace);
  }
  if (filters.categoryGroup) {
    conditions.push('LOWER(l.category_group) = LOWER(?)');
    params.push(filters.categoryGroup);
  }
  if (filters.subcategory) {
    conditions.push('LOWER(l.subcategory) = LOWER(?)');
    params.push(filters.subcategory);
  }
  if (filters.community) {
    conditions.push('EXISTS (SELECT 1 FROM json_each(l.communities_json) WHERE value = ?)');
    params.push(filters.community);
  }
  if (filters.intention) {
    conditions.push('EXISTS (SELECT 1 FROM json_each(l.intentions_json) WHERE value = ?)');
    params.push(filters.intention);
  }
  if (filters.locationHub) {
    conditions.push('l.location_hub = ?');
    params.push(filters.locationHub);
  }
  if (filters.actionMode) {
    conditions.push('l.action_mode = ?');
    params.push(filters.actionMode);
  }
  if (filters.language) {
    conditions.push(
      'EXISTS (SELECT 1 FROM json_each(l.languages_json) WHERE LOWER(value) = LOWER(?))',
    );
    params.push(filters.language);
  }
  if (filters.featured !== undefined) {
    conditions.push('l.featured = ?');
    params.push(filters.featured ? 1 : 0);
  }
  if (filters.q) {
    const pattern = `%${escapeSqlLike(filters.q.toLowerCase())}%`;
    conditions.push(
      `(
        LOWER(l.title) LIKE ? ESCAPE '\\' OR
        LOWER(l.title_ru) LIKE ? ESCAPE '\\' OR
        LOWER(l.summary) LIKE ? ESCAPE '\\' OR
        LOWER(l.summary_ru) LIKE ? ESCAPE '\\' OR
        LOWER(l.subcategory) LIKE ? ESCAPE '\\' OR
        LOWER(l.location_zone) LIKE ? ESCAPE '\\' OR
        LOWER(l.tags_json) LIKE ? ESCAPE '\\' OR
        LOWER(u.name) LIKE ? ESCAPE '\\'
      )`,
    );
    params.push(pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const countRow = db
    .prepare(
      `SELECT COUNT(*) AS total
       FROM listings l
       INNER JOIN users u ON u.id = l.seller_id
       ${whereClause}`,
    )
    .get(...params) as { total: number };

  const rows = db
    .prepare(
      `${LISTING_BASE_SELECT}
       ${whereClause}
       ORDER BY l.featured DESC, l.rating_avg DESC, l.created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, filters.limit, filters.offset) as unknown as ListingRow[];

  return {
    items: rows.map(mapListingRow),
    total: Number(countRow.total ?? 0),
  };
}

export interface ListingCountsSummary {
  totalApproved: number;
  byMarketplace: Record<MarketplaceSlug, number>;
  byLocationHub: Record<LocationHubSlug, number>;
  byCommunity: Record<string, number>;
  byLaunchCategory: Record<string, number>;
}

export function getListingCounts(): ListingCountsSummary {
  const db = getDb();

  const byMarketplace = MARKETPLACES_META.reduce(
    (acc, m) => {
      acc[m.slug] = 0;
      return acc;
    },
    {} as Record<MarketplaceSlug, number>,
  );

  const byLocationHub = LOCATION_HUBS.reduce(
    (acc, h) => {
      acc[h.slug] = 0;
      return acc;
    },
    {} as Record<LocationHubSlug, number>,
  );

  const byCommunity = COMMUNITY_STOREFRONTS.reduce(
    (acc, c) => {
      acc[c.slug] = 0;
      return acc;
    },
    {} as Record<string, number>,
  );

  const byLaunchCategory = LAUNCH_12_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat.id] = 0;
      return acc;
    },
    {} as Record<string, number>,
  );

  const rows = db
    .prepare(
      `SELECT marketplace, location_hub, communities_json, launch_priority_category
       FROM listings
       WHERE status = 'approved'`,
    )
    .all() as Array<{
    marketplace: MarketplaceSlug;
    location_hub: LocationHubSlug;
    communities_json: string;
    launch_priority_category: string | null;
  }>;

  for (const row of rows) {
    if (row.marketplace in byMarketplace) {
      byMarketplace[row.marketplace] += 1;
    }
    if (row.location_hub in byLocationHub) {
      byLocationHub[row.location_hub] += 1;
    }
    if (row.launch_priority_category && row.launch_priority_category in byLaunchCategory) {
      byLaunchCategory[row.launch_priority_category] += 1;
    }
    for (const comm of parseStringArray<CommunitySlug>(row.communities_json)) {
      if (comm in byCommunity) {
        byCommunity[comm] += 1;
      }
    }
  }

  return {
    totalApproved: rows.length,
    byMarketplace,
    byLocationHub,
    byCommunity,
    byLaunchCategory,
  };
}

export function getListingByIdOrSlug(idOrSlug: string, viewer?: PublicUser): ListingItem {
  const db = getDb();
  const row = db
    .prepare(
      `${LISTING_BASE_SELECT}
       WHERE l.id = ? OR l.slug = ?`,
    )
    .get(idOrSlug, idOrSlug) as ListingRow | undefined;

  if (!row) {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');
  }

  const isPrivilegedViewer =
    viewer && (viewer.role === 'admin' || viewer.id === row.seller_id);

  if (row.status !== 'approved' && !isPrivilegedViewer) {
    throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');
  }

  return mapListingRow(row);
}
