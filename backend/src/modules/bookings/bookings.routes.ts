import { Router } from 'express';
import { getClientIp } from '../../security/audit.ts';
import { asyncHandler, getRouteParam, sendSuccess } from '../../security/errors.ts';
import { createRateLimiter } from '../../security/rate-limit.ts';
import { requireAuth } from '../../security/rbac.ts';
import { safeIdSchema } from '../../security/sanitize.ts';
import { createBookingSchema, updateBookingStatusSchema } from './bookings.schemas.ts';
import {
  createBooking,
  listCustomerBookings,
  updateBookingStatus,
} from './bookings.service.ts';

export function createBookingsRouter(options?: { disableRateLimit?: boolean }): Router {
  const router = Router();

  const bookingMutationLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    keyPrefix: 'bookings',
    message: 'Too many booking requests. Please wait a few minutes.',
    disabled: Boolean(options?.disableRateLimit),
  });

  router.use(requireAuth);

  router.get(
    '/',
    asyncHandler((req, res) => {
      const items = listCustomerBookings(req.user!.id);
      sendSuccess(res, { items });
    }),
  );

  router.post(
    '/',
    bookingMutationLimiter,
    asyncHandler((req, res) => {
      const input = createBookingSchema.parse(req.body);
      const booking = createBooking(req.user!, input, getClientIp(req));
      sendSuccess(res, booking, 201);
    }),
  );

  router.patch(
    '/:id/status',
    bookingMutationLimiter,
    asyncHandler((req, res) => {
      const bookingId = safeIdSchema.parse(getRouteParam(req.params.id, 'id'));
      const input = updateBookingStatusSchema.parse(req.body);
      const updated = updateBookingStatus(req, bookingId, input);
      sendSuccess(res, updated);
    }),
  );

  return router;
}
