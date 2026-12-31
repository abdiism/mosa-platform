import { Router } from 'express';
import { getClientIp } from '../../security/audit.ts';
import { asyncHandler, getRouteParam, sendSuccess } from '../../security/errors.ts';
import { requireAuth, requireRole } from '../../security/rbac.ts';
import { safeIdSchema } from '../../security/sanitize.ts';
import {
  createSellerListingSchema,
  updateSellerListingSchema,
} from './seller.schemas.ts';
import {
  createSellerListing,
  deleteSellerListing,
  listSellerBookings,
  listSellerListings,
  updateSellerListing,
} from './seller.service.ts';

export function createSellerRouter(): Router {
  const router = Router();

  router.use(requireAuth, requireRole('seller', 'admin'));

  router.get(
    '/listings',
    asyncHandler((req, res) => {
      const items = listSellerListings(req.user!.id);
      sendSuccess(res, { items });
    }),
  );

  router.post(
    '/listings',
    asyncHandler((req, res) => {
      const input = createSellerListingSchema.parse(req.body);
      const listing = createSellerListing(req.user!, input, getClientIp(req));
      sendSuccess(res, listing, 201);
    }),
  );

  router.patch(
    '/listings/:id',
    asyncHandler((req, res) => {
      const listingId = safeIdSchema.parse(getRouteParam(req.params.id, 'id'));
      const input = updateSellerListingSchema.parse(req.body);
      const updated = updateSellerListing(req, listingId, input);
      sendSuccess(res, updated);
    }),
  );

  router.delete(
    '/listings/:id',
    asyncHandler((req, res) => {
      const listingId = safeIdSchema.parse(getRouteParam(req.params.id, 'id'));
      const result = deleteSellerListing(req, listingId);
      sendSuccess(res, result);
    }),
  );

  router.get(
    '/bookings',
    asyncHandler((req, res) => {
      const items = listSellerBookings(req.user!.id);
      sendSuccess(res, { items });
    }),
  );

  return router;
}
