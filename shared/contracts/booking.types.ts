import type { MarketplaceSlug } from './marketplace.types.ts';

export type BookingStatus =
  | 'pending'
  | 'accepted'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'unfulfilled';

export type CredibilityTier = 'excellent' | 'good' | 'warning';

export interface CredibilityEvent {
  id: string;
  userId: string;
  bookingId: string | null;
  eventType: string;
  delta: number;
  scoreBefore: number;
  scoreAfter: number;
  reason: string;
  createdAt: string;
}

export interface BookingRequest {
  id: string;
  listingId: string;
  listingTitle: string;
  marketplace: MarketplaceSlug;
  customerId: string;
  customerName: string;
  customerCredibilityScore: number;
  sellerId: string;
  sellerName: string;
  sellerCredibilityScore: number;
  preferredDate: string;
  notes: string;
  contactChannel: string;
  status: BookingStatus;
  cancelledBy?: string | null;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  listingId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}
