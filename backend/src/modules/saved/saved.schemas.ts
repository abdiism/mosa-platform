import { z } from 'zod';
import { safeIdSchema } from '../../security/sanitize.ts';

export const savedListingParamSchema = z.object({
  listingId: safeIdSchema,
});
