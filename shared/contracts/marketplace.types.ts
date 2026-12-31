export type MarketplaceSlug =
  | 'beauty'
  | 'food'
  | 'shop'
  | 'services'
  | 'events'
  | 'living';

export type MarketplaceAxisGroup = 'products' | 'services' | 'experiences';

export type ActionMode =
  | 'book'
  | 'order'
  | 'buy'
  | 'rent'
  | 'custom'
  | 'hire'
  | 'attend'
  | 'connect';

export type LocationHubSlug = 'rudn' | 'belyaevo' | 'moscow';

export type CommunitySlug =
  | 'nigerian'
  | 'ghanaian'
  | 'kenyan'
  | 'ethiopian'
  | 'indian'
  | 'pakistani'
  | 'bangladeshi'
  | 'egyptian'
  | 'chinese'
  | 'brazilian'
  | 'russian'
  | 'pan-african'
  | 'south-asian'
  | 'latin-american'
  | 'arabic-speaking'
  | 'francophone';

export type IntentionSlug =
  | 'change-hairstyle'
  | 'celebrate-birthday'
  | 'graduating'
  | 'just-arrived'
  | 'miss-home-food'
  | 'getting-married'
  | 'earn-money'
  | 'leaving-russia'
  | 'meet-people'
  | 'starting-business';

export type ListingStatus = 'pending' | 'approved' | 'rejected' | 'paused';

export const MAX_LISTING_PHOTOS = 4;

export interface ListingItem {
  id: string;
  slug: string;
  sellerId: string;
  sellerName: string;
  sellerVerified: boolean;
  sellerCredibilityScore: number;
  marketplace: MarketplaceSlug;
  categoryGroup: string;
  subcategory: string;
  title: string;
  titleRu: string;
  summary: string;
  summaryRu: string;
  description: string;
  descriptionRu: string;
  priceRub: number;
  priceUnit: string;
  actionMode: ActionMode;
  locationHub: LocationHubSlug;
  locationZone: string;
  languages: string[];
  communities: CommunitySlug[];
  intentions: IntentionSlug[];
  tags: string[];
  photos: string[];
  featured: boolean;
  launchPriorityCategory: string | null;
  status: ListingStatus;
  ratingAvg: number;
  ratingCount: number;
  createdAt: string;
}

export interface ListingQueryFilters {
  marketplace?: MarketplaceSlug;
  subcategory?: string;
  categoryGroup?: string;
  community?: CommunitySlug;
  intention?: IntentionSlug;
  locationHub?: LocationHubSlug;
  actionMode?: ActionMode;
  language?: string;
  q?: string;
  featured?: boolean;
  limit?: number;
}
