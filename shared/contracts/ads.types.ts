import type { MarketplaceSlug } from './marketplace.types.ts';

export type AdPlacement = 'rail_featured' | 'rail_grid' | 'rail_stack' | 'marketplace_banner';

export type AdSlotStatus = 'occupied' | 'open';

export interface AdSlot {
  id: string;
  slotKey: string;
  title: string;
  placement: AdPlacement;
  priceWeeklyRub: number;
  status: AdSlotStatus;
  advertiserName: string | null;
  tagline: string | null;
  taglineRu: string | null;
  badgeText: string | null;
  ctaUrl: string | null;
  iconEmoji: string | null;
  accentHex: string | null;
  marketplaceScope: MarketplaceSlug | 'all';
  impressions: number;
  clicks: number;
}

export type AdInquiryStatus = 'new' | 'approved' | 'rejected';

export interface AdInquiry {
  id: string;
  slotKey: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  targetUrl: string;
  pitch: string;
  budgetTier: string;
  status: AdInquiryStatus;
  createdAt: string;
}
