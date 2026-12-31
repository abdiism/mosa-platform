import type {
  ActionMode,
  AdInquiry,
  AdInquiryStatus,
  AdSlot,
  ApiResponse,
  AuthSessionState,
  BookingRequest,
  BookingStatus,
  CommunitySlug,
  CredibilityEvent,
  CredibilityTier,
  IntentionSlug,
  ListingItem,
  ListingQueryFilters,
  ListingStatus,
  LocationHubSlug,
  MarketplaceSlug,
  PublicUser,
  ReviewItem,
  SupportedLanguage,
} from '@mosa/shared';

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface CredibilityProfileResponse {
  userId: string;
  score: number;
  tier: CredibilityTier;
  events: CredibilityEvent[];
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role?: 'customer' | 'seller';
  preferredLanguage?: SupportedLanguage;
  campusZone?: string;
}

export interface UpdateProfilePayload {
  name?: string;
  bio?: string;
  campusZone?: string;
  preferredLanguage?: SupportedLanguage;
  languagesSpoken?: string[];
  avatarUrl?: string | null;
}

export interface CreateBookingPayload {
  listingId: string;
  preferredDate: string;
  notes: string;
  contactChannel: string;
}

export interface CreateReviewPayload {
  listingId: string;
  rating: number;
  comment: string;
}

export interface AdInquiryPayload {
  slotKey: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  targetUrl: string;
  pitch: string;
  budgetTier: string;
}

export interface CreateListingPayload {
  marketplace: MarketplaceSlug;
  categoryGroup: string;
  subcategory: string;
  title: string;
  titleRu?: string;
  summary: string;
  summaryRu?: string;
  description: string;
  descriptionRu?: string;
  priceRub: number;
  priceUnit: string;
  actionMode: ActionMode;
  locationHub: LocationHubSlug;
  locationZone: string;
  languages: string[];
  communities: CommunitySlug[];
  intentions: IntentionSlug[];
  tags?: string[];
  photos?: string[];
  launchPriorityCategory?: string | null;
}

export type UpdateListingPayload = Partial<CreateListingPayload> & {
  status?: Extract<ListingStatus, 'paused' | 'pending'>;
};

export interface ModerateListingPayload {
  status: ListingStatus;
  featured?: boolean;
  verifySeller?: boolean;
  reason?: string;
}

export type UpdateAdSlotPayload = Partial<
  Pick<
    AdSlot,
    | 'status'
    | 'advertiserName'
    | 'tagline'
    | 'taglineRu'
    | 'badgeText'
    | 'ctaUrl'
    | 'iconEmoji'
    | 'accentHex'
    | 'marketplaceScope'
    | 'priceWeeklyRub'
  >
>;

export interface ListingCountsResponse {
  total: number;
  byMarketplace: Record<MarketplaceSlug, number>;
  byLocation?: Record<LocationHubSlug, number>;
}

export interface AdminOverviewResponse {
  totalUsers: number;
  totalListings: number;
  pendingListings: number;
  approvedListings: number;
  rejectedListings?: number;
  pausedListings?: number;
  totalBookings: number;
  openAdSlots: number;
  occupiedAdSlots: number;
  newAdInquiries: number;
  totalAdClicks: number;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorEmail?: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown>;
  createdAt: string;
}

const API_BASE = '/api';
const CSRF_COOKIE_NAME = 'mosa_csrf';
const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

let inMemoryCsrfToken: string | null = null;

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const cookies = document.cookie ? document.cookie.split(';') : [];
  for (const part of cookies) {
    const [rawName, ...rest] = part.trim().split('=');
    if (rawName === CSRF_COOKIE_NAME) {
      const rawValue = rest.join('=');
      if (!rawValue) return null;
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return rawValue;
      }
    }
  }
  return null;
}

export function getCsrfToken(): string | null {
  return inMemoryCsrfToken || readCsrfCookie();
}

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '' && value !== null) {
      search.set(key, String(value));
    }
  }
  const str = search.toString();
  return str ? `?${str}` : '';
}

async function ensureCsrfToken(): Promise<string | null> {
  const existing = getCsrfToken();
  if (existing) return existing;

  try {
    const res = await fetch(`${API_BASE}/auth/session`, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    const headerToken = res.headers.get('x-csrf-token');
    if (headerToken) {
      setCsrfToken(headerToken);
      return headerToken;
    }
    const payload = (await res.json()) as ApiResponse<AuthSessionState>;
    if (payload.ok && payload.data?.csrfToken) {
      setCsrfToken(payload.data.csrfToken);
      return payload.data.csrfToken;
    }
  } catch {
    // Fallback to cookie if session bootstrap fails
  }
  return getCsrfToken();
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    skipCsrfBootstrap?: boolean;
  } = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (MUTATING_METHODS.has(method)) {
    let csrf = getCsrfToken();
    if (!csrf && !options.skipCsrfBootstrap) {
      csrf = await ensureCsrfToken();
    }
    if (csrf) {
      headers['x-csrf-token'] = csrf;
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const headerCsrf = response.headers.get('x-csrf-token');
  if (headerCsrf) {
    setCsrfToken(headerCsrf);
  }

  let parsed: ApiResponse<T> | null = null;
  try {
    parsed = (await response.json()) as ApiResponse<T>;
  } catch {
    if (!response.ok) {
      throw new ApiClientError(
        response.status,
        'HTTP_ERROR',
        `Request failed with status ${response.status}`,
      );
    }
    throw new ApiClientError(response.status, 'INVALID_JSON', 'Invalid JSON response from API');
  }

  if (!response.ok || !parsed.ok) {
    const err = !parsed.ok ? parsed.error : undefined;
    throw new ApiClientError(
      response.status,
      err?.code ?? 'API_ERROR',
      err?.message ?? `Request failed (${response.status})`,
      err?.details,
    );
  }

  const data = parsed.data;
  if (
    data &&
    typeof data === 'object' &&
    'csrfToken' in data &&
    typeof (data as { csrfToken?: unknown }).csrfToken === 'string'
  ) {
    setCsrfToken((data as { csrfToken: string }).csrfToken);
  }

  return data;
}

const EMPTY_MARKETPLACE_COUNTS: Record<MarketplaceSlug, number> = {
  beauty: 0,
  food: 0,
  shop: 0,
  services: 0,
  events: 0,
  living: 0,
};

function normalizeArrayPayload<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record.items)) return record.items as T[];
    if (Array.isArray(record.listings)) return record.listings as T[];
    if (Array.isArray(record.slots)) return record.slots as T[];
    if (Array.isArray(record.bookings)) return record.bookings as T[];
    if (Array.isArray(record.reviews)) return record.reviews as T[];
    if (Array.isArray(record.inquiries)) return record.inquiries as T[];
    if (Array.isArray(record.logs)) return record.logs as T[];
  }
  return [];
}

function normalizeCountsPayload(data: unknown): ListingCountsResponse {
  if (!data || typeof data !== 'object') {
    return { total: 0, byMarketplace: { ...EMPTY_MARKETPLACE_COUNTS } };
  }
  const obj = data as Record<string, unknown>;
  const source =
    obj.byMarketplace && typeof obj.byMarketplace === 'object'
      ? (obj.byMarketplace as Record<string, unknown>)
      : obj;

  const byMarketplace: Record<MarketplaceSlug, number> = {
    beauty: Number(source.beauty ?? 0),
    food: Number(source.food ?? 0),
    shop: Number(source.shop ?? 0),
    services: Number(source.services ?? 0),
    events: Number(source.events ?? 0),
    living: Number(source.living ?? 0),
  };

  const sum = Object.values(byMarketplace).reduce((acc, n) => acc + n, 0);
  const total =
    typeof obj.totalApproved === 'number'
      ? obj.totalApproved
      : typeof obj.total === 'number'
        ? obj.total
        : sum;
  const rawLocation = obj.byLocationHub ?? obj.byLocation;
  const byLocation =
    rawLocation && typeof rawLocation === 'object'
      ? (rawLocation as Record<LocationHubSlug, number>)
      : undefined;

  return { total, byMarketplace, byLocation };
}

function normalizeAdminOverview(data: unknown): AdminOverviewResponse {
  if (!data || typeof data !== 'object') {
    return {
      totalUsers: 0,
      totalListings: 0,
      pendingListings: 0,
      approvedListings: 0,
      rejectedListings: 0,
      pausedListings: 0,
      totalBookings: 0,
      openAdSlots: 0,
      occupiedAdSlots: 0,
      newAdInquiries: 0,
      totalAdClicks: 0,
    };
  }
  const obj = data as Record<string, unknown>;
  const counts =
    obj.counts && typeof obj.counts === 'object'
      ? (obj.counts as Record<string, unknown>)
      : obj;

  const approvedListings = Number(counts.approvedListings ?? 0);
  const pendingListings = Number(counts.pendingListings ?? 0);
  const rejectedListings = Number(counts.rejectedListings ?? 0);
  const pausedListings = Number(counts.pausedListings ?? 0);

  return {
    totalUsers: Number(counts.users ?? counts.totalUsers ?? 0),
    totalListings:
      typeof counts.totalListings === 'number'
        ? counts.totalListings
        : approvedListings + pendingListings + rejectedListings + pausedListings,
    pendingListings,
    approvedListings,
    rejectedListings,
    pausedListings,
    totalBookings: Number(counts.bookings ?? counts.totalBookings ?? 0),
    openAdSlots: Number(counts.openAdSlots ?? 0),
    occupiedAdSlots: Number(counts.occupiedAdSlots ?? 0),
    newAdInquiries: Number(counts.newAdInquiries ?? 0),
    totalAdClicks: Number(counts.totalAdClicks ?? 0),
  };
}

function normalizeAuditLogs(data: unknown): AuditLogEntry[] {
  const rows = normalizeArrayPayload<Record<string, unknown>>(data);
  return rows.map((row) => ({
    id: String(row.id ?? ''),
    actorId: String(row.actorUserId ?? row.actorId ?? 'anonymous'),
    actorEmail: typeof row.actorEmail === 'string' ? row.actorEmail : undefined,
    actorRole: String(row.actorRole ?? 'guest'),
    action: String(row.eventType ?? row.action ?? 'UNKNOWN'),
    targetType: String(row.targetType ?? '-'),
    targetId: String(row.targetId ?? '-'),
    details:
      (row.detail as Record<string, unknown> | undefined) ??
      (row.details as Record<string, unknown> | undefined),
    createdAt: String(row.createdAt ?? ''),
  }));
}

export const api = {
  auth: {
    session: () => request<AuthSessionState>('/auth/session'),
    login: (payload: LoginPayload) =>
      request<AuthSessionState>('/auth/login', { method: 'POST', body: payload }),
    register: (payload: RegisterPayload) =>
      request<AuthSessionState>('/auth/register', { method: 'POST', body: payload }),
    logout: () => request<AuthSessionState>('/auth/logout', { method: 'POST' }),
    updateProfile: (payload: UpdateProfilePayload) =>
      request<{ user: PublicUser }>('/auth/profile', { method: 'PATCH', body: payload }),
  },

  listings: {
    list: async (filters?: ListingQueryFilters): Promise<ListingItem[]> => {
      const qs = filters
        ? buildQuery({
            marketplace: filters.marketplace,
            subcategory: filters.subcategory,
            categoryGroup: filters.categoryGroup,
            community: filters.community,
            intention: filters.intention,
            locationHub: filters.locationHub,
            actionMode: filters.actionMode,
            language: filters.language,
            q: filters.q,
            featured: filters.featured,
            limit:
              typeof filters.limit === 'number'
                ? Math.min(500, Math.max(1, Math.floor(filters.limit)))
                : undefined,
          })
        : '';
      const data = await request<unknown>(`/listings${qs}`);
      return normalizeArrayPayload<ListingItem>(data);
    },
    counts: async (): Promise<ListingCountsResponse> => {
      const data = await request<unknown>('/listings/counts');
      return normalizeCountsPayload(data);
    },
    get: (idOrSlug: string) =>
      request<ListingItem>(`/listings/${encodeURIComponent(idOrSlug)}`),
  },

  saved: {
    list: async (): Promise<ListingItem[]> => {
      const data = await request<unknown>('/saved');
      return normalizeArrayPayload<ListingItem>(data);
    },
    add: (listingId: string) =>
      request<{ saved: boolean; listingId: string }>(
        `/saved/${encodeURIComponent(listingId)}`,
        {
          method: 'POST',
        },
      ),
    remove: (listingId: string) =>
      request<{ saved: boolean; listingId: string }>(
        `/saved/${encodeURIComponent(listingId)}`,
        { method: 'DELETE' },
      ),
  },

  bookings: {
    listMine: async (): Promise<BookingRequest[]> => {
      const data = await request<unknown>('/bookings');
      return normalizeArrayPayload<BookingRequest>(data);
    },
    create: (payload: CreateBookingPayload) =>
      request<BookingRequest>('/bookings', { method: 'POST', body: payload }),
    updateStatus: (id: string, status: BookingStatus) =>
      request<BookingRequest>(`/bookings/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: { status },
      }),
  },

  reviews: {
    list: async (listingId: string): Promise<ReviewItem[]> => {
      const data = await request<unknown>(`/reviews/${encodeURIComponent(listingId)}`);
      return normalizeArrayPayload<ReviewItem>(data);
    },
    create: async (payload: CreateReviewPayload): Promise<ReviewItem> => {
      const data = await request<{ review?: ReviewItem } | ReviewItem>('/reviews', {
        method: 'POST',
        body: payload,
      });
      if (data && typeof data === 'object' && 'review' in data && data.review) {
        return data.review;
      }
      return data as ReviewItem;
    },
  },

  ads: {
    listSlots: async (scope?: MarketplaceSlug | 'all'): Promise<AdSlot[]> => {
      const qs = scope && scope !== 'all' ? buildQuery({ marketplace: scope }) : '';
      const data = await request<unknown>(`/placements/slots${qs}`);
      return normalizeArrayPayload<AdSlot>(data);
    },
    trackClick: (slotKey: string) =>
      request<{ slotKey: string; clicks: number }>(
        `/placements/slots/${encodeURIComponent(slotKey)}/click`,
        { method: 'POST' },
      ),
    submitInquiry: (payload: AdInquiryPayload) =>
      request<AdInquiry>('/placements/inquiries', { method: 'POST', body: payload }),
  },

  seller: {
    listMine: async (): Promise<ListingItem[]> => {
      const data = await request<unknown>('/seller/listings');
      return normalizeArrayPayload<ListingItem>(data);
    },
    createListing: (payload: CreateListingPayload) =>
      request<ListingItem>('/seller/listings', { method: 'POST', body: payload }),
    updateListing: (id: string, payload: UpdateListingPayload) =>
      request<ListingItem>(`/seller/listings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: payload,
      }),
    deleteListing: (id: string) =>
      request<{ deleted: boolean; id: string }>(
        `/seller/listings/${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      ),
    bookings: async (): Promise<BookingRequest[]> => {
      const data = await request<unknown>('/seller/bookings');
      return normalizeArrayPayload<BookingRequest>(data);
    },
  },

  admin: {
    overview: async (): Promise<AdminOverviewResponse> => {
      const data = await request<unknown>('/admin/overview');
      return normalizeAdminOverview(data);
    },
    listings: async (status?: ListingStatus): Promise<ListingItem[]> => {
      const qs = buildQuery({ status });
      const data = await request<unknown>(`/admin/listings${qs}`);
      return normalizeArrayPayload<ListingItem>(data);
    },
    moderateListing: (id: string, payload: ModerateListingPayload) =>
      request<ListingItem>(`/admin/listings/${encodeURIComponent(id)}/moderate`, {
        method: 'PATCH',
        body: payload,
      }),
    adInquiries: async (): Promise<AdInquiry[]> => {
      const data = await request<unknown>('/admin/placements/inquiries');
      return normalizeArrayPayload<AdInquiry>(data);
    },
    updateAdInquiry: (id: string, status: AdInquiryStatus) =>
      request<AdInquiry>(`/admin/placements/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: { status },
      }),
    updateAdSlot: (slotKey: string, payload: UpdateAdSlotPayload) =>
      request<AdSlot>(`/admin/placements/slots/${encodeURIComponent(slotKey)}`, {
        method: 'PATCH',
        body: payload,
      }),
    auditLogs: async (): Promise<AuditLogEntry[]> => {
      const data = await request<unknown>('/admin/audit-logs');
      return normalizeAuditLogs(data);
    },
  },

  credibility: {
    me: () => request<CredibilityProfileResponse>('/credibility/me'),
    user: (userId: string) =>
      request<{ userId: string; score: number; tier: CredibilityTier }>(
        `/credibility/users/${encodeURIComponent(userId)}`,
      ),
  },
};
