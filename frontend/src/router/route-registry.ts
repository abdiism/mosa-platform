import {
  COMMUNITY_STOREFRONTS,
  CUSTOMER_INTENTIONS,
  LOCATION_HUBS,
  MARKETPLACES_META,
  type CommunitySlug,
  type IntentionSlug,
  type LocationHubSlug,
  type MarketplaceSlug,
} from '@mosa/shared';

export type RouteId =
  | 'home'
  | 'marketplace'
  | 'location'
  | 'community'
  | 'intentions'
  | 'all-listings'
  | 'saved'
  | 'profile'
  | 'seller'
  | 'admin'
  | 'advertise'
  | 'not-found';

export interface ResolvedRoute {
  id: RouteId;
  pathname: string;
  searchParams: URLSearchParams;
  activeMarketplace: MarketplaceSlug | 'home';
  marketplaceSlug?: MarketplaceSlug;
  locationSlug?: LocationHubSlug;
  communitySlug?: CommunitySlug;
  intentionSlug?: IntentionSlug;
  subcategory?: string;
  categoryGroup?: string;
  titleEn: string;
  titleRu: string;
}

const MARKETPLACE_SLUGS = new Set<string>(MARKETPLACES_META.map((m) => m.slug));
const LOCATION_SLUGS = new Set<string>(LOCATION_HUBS.map((h) => h.slug));
const COMMUNITY_SLUGS = new Set<string>(COMMUNITY_STOREFRONTS.map((c) => c.slug));
const INTENTION_SLUGS = new Set<string>(CUSTOMER_INTENTIONS.map((i) => i.slug));

export function normalizePath(rawPath: string): string {
  const withoutHash = rawPath.split('#')[0] || '/';
  const [rawPathname] = withoutHash.split('?');
  if (!rawPathname || rawPathname === '/') return '/';
  const trimmed = rawPathname.replace(/\/+$/, '');
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function resolveRoute(rawUrl: string): ResolvedRoute {
  const [rawPathname, rawQuery = ''] = rawUrl.split('#')[0].split('?');
  const pathname = normalizePath(rawPathname || '/');
  const searchParams = new URLSearchParams(rawQuery);
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    return {
      id: 'home',
      pathname: '/',
      searchParams,
      activeMarketplace: 'home',
      titleEn: 'MOSA — One Multicultural Campus & Community Platform',
      titleRu: 'MOSA — Единая мультикультурная платформа РУДН и Москвы',
    };
  }

  const head = segments[0].toLowerCase();

  if (segments.length === 1 && MARKETPLACE_SLUGS.has(head)) {
    const slug = head as MarketplaceSlug;
    const meta = MARKETPLACES_META.find((m) => m.slug === slug)!;
    return {
      id: 'marketplace',
      pathname,
      searchParams,
      activeMarketplace: slug,
      marketplaceSlug: slug,
      subcategory: searchParams.get('sub') ?? undefined,
      categoryGroup: searchParams.get('group') ?? undefined,
      titleEn: `${meta.name} — MOSA`,
      titleRu: `${meta.nameRu} — MOSA`,
    };
  }

  if (segments.length === 1 && LOCATION_SLUGS.has(head)) {
    const slug = head as LocationHubSlug;
    const hub = LOCATION_HUBS.find((h) => h.slug === slug)!;
    return {
      id: 'location',
      pathname,
      searchParams,
      activeMarketplace: 'home',
      locationSlug: slug,
      titleEn: `${hub.name} — MOSA`,
      titleRu: `${hub.nameRu} — MOSA`,
    };
  }

  if (head === 'community' || head === 'communities') {
    const candidate = segments[1]?.toLowerCase() || searchParams.get('selected')?.toLowerCase();
    const communitySlug =
      candidate && COMMUNITY_SLUGS.has(candidate)
        ? (candidate as CommunitySlug)
        : undefined;
    const meta = communitySlug
      ? COMMUNITY_STOREFRONTS.find((c) => c.slug === communitySlug)
      : undefined;
    return {
      id: 'community',
      pathname,
      searchParams,
      activeMarketplace: 'home',
      communitySlug,
      titleEn: meta ? `${meta.name} Community — MOSA` : 'Communities — MOSA',
      titleRu: meta ? `${meta.nameRu} сообщество — MOSA` : 'Сообщества — MOSA',
    };
  }

  if (head === 'intent' || head === 'intentions') {
    const candidate = segments[1]?.toLowerCase() || searchParams.get('selected')?.toLowerCase();
    const intentionSlug =
      candidate && INTENTION_SLUGS.has(candidate)
        ? (candidate as IntentionSlug)
        : undefined;
    const meta = intentionSlug
      ? CUSTOMER_INTENTIONS.find((i) => i.slug === intentionSlug)
      : undefined;
    return {
      id: 'intentions',
      pathname,
      searchParams,
      activeMarketplace: 'home',
      intentionSlug,
      titleEn: meta ? `${meta.label} — MOSA` : 'Intentions Planner — MOSA',
      titleRu: meta ? `${meta.labelRu} — MOSA` : 'Сценарии и подборки — MOSA',
    };
  }

  if (head === 'listings') {
    return {
      id: 'all-listings',
      pathname,
      searchParams,
      activeMarketplace: 'home',
      titleEn: 'All Listings — MOSA',
      titleRu: 'Все объявления — MOSA',
    };
  }

  if (head === 'saved') {
    return {
      id: 'saved',
      pathname,
      searchParams,
      activeMarketplace: 'home',
      titleEn: 'Bookmarks & Order History — MOSA',
      titleRu: 'Закладки и история заказов — MOSA',
    };
  }

  if (head === 'profile') {
    return {
      id: 'profile',
      pathname,
      searchParams,
      activeMarketplace: 'home',
      titleEn: 'Profile & Credibility — MOSA',
      titleRu: 'Профиль и рейтинг доверия — MOSA',
    };
  }

  if (head === 'seller') {
    return {
      id: 'seller',
      pathname,
      searchParams,
      activeMarketplace: 'home',
      titleEn: 'Seller Studio — MOSA',
      titleRu: 'Кабинет исполнителя — MOSA',
    };
  }

  if (head === 'admin') {
    return {
      id: 'admin',
      pathname,
      searchParams,
      activeMarketplace: 'home',
      titleEn: 'Admin & Security Console — MOSA',
      titleRu: 'Консоль администратора — MOSA',
    };
  }

  if (head === 'partners' || head === 'advertise') {
    return {
      id: 'advertise',
      pathname,
      searchParams,
      activeMarketplace: 'home',
      titleEn: 'Partners & Sponsors — MOSA',
      titleRu: 'Партнёры и спонсорство — MOSA',
    };
  }

  return {
    id: 'not-found',
    pathname,
    searchParams,
    activeMarketplace: 'home',
    titleEn: 'Page Not Found — MOSA',
    titleRu: 'Страница не найдена — MOSA',
  };
}
