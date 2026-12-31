import cookieParser from 'cookie-parser';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { initDatabase, initDatabaseAsync } from './db/connection.ts';
import { getSupabaseConnectorStatus } from './db/supabase.ts';
import { createAdminRouter } from './modules/admin/admin.routes.ts';
import { createAdsRouter } from './modules/ads/ads.routes.ts';
import { createAuthRouter } from './modules/auth/auth.routes.ts';
import { createBookingsRouter } from './modules/bookings/bookings.routes.ts';
import { createCredibilityRouter } from './modules/credibility/credibility.routes.ts';
import { createListingsRouter } from './modules/listings/listings.routes.ts';
import { createReviewsRouter } from './modules/reviews/reviews.routes.ts';
import { createSavedRouter } from './modules/saved/saved.routes.ts';
import { createSellerRouter } from './modules/seller/seller.routes.ts';
import { csrfProtection } from './security/csrf.ts';
import { AppError, sendFailure, sendSuccess } from './security/errors.ts';
import { corsMiddleware, securityHeaders } from './security/headers.ts';
import { createRateLimiter } from './security/rate-limit.ts';
import { sessionResolver } from './security/rbac.ts';

export interface CreateAppOptions {
  dbPath?: string;
  disableRateLimit?: boolean;
}

interface ExpressBodyParserError extends Error {
  status?: number;
  type?: string;
}

function buildExpressApp(options?: CreateAppOptions): Express {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.NETLIFY === 'true' || process.env.TRUST_PROXY === 'true') {
    app.set('trust proxy', 1);
  }

  app.use(securityHeaders);
  app.use(corsMiddleware);

  // Strict 64kb JSON limit globally; 2mb limit scoped strictly to seller listing media uploads.
  const sellerJsonParser = express.json({ limit: '2mb' });
  const defaultJsonParser = express.json({ limit: '64kb' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/seller')) {
      sellerJsonParser(req, res, next);
      return;
    }
    defaultJsonParser(req, res, next);
  });
  app.use(cookieParser());

  const generalApiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 300,
    keyPrefix: 'api_global',
    message: 'Too many requests. Please try again shortly.',
    disabled: Boolean(options?.disableRateLimit),
  });

  app.use('/api', generalApiLimiter);
  app.use('/api', sessionResolver);
  app.use('/api', csrfProtection);

  app.get('/api/health', (_req, res) => {
    const supabaseStatus = getSupabaseConnectorStatus();
    sendSuccess(res, {
      status: 'ok',
      service: 'mosa-backend',
      databaseDriver: supabaseStatus.activeDriver,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRouter({ disableRateLimit: options?.disableRateLimit }));
  app.use('/api/listings', createListingsRouter());
  app.use('/api/bookings', createBookingsRouter({ disableRateLimit: options?.disableRateLimit }));
  app.use('/api/credibility', createCredibilityRouter());
  app.use('/api/reviews', createReviewsRouter({ disableRateLimit: options?.disableRateLimit }));
  app.use('/api/saved', createSavedRouter());
  app.use('/api/placements', createAdsRouter({ disableRateLimit: options?.disableRateLimit }));
  app.use('/api/seller', createSellerRouter());
  app.use('/api/admin', createAdminRouter());

  // Global 404 JSON envelope
  app.use((_req: Request, res: Response) => {
    sendFailure(res, 404, 'NOT_FOUND', 'Resource not found.');
  });

  // Global error handler — never leaks stack traces, SQL errors, or internal paths
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      sendFailure(res, err.statusCode, err.code, err.message, err.details);
      return;
    }

    if (err instanceof ZodError) {
      sendFailure(res, 400, 'VALIDATION_ERROR', 'Invalid request input.', {
        issues: err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }

    const parserErr = err as ExpressBodyParserError | undefined;
    if (
      parserErr &&
      (parserErr.type === 'entity.parse.failed' ||
        (err instanceof SyntaxError && parserErr.status === 400))
    ) {
      sendFailure(res, 400, 'INVALID_JSON', 'Malformed JSON request body.');
      return;
    }

    if (parserErr && (parserErr.type === 'entity.too.large' || parserErr.status === 413)) {
      sendFailure(res, 413, 'PAYLOAD_TOO_LARGE', 'Request payload exceeds allowed size.');
      return;
    }

    if (process.env.NODE_ENV !== 'test') {
      const safeName = err instanceof Error ? err.name : 'UnknownError';
      console.error(`[mosa-backend] Unhandled error (${safeName})`);
    }

    sendFailure(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
  });

  return app;
}

export function createApp(options?: CreateAppOptions): Express {
  initDatabase(options?.dbPath);
  return buildExpressApp(options);
}

export async function createAppAsync(options?: CreateAppOptions): Promise<Express> {
  await initDatabaseAsync(options?.dbPath);
  return buildExpressApp(options);
}
