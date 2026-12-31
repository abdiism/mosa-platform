import { z } from 'zod';
import {
  safeIdSchema,
  safeListingPhotosSchema,
  safeOptionalStringSchema,
  safeStringSchema,
} from '../../security/sanitize.ts';
import {
  actionModeEnum,
  communityEnum,
  intentionEnum,
  locationHubEnum,
  marketplaceEnum,
} from '../listings/listings.schemas.ts';

export const createSellerListingSchema = z.object({
  marketplace: marketplaceEnum,
  categoryGroup: safeStringSchema(2, 80),
  subcategory: safeStringSchema(2, 100),
  title: safeStringSchema(3, 120),
  titleRu: safeOptionalStringSchema(120),
  summary: safeStringSchema(10, 260),
  summaryRu: safeOptionalStringSchema(260),
  description: safeStringSchema(15, 3000),
  descriptionRu: safeOptionalStringSchema(3000),
  priceRub: z.number().int().min(0).max(10_000_000),
  priceUnit: safeStringSchema(1, 40),
  actionMode: actionModeEnum,
  locationHub: locationHubEnum,
  locationZone: safeStringSchema(2, 80),
  languages: z.array(safeStringSchema(2, 40)).min(1).max(10).default(['English']),
  communities: z.array(communityEnum).min(1).max(16),
  intentions: z.array(intentionEnum).max(10).default([]),
  tags: z.array(safeStringSchema(2, 40)).max(15).default([]),
  photos: safeListingPhotosSchema.default([]),
  launchPriorityCategory: safeIdSchema.nullable().optional(),
});

export const updateSellerListingSchema = createSellerListingSchema
  .partial()
  .extend({
    // Sellers can pause or resubmit to pending, never self-approve or reject.
    status: z.enum(['paused', 'pending']).optional(),
  });

export type CreateSellerListingInput = z.infer<typeof createSellerListingSchema>;
export type UpdateSellerListingInput = z.infer<typeof updateSellerListingSchema>;
