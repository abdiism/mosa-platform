import { Router } from 'express';
import { getClientIp } from '../../security/audit.ts';
import { asyncHandler, getRouteParam, sendSuccess } from '../../security/errors.ts';
import { requireAuth, requireRole } from '../../security/rbac.ts';
import { safeIdSchema } from '../../security/sanitize.ts';
import {
  adminInquiriesQuerySchema,
  adminListingsQuerySchema,
  auditLogsQuerySchema,
  moderateListingSchema,
  reviewAdInquirySchema,
  updateAdSlotSchema,
} from './admin.schemas.ts';
import {
  getAdminOverview,
  listAdInquiries,
  listAdminListings,
  listAuditLogs,
  moderateListing,
  reviewAdInquiry,
  updateAdSlot,
} from './admin.service.ts';

export function createAdminRouter(): Router {
  const router = Router();

  router.use(requireAuth, requireRole('admin'));

  router.get(
    '/overview',
    asyncHandler((_req, res) => {
      const overview = getAdminOverview();
      sendSuccess(res, overview);
    }),
  );

  router.get(
    '/listings',
    asyncHandler((req, res) => {
      const filters = adminListingsQuerySchema.parse(req.query);
      const items = listAdminListings(filters);
      sendSuccess(res, { items });
    }),
  );

  router.patch(
    '/listings/:id/moderate',
    asyncHandler((req, res) => {
      const listingId = safeIdSchema.parse(getRouteParam(req.params.id, 'id'));
      const input = moderateListingSchema.parse(req.body);
      const updated = moderateListing(req.user!, listingId, input, getClientIp(req));
      sendSuccess(res, updated);
    }),
  );

  router.get(
    '/placements/inquiries',
    asyncHandler((req, res) => {
      const filters = adminInquiriesQuerySchema.parse(req.query);
      const items = listAdInquiries(filters);
      sendSuccess(res, { items });
    }),
  );

  router.patch(
    '/placements/inquiries/:id',
    asyncHandler((req, res) => {
      const inquiryId = safeIdSchema.parse(getRouteParam(req.params.id, 'id'));
      const input = reviewAdInquirySchema.parse(req.body);
      const updated = reviewAdInquiry(req.user!, inquiryId, input, getClientIp(req));
      sendSuccess(res, updated);
    }),
  );

  router.patch(
    '/placements/slots/:slotKey',
    asyncHandler((req, res) => {
      const slotKey = safeIdSchema.parse(getRouteParam(req.params.slotKey, 'slotKey'));
      const input = updateAdSlotSchema.parse(req.body);
      const updated = updateAdSlot(req.user!, slotKey, input, getClientIp(req));
      sendSuccess(res, updated);
    }),
  );

  router.get(
    '/audit-logs',
    asyncHandler((req, res) => {
      const filters = auditLogsQuerySchema.parse(req.query);
      const items = listAuditLogs(filters);
      sendSuccess(res, { items });
    }),
  );

  return router;
}
