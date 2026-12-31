import { z } from 'zod';
import { safeIdSchema, safeStringSchema } from '../../security/sanitize.ts';

export const createBookingSchema = z.object({
  listingId: safeIdSchema,
  preferredDate: safeStringSchema(2, 60),
  notes: safeStringSchema(0, 600).default(''),
  contactChannel: safeStringSchema(2, 80),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(['pending', 'accepted', 'completed', 'cancelled', 'no_show', 'unfulfilled']),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;
