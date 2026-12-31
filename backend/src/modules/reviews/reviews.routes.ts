import { Router } from 'express';
import { getClientIp } from '../../security/audit.ts';
import { asyncHandler, getRouteParam, sendSuccess } from '../../security/errors.ts';
import { createRateLimiter } from '../../security/rate-limit.ts';
import { requireAuth } from '../../security/rbac.ts';
import { safeIdSchema } from '../../security/sanitize.ts';
import { createReviewSchema } from './reviews.schemas.ts';
import { createReview, listReviewsForListing } from './reviews.service.ts';

export function createReviewsRouter(options?: { disableRateLimit?: boolean }): Router {
  const router = Router();

  const reviewMutationLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    keyPrefix: 'reviews',
    message: 'Too many review submissions. Please wait before submitting again.',
    disabled: Boolean(options?.disableRateLimit),
  });

  router.get(
    '/:listingId',
    asyncHandler((req, res) => {
      const listingId = safeIdSchema.parse(getRouteParam(req.params.listingId, 'listingId'));
      const data = listReviewsForListing(listingId, req.user);
      sendSuccess(res, data);
    }),
  );

  router.post(
    '/',
    requireAuth,
    reviewMutationLimiter,
    asyncHandler((req, res) => {
      const input = createReviewSchema.parse(req.body);
      const result = createReview(req.user!, input, getClientIp(req));
      sendSuccess(res, result, 201);
    }),
  );

  return router;
}
