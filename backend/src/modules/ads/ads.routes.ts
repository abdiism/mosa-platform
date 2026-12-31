import { Router } from 'express';
import { getClientIp } from '../../security/audit.ts';
import { asyncHandler, getRouteParam, sendSuccess } from '../../security/errors.ts';
import { createRateLimiter } from '../../security/rate-limit.ts';
import { safeIdSchema } from '../../security/sanitize.ts';
import { adSlotsQuerySchema, createAdInquirySchema } from './ads.schemas.ts';
import { listAdSlots, recordAdSlotClick, submitAdInquiry } from './ads.service.ts';

export function createAdsRouter(options?: { disableRateLimit?: boolean }): Router {
  const router = Router();

  const inquiryLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 10,
    keyPrefix: 'ad_inquiries',
    message: 'Too many sponsorship inquiries submitted. Please try again later.',
    disabled: Boolean(options?.disableRateLimit),
  });

  router.get(
    '/slots',
    asyncHandler((req, res) => {
      const filters = adSlotsQuerySchema.parse(req.query);
      const items = listAdSlots(filters);
      sendSuccess(res, { items });
    }),
  );

  router.post(
    '/slots/:slotKey/click',
    asyncHandler((req, res) => {
      const slotKey = safeIdSchema.parse(getRouteParam(req.params.slotKey, 'slotKey'));
      const result = recordAdSlotClick(slotKey);
      sendSuccess(res, result);
    }),
  );

  router.post(
    '/inquiries',
    inquiryLimiter,
    asyncHandler((req, res) => {
      const input = createAdInquirySchema.parse(req.body);
      const inquiry = submitAdInquiry(input, getClientIp(req));
      sendSuccess(res, inquiry, 201);
    }),
  );

  return router;
}
