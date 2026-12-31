import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.ts';
import { getClientIp, recordAuditEvent } from './audit.ts';
import { generateSecureToken, timingSafeEqualStrings } from './crypto.ts';
import { sendFailure } from './errors.ts';

const CSRF_TOKEN_FORMAT = /^[A-Za-z0-9_-]{32,128}$/;
const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function parseOrigin(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function isPermittedOrigin(origin: string | null, req: Request): boolean {
  if (!origin) {
    return false;
  }
  if (env.ALLOWED_ORIGINS.includes(origin)) {
    return true;
  }

  // On Netlify hosting (including deploy previews and branch deploys), permit exact same-host Netlify origins.
  if (process.env.NETLIFY === 'true') {
    const forwardedHost = req.get('x-forwarded-host') || req.get('host') || '';
    const host = forwardedHost.split(',')[0].trim().toLowerCase();
    if (host.endsWith('.netlify.app') && origin === `https://${host}`) {
      return true;
    }
    if (
      process.env.NETLIFY_DEV === 'true' &&
      (host.startsWith('localhost:') || host.startsWith('127.0.0.1:')) &&
      origin === `http://${host}`
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Sets the readable `mosa_csrf` cookie (SameSite=Lax) for double-submit CSRF protection.
 */
export function setCsrfCookie(res: Response, token?: string): string {
  const csrfToken = token && CSRF_TOKEN_FORMAT.test(token) ? token : generateSecureToken(32);
  res.cookie(env.CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
    maxAge: env.SESSION_TTL_MS,
  });
  return csrfToken;
}

/**
 * Returns the session-bound CSRF token when authenticated, or issues/preserves an anonymous token.
 */
export function resolveOrIssueCsrfToken(req: Request, res: Response): string {
  if (req.sessionCsrfToken && CSRF_TOKEN_FORMAT.test(req.sessionCsrfToken)) {
    return setCsrfCookie(res, req.sessionCsrfToken);
  }

  const existingCookie = req.cookies?.[env.CSRF_COOKIE_NAME];
  if (typeof existingCookie === 'string' && CSRF_TOKEN_FORMAT.test(existingCookie)) {
    return setCsrfCookie(res, existingCookie);
  }

  return setCsrfCookie(res);
}

/**
 * Double-submit + session-bound CSRF protection on all state-changing API requests,
 * paired with strict Origin / Referer verification against ALLOWED_ORIGINS when present.
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  if (SAFE_HTTP_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const originHeader = req.get('origin');
  if (originHeader !== undefined) {
    const parsedOrigin = parseOrigin(originHeader);
    if (!isPermittedOrigin(parsedOrigin, req)) {
      recordAuditEvent({
        eventType: 'CSRF_REJECTED',
        actorUserId: req.user?.id ?? null,
        actorRole: req.user?.role ?? null,
        ipAddress: getClientIp(req),
        targetType: 'route',
        targetId: req.originalUrl,
        outcome: 'denied',
        detail: { reason: 'origin_mismatch' },
      });
      sendFailure(res, 403, 'CSRF_ORIGIN_MISMATCH', 'Request origin is not permitted.');
      return;
    }
  }

  const refererHeader = req.get('referer');
  if (refererHeader !== undefined) {
    const parsedRefererOrigin = parseOrigin(refererHeader);
    if (!isPermittedOrigin(parsedRefererOrigin, req)) {
      recordAuditEvent({
        eventType: 'CSRF_REJECTED',
        actorUserId: req.user?.id ?? null,
        actorRole: req.user?.role ?? null,
        ipAddress: getClientIp(req),
        targetType: 'route',
        targetId: req.originalUrl,
        outcome: 'denied',
        detail: { reason: 'referer_mismatch' },
      });
      sendFailure(res, 403, 'CSRF_ORIGIN_MISMATCH', 'Request referer is not permitted.');
      return;
    }
  }

  const cookieToken = req.cookies?.[env.CSRF_COOKIE_NAME];
  const headerToken = req.get('x-csrf-token');

  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    !CSRF_TOKEN_FORMAT.test(cookieToken) ||
    !CSRF_TOKEN_FORMAT.test(headerToken) ||
    !timingSafeEqualStrings(cookieToken, headerToken)
  ) {
    recordAuditEvent({
      eventType: 'CSRF_REJECTED',
      actorUserId: req.user?.id ?? null,
      actorRole: req.user?.role ?? null,
      ipAddress: getClientIp(req),
      targetType: 'route',
      targetId: req.originalUrl,
      outcome: 'denied',
      detail: { reason: 'token_mismatch' },
    });
    sendFailure(res, 403, 'CSRF_INVALID', 'Invalid or missing CSRF token.');
    return;
  }

  // Bind CSRF validation to the authenticated session's CSRF token when a session is active.
  if (
    req.sessionCsrfToken &&
    !timingSafeEqualStrings(headerToken, req.sessionCsrfToken)
  ) {
    recordAuditEvent({
      eventType: 'CSRF_REJECTED',
      actorUserId: req.user?.id ?? null,
      actorRole: req.user?.role ?? null,
      ipAddress: getClientIp(req),
      targetType: 'route',
      targetId: req.originalUrl,
      outcome: 'denied',
      detail: { reason: 'session_binding_mismatch' },
    });
    sendFailure(res, 403, 'CSRF_INVALID', 'CSRF token does not match active session.');
    return;
  }

  next();
}
