import { Router } from 'express';
import { asyncHandler, getRouteParam, sendSuccess } from '../../security/errors.ts';
import { safeIdSchema } from '../../security/sanitize.ts';
import { listingQuerySchema } from './listings.schemas.ts';
import {
  getListingByIdOrSlug,
  getListingCounts,
  queryApprovedListings,
} from './listings.service.ts';

export function createListingsRouter(): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler((req, res) => {
      const filters = listingQuerySchema.parse(req.query);
      const result = queryApprovedListings(filters);
      sendSuccess(res, result);
    }),
  );

  router.get(
    '/counts',
    asyncHandler((_req, res) => {
      const counts = getListingCounts();
      sendSuccess(res, counts);
    }),
  );

  router.get(
    '/:idOrSlug',
    asyncHandler((req, res) => {
      const idOrSlug = safeIdSchema.parse(getRouteParam(req.params.idOrSlug, 'idOrSlug'));
      const listing = getListingByIdOrSlug(idOrSlug, req.user);
      sendSuccess(res, listing);
    }),
  );

  return router;
}
