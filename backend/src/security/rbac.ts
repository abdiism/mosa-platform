import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { PublicUser, SupportedLanguage, UserRole } from '@mosa/shared';
import { env } from '../config/env.ts';
import { getDb } from '../db/connection.ts';
import { getClientIp, recordAuditEvent } from './audit.ts';
import {
  hashToken,
  isSessionHashRevoked,
  verifyStatelessSessionToken,
} from './crypto.ts';
import { AppError, sendFailure } from './errors.ts';

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
      sessionId?: string;
      sessionCsrfToken?: string;
    }
  }
}

interface SessionUserRow {
  token_hash: string;
  csrf_token: string;
  expires_at: string;
  user_id: string;
  name: string;
  email: string;
  role: UserRole;
  preferred_language: SupportedLanguage;
  campus_zone: string;
  bio: string;
  avatar_url: string | null;
  languages_json: string;
  verified_seller: number;
  credibility_score: number;
  created_at: string;
}

const SESSION_COOKIE_REGEX = /^[A-Za-z0-9._-]{24,640}$/;

/**
 * Resolves the HttpOnly `mosa_sid` cookie by hashing it with SHA-256 and checking non-expired
 * sessions in SQLite. In serverless Netlify multi-container deployments, falls back cleanly to
 * verifying the HMAC-SHA256 signed session envelope when the SQLite row lives on another container.
 */
export function sessionResolver(req: Request, _res: Response, next: NextFunction): void {
  req.user = undefined;
  req.sessionId = undefined;
  req.sessionCsrfToken = undefined;

  const rawToken = req.cookies?.[env.SESSION_COOKIE_NAME];
  if (typeof rawToken !== 'string' || !SESSION_COOKIE_REGEX.test(rawToken)) {
    next();
    return;
  }

  const tokenHash = hashToken(rawToken);
  if (isSessionHashRevoked(tokenHash)) {
    next();
    return;
  }

  const nowIso = new Date().toISOString();
  const db = getDb();

  const row = db
    .prepare(
      `SELECT
        s.token_hash,
        s.csrf_token,
        s.expires_at,
        u.id AS user_id,
        u.name,
        u.email,
        u.role,
        u.preferred_language,
        u.campus_zone,
        u.bio,
        u.avatar_url,
        u.languages_json,
        u.verified_seller,
        u.credibility_score,
        u.created_at
      FROM sessions s
      INNER JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(tokenHash, nowIso) as SessionUserRow | undefined;

  if (!row) {
    // Opportunistically clean up expired session entry if present.
    db.prepare('DELETE FROM sessions WHERE token_hash = ? AND expires_at <= ?').run(tokenHash, nowIso);

    if (process.env.NETLIFY === 'true') {
      const claims = verifyStatelessSessionToken(rawToken, env.SESSION_SECRET);
      if (claims) {
        const userRow = db
          .prepare(
            `SELECT id AS user_id, name, email, role, preferred_language, campus_zone,
                    bio, avatar_url, languages_json, verified_seller, credibility_score, created_at
             FROM users
             WHERE id = ?`,
          )
          .get(claims.uid) as Omit<SessionUserRow, 'token_hash' | 'csrf_token' | 'expires_at'> | undefined;

        if (userRow) {
          let parsedLangs: string[] = ['English'];
          try {
            const rawLangs = JSON.parse(userRow.languages_json || '["English"]');
            if (Array.isArray(rawLangs)) {
              parsedLangs = rawLangs.filter((x) => typeof x === 'string');
            }
          } catch {
            parsedLangs = ['English'];
          }
          req.user = {
            id: userRow.user_id,
            name: userRow.name,
            email: userRow.email,
            role: userRow.role,
            preferredLanguage: userRow.preferred_language,
            campusZone: userRow.campus_zone,
            bio: userRow.bio ?? '',
            avatarUrl: userRow.avatar_url ?? null,
            languagesSpoken: parsedLangs,
            verifiedSeller: userRow.verified_seller === 1,
            credibilityScore: Number(userRow.credibility_score ?? 100),
            createdAt: userRow.created_at,
          };
          req.sessionId = tokenHash;
          req.sessionCsrfToken = claims.csrf;
        } else if (
          claims.email &&
          claims.name &&
          (claims.role === 'customer' || claims.role === 'seller' || claims.role === 'admin')
        ) {
          req.user = {
            id: claims.uid,
            name: claims.name,
            email: claims.email,
            role: claims.role as UserRole,
            preferredLanguage: (claims.lang as SupportedLanguage) || 'en',
            campusZone: claims.zone || 'RUDN Campus',
            bio: '',
            avatarUrl: null,
            languagesSpoken: ['English'],
            verifiedSeller: false,
            credibilityScore: 100,
            createdAt: nowIso,
          };
          req.sessionId = tokenHash;
          req.sessionCsrfToken = claims.csrf;
        }
      }
    }

    next();
    return;
  }

  let parsedLanguages: string[] = ['English'];
  try {
    const rawLangs = JSON.parse(row.languages_json || '["English"]');
    if (Array.isArray(rawLangs)) {
      parsedLanguages = rawLangs.filter((x) => typeof x === 'string');
    }
  } catch {
    parsedLanguages = ['English'];
  }

  req.user = {
    id: row.user_id,
    name: row.name,
    email: row.email,
    role: row.role,
    preferredLanguage: row.preferred_language,
    campusZone: row.campus_zone,
    bio: row.bio ?? '',
    avatarUrl: row.avatar_url ?? null,
    languagesSpoken: parsedLanguages,
    verifiedSeller: row.verified_seller === 1,
    credibilityScore: Number(row.credibility_score ?? 100),
    createdAt: row.created_at,
  };
  req.sessionId = row.token_hash;
  req.sessionCsrfToken = row.csrf_token;

  next();
}

/**
 * Requires an authenticated session user (401 otherwise).
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || !req.sessionId) {
    sendFailure(res, 401, 'UNAUTHORIZED', 'Authentication is required.');
    return;
  }
  next();
}

/**
 * Enforces that the authenticated user possesses one of the allowed roles (403 otherwise).
 */
export function requireRole(...roles: UserRole[]): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !req.sessionId) {
      sendFailure(res, 401, 'UNAUTHORIZED', 'Authentication is required.');
      return;
    }

    if (!roles.includes(req.user.role)) {
      recordAuditEvent({
        eventType: 'ACCESS_DENIED',
        actorUserId: req.user.id,
        actorRole: req.user.role,
        ipAddress: getClientIp(req),
        targetType: 'route',
        targetId: req.originalUrl,
        outcome: 'denied',
        detail: { requiredRoles: roles },
      });
      sendFailure(res, 403, 'FORBIDDEN', 'You do not have permission to perform this action.');
      return;
    }

    next();
  };
}

/**
 * Pure ownership or admin predicate.
 */
export function isOwnerOrAdmin(user: PublicUser, ownerId: string): boolean {
  return user.role === 'admin' || user.id === ownerId;
}

/**
 * Service-layer ownership guard throwing 403 and logging an audit denial on IDOR attempts.
 */
export function assertOwnerOrAdmin(
  req: Request,
  ownerId: string,
  targetType = 'resource',
  targetId?: string,
): void {
  if (!req.user) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
  }

  if (!isOwnerOrAdmin(req.user, ownerId)) {
    recordAuditEvent({
      eventType: 'ACCESS_DENIED',
      actorUserId: req.user.id,
      actorRole: req.user.role,
      ipAddress: getClientIp(req),
      targetType,
      targetId: targetId ?? null,
      outcome: 'denied',
      detail: { reason: 'ownership_mismatch' },
    });
    throw new AppError(403, 'FORBIDDEN', 'You do not own this resource.');
  }
}

/**
 * Middleware factory enforcing ownership (by fixed ID or request resolver) or admin role.
 */
export function requireOwnerOrAdmin(
  ownerIdOrResolver: string | ((req: Request) => string | undefined | null),
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendFailure(res, 401, 'UNAUTHORIZED', 'Authentication is required.');
      return;
    }

    const ownerId =
      typeof ownerIdOrResolver === 'function' ? ownerIdOrResolver(req) : ownerIdOrResolver;

    if (!ownerId || !isOwnerOrAdmin(req.user, ownerId)) {
      recordAuditEvent({
        eventType: 'ACCESS_DENIED',
        actorUserId: req.user.id,
        actorRole: req.user.role,
        ipAddress: getClientIp(req),
        targetType: 'route',
        targetId: req.originalUrl,
        outcome: 'denied',
        detail: { reason: 'ownership_mismatch' },
      });
      sendFailure(res, 403, 'FORBIDDEN', 'You do not own this resource.');
      return;
    }

    next();
  };
}
