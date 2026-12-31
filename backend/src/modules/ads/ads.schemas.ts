import { z } from 'zod';
import {
  safeEmailSchema,
  safeIdSchema,
  safeStringSchema,
  safeUrlSchema,
} from '../../security/sanitize.ts';
import { marketplaceEnum } from '../listings/listings.schemas.ts';

export const adPlacementEnum = z.enum([
  'rail_featured',
  'rail_grid',
  'rail_stack',
  'marketplace_banner',
]);

export const adSlotsQuerySchema = z.object({
  marketplace: marketplaceEnum.optional(),
  placement: adPlacementEnum.optional(),
});

export const createAdInquirySchema = z.object({
  slotKey: safeIdSchema,
  businessName: safeStringSchema(2, 100),
  contactName: safeStringSchema(2, 80),
  contactEmail: safeEmailSchema,
  targetUrl: safeUrlSchema,
  pitch: safeStringSchema(10, 1000),
  budgetTier: safeStringSchema(2, 60),
});

export type AdSlotsQueryInput = z.infer<typeof adSlotsQuerySchema>;
export type CreateAdInquiryInput = z.infer<typeof createAdInquirySchema>;
