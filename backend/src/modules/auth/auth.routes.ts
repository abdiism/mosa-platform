import { Router, type Response } from 'express';
import type { AuthSessionState } from '@mosa/shared';
import { env } from '../../config/env.ts';
import { getClientIp } from '../../security/audit.ts';
import { resolveOrIssueCsrfToken, setCsrfCookie } from '../../security/csrf.ts';
import { asyncHandler, sendSuccess } from '../../security/errors.ts';
import { createRateLimiter } from '../../security/rate-limit.ts';
import { requireAuth } from '../../security/rbac.ts';
import { loginSchema, registerSchema, updateProfileSchema } from './auth.schemas.ts';
import { loginUser, logoutSession, registerUser, updateUserProfile } from './auth.service.ts';

function setSessionCookie(res: Response, rawSessionToken: string): void {
  res.cookie(env.SESSION_COOKIE_NAME, rawSessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
    maxAge: env.SESSION_TTL_MS,
  });
}

function clearSessionCookie(res: Response): void {
  res.clearCookie(env.SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
  });
}

export function createAuthRouter(options?: { disableRateLimit?: boolean }): Router {
  const router = Router();

  const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 15,
    keyPrefix: 'auth',
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
    disabled: Boolean(options?.disableRateLimit),
  });

  router.get(
    '/session',
    asyncHandler((req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const csrfToken = resolveOrIssueCsrfToken(req, res);
      const state: AuthSessionState = {
        authenticated: Boolean(req.user),
        user: req.user ?? null,
        csrfToken,
      };
      sendSuccess(res, state);
    }),
  );

  router.post(
    '/register',
    authRateLimiter,
    asyncHandler((req, res) => {
      const input = registerSchema.parse(req.body);
      const { user, session } = registerUser(input, getClientIp(req));
      setSessionCookie(res, session.rawSessionToken);
      const csrfToken = setCsrfCookie(res, session.csrfToken);
      const state: AuthSessionState = {
        authenticated: true,
        user,
        csrfToken,
      };
      sendSuccess(res, state, 201);
    }),
  );

  router.post(
    '/login',
    authRateLimiter,
    asyncHandler((req, res) => {
      const input = loginSchema.parse(req.body);
      const { user, session } = loginUser(input, getClientIp(req));
      setSessionCookie(res, session.rawSessionToken);
      const csrfToken = setCsrfCookie(res, session.csrfToken);
      const state: AuthSessionState = {
        authenticated: true,
        user,
        csrfToken,
      };
      sendSuccess(res, state, 200);
    }),
  );

  router.post(
    '/logout',
    asyncHandler((req, res) => {
      logoutSession(req.sessionId, req.user, getClientIp(req));
      clearSessionCookie(res);
      const csrfToken = setCsrfCookie(res);
      const state: AuthSessionState = {
        authenticated: false,
        user: null,
        csrfToken,
      };
      sendSuccess(res, state, 200);
    }),
  );

  router.patch(
    '/profile',
    requireAuth,
    asyncHandler((req, res) => {
      const input = updateProfileSchema.parse(req.body);
      const user = updateUserProfile(req.user!.id, input, getClientIp(req));
      sendSuccess(res, { user }, 200);
    }),
  );

  return router;
}
