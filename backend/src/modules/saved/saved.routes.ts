import { Router } from 'express';
import { asyncHandler, getRouteParam, sendSuccess } from '../../security/errors.ts';
import { requireAuth } from '../../security/rbac.ts';
import { savedListingParamSchema } from './saved.schemas.ts';
import { listSavedItems, removeSavedListing, saveListing } from './saved.service.ts';

export function createSavedRouter(): Router {
  const router = Router();

  router.use(requireAuth);

  router.get(
    '/',
    asyncHandler((req, res) => {
      const data = listSavedItems(req.user!.id);
      sendSuccess(res, data);
    }),
  );

  router.post(
    '/:listingId',
    asyncHandler((req, res) => {
      const { listingId } = savedListingParamSchema.parse({
        listingId: getRouteParam(req.params.listingId, 'listingId'),
      });
      const result = saveListing(req.user!.id, listingId);
      sendSuccess(res, { saved: result.saved, listingId: result.listingId }, result.created ? 201 : 200);
    }),
  );

  router.delete(
    '/:listingId',
    asyncHandler((req, res) => {
      const { listingId } = savedListingParamSchema.parse({
        listingId: getRouteParam(req.params.listingId, 'listingId'),
      });
      const result = removeSavedListing(req.user!.id, listingId);
      sendSuccess(res, result);
    }),
  );

  return router;
}
