import { Router } from 'express';
import { asyncHandler, getRouteParam, sendSuccess } from '../../security/errors.ts';
import { requireAuth } from '../../security/rbac.ts';
import { safeIdSchema } from '../../security/sanitize.ts';
import {
  getPublicUserCredibility,
  getUserCredibilityProfile,
} from './credibility.service.ts';

export function createCredibilityRouter(): Router {
  const router = Router();

  router.get(
    '/me',
    requireAuth,
    asyncHandler((req, res) => {
      const profile = getUserCredibilityProfile(req.user!.id);
      sendSuccess(res, profile);
    }),
  );

  router.get(
    '/users/:userId',
    asyncHandler((req, res) => {
      const userId = safeIdSchema.parse(getRouteParam(req.params.userId, 'userId'));
      const summary = getPublicUserCredibility(userId);
      sendSuccess(res, summary);
    }),
  );

  return router;
}
