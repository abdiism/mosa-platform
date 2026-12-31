import { z } from 'zod';
import { safeStringSchema } from '../../security/sanitize.ts';

export const marketplaceEnum = z.enum([
  'beauty',
  'food',
  'shop',
  'services',
  'events',
  'living',
]);

export const actionModeEnum = z.enum([
  'book',
  'order',
  'buy',
  'rent',
  'custom',
  'hire',
  'attend',
  'connect',
]);

export const locationHubEnum = z.enum(['rudn', 'belyaevo', 'moscow']);

export const communityEnum = z.enum([
  'nigerian',
  'ghanaian',
  'kenyan',
  'ethiopian',
  'indian',
  'pakistani',
  'bangladeshi',
  'egyptian',
  'chinese',
  'brazilian',
  'russian',
  'pan-african',
  'south-asian',
  'latin-american',
  'arabic-speaking',
  'francophone',
]);

export const intentionEnum = z.enum([
  'change-hairstyle',
  'celebrate-birthday',
  'graduating',
  'just-arrived',
  'miss-home-food',
  'getting-married',
  'earn-money',
  'leaving-russia',
  'meet-people',
  'starting-business',
]);

export const listingStatusEnum = z.enum(['pending', 'approved', 'rejected', 'paused']);

const booleanQueryParam = z
  .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
  .transform((val) => val === true || val === 'true' || val === '1');

export const listingQuerySchema = z.object({
  marketplace: marketplaceEnum.optional(),
  subcategory: safeStringSchema(1, 100).optional(),
  categoryGroup: safeStringSchema(1, 100).optional(),
  community: communityEnum.optional(),
  intention: intentionEnum.optional(),
  locationHub: locationHubEnum.optional(),
  actionMode: actionModeEnum.optional(),
  language: safeStringSchema(1, 40).optional(),
  q: safeStringSchema(1, 120).optional(),
  featured: booleanQueryParam.optional(),
  limit: z.coerce.number().int().min(1).max(500).default(50),
  offset: z.coerce.number().int().min(0).max(1000).default(0),
});

export type ListingQueryInput = z.infer<typeof listingQuerySchema>;
