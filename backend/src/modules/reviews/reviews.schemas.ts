import { z } from 'zod';
import { safeIdSchema, safeStringSchema } from '../../security/sanitize.ts';

export const createReviewSchema = z.object({
  listingId: safeIdSchema,
  rating: z.number().int().min(1).max(5),
  comment: safeStringSchema(3, 800),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
