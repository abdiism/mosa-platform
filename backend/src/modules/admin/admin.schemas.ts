import { z } from 'zod';
import {
  safeHexColorSchema,
  safeOptionalStringSchema,
  safeStringSchema,
  safeUrlSchema,
} from '../../security/sanitize.ts';
import { listingStatusEnum, marketplaceEnum } from '../listings/listings.schemas.ts';

export const adminListingsQuerySchema = z.object({
  status: listingStatusEnum.optional(),
  marketplace: marketplaceEnum.optional(),
});

export const moderateListingSchema = z.object({
  status: listingStatusEnum,
  featured: z.boolean().optional(),
  verifySeller: z.boolean().optional(),
  reason: safeOptionalStringSchema(300),
});

export const adminInquiriesQuerySchema = z.object({
  status: z.enum(['new', 'approved', 'rejected']).optional(),
});

export const reviewAdInquirySchema = z.object({
  status: z.enum(['new', 'approved', 'rejected']),
  reason: safeOptionalStringSchema(300),
});

export const updateAdSlotSchema = z.object({
  status: z.enum(['occupied', 'open']).optional(),
  title: safeStringSchema(2, 100).optional(),
  advertiserName: safeStringSchema(2, 100).nullable().optional(),
  tagline: safeStringSchema(2, 160).nullable().optional(),
  taglineRu: safeStringSchema(2, 160).nullable().optional(),
  badgeText: safeStringSchema(1, 50).nullable().optional(),
  ctaUrl: safeUrlSchema.nullable().optional(),
  iconEmoji: safeStringSchema(1, 16).nullable().optional(),
  accentHex: safeHexColorSchema.nullable().optional(),
  marketplaceScope: z.union([z.literal('all'), marketplaceEnum]).optional(),
  priceWeeklyRub: z.number().int().min(0).max(1_000_000).optional(),
});

export const auditLogsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  eventType: safeStringSchema(2, 80).optional(),
});

export type AdminListingsQueryInput = z.infer<typeof adminListingsQuerySchema>;
export type ModerateListingInput = z.infer<typeof moderateListingSchema>;
export type AdminInquiriesQueryInput = z.infer<typeof adminInquiriesQuerySchema>;
export type ReviewAdInquiryInput = z.infer<typeof reviewAdInquirySchema>;
export type UpdateAdSlotInput = z.infer<typeof updateAdSlotSchema>;
export type AuditLogsQueryInput = z.infer<typeof auditLogsQuerySchema>;
