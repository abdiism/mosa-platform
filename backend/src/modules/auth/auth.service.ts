import type { PublicUser, SupportedLanguage, UserRole } from '@mosa/shared';
import { env } from '../../config/env.ts';
import { getDb } from '../../db/connection.ts';
import { recordAuditEvent } from '../../security/audit.ts';
import {
  generateSecureToken,
  hashPassword,
  hashToken,
  revokeSessionHash,
  signStatelessSessionToken,
  verifyPassword,
} from '../../security/crypto.ts';
import { AppError } from '../../security/errors.ts';
import type { LoginInput, RegisterInput, UpdateProfileInput } from './auth.schemas.ts';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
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

function parseLanguagesJson(raw: string | null | undefined): string[] {
  if (!raw) return ['English'];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : ['English'];
  } catch {
    return ['English'];
  }
}

export interface IssuedSession {
  rawSessionToken: string;
  csrfToken: string;
  expiresAt: string;
}

export interface AuthResult {
  user: PublicUser;
  session: IssuedSession;
}

// Constant-time timing shield for non-existent user login attempts.
const DUMMY_PASSWORD_HASH = hashPassword('mosa-constant-time-dummy-password-2026');

function mapUserRow(row: UserRow): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    preferredLanguage: row.preferred_language,
    campusZone: row.campus_zone,
    bio: row.bio ?? '',
    avatarUrl: row.avatar_url ?? null,
    languagesSpoken: parseLanguagesJson(row.languages_json),
    verifiedSeller: row.verified_seller === 1,
    credibilityScore: Number(row.credibility_score ?? 100),
    createdAt: row.created_at,
  };
}

function createSessionForUser(user: PublicUser): IssuedSession {
  const db = getDb();
  const csrfToken = generateSecureToken(32);
  const now = new Date();
  const expiresMs = now.getTime() + env.SESSION_TTL_MS;
  const expiresAt = new Date(expiresMs).toISOString();
  const sid = generateSecureToken(20);

  const rawSessionToken =
    process.env.NETLIFY === 'true'
      ? signStatelessSessionToken(
          {
            sid,
            uid: user.id,
            role: user.role,
            csrf: csrfToken,
            exp: expiresMs,
            name: user.name,
            email: user.email,
            lang: user.preferredLanguage,
            zone: user.campusZone,
          },
          env.SESSION_SECRET,
        )
      : generateSecureToken(32);

  const tokenHash = hashToken(rawSessionToken);

  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, csrf_token, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(tokenHash, user.id, csrfToken, expiresAt, now.toISOString());

  return { rawSessionToken, csrfToken, expiresAt };
}

export function registerUser(input: RegisterInput, ipAddress: string): AuthResult {
  const db = getDb();

  // Defense-in-depth: registration may NEVER elevate to 'admin'.
  const safeRole: 'customer' | 'seller' = input.role === 'seller' ? 'seller' : 'customer';

  const existing = db
    .prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)')
    .get(input.email) as { id: string } | undefined;

  if (existing) {
    recordAuditEvent({
      eventType: 'AUTH_REGISTER_FAILURE',
      ipAddress,
      targetType: 'user',
      outcome: 'failure',
      detail: { reason: 'email_exists', email: input.email },
    });
    throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
  }

  const userId = `usr_${generateSecureToken(12)}`;
  const passwordHash = hashPassword(input.password);
  const nowIso = new Date().toISOString();

  db.prepare(
    `INSERT INTO users (
      id, name, email, password_hash, role, preferred_language,
      campus_zone, bio, avatar_url, languages_json, verified_seller, credibility_score, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    userId,
    input.name,
    input.email,
    passwordHash,
    safeRole,
    input.preferredLanguage,
    input.campusZone,
    '',
    null,
    JSON.stringify(['English']),
    0,
    100,
    nowIso,
  );

  const user: PublicUser = {
    id: userId,
    name: input.name,
    email: input.email,
    role: safeRole,
    preferredLanguage: input.preferredLanguage,
    campusZone: input.campusZone,
    bio: '',
    avatarUrl: null,
    languagesSpoken: ['English'],
    verifiedSeller: false,
    credibilityScore: 100,
    createdAt: nowIso,
  };

  const session = createSessionForUser(user);

  recordAuditEvent({
    eventType: 'AUTH_REGISTER_SUCCESS',
    actorUserId: user.id,
    actorRole: user.role,
    ipAddress,
    targetType: 'user',
    targetId: user.id,
    outcome: 'success',
    detail: { role: user.role },
  });

  return { user, session };
}

export function loginUser(input: LoginInput, ipAddress: string): AuthResult {
  const db = getDb();

  const row = db
    .prepare(
      `SELECT id, name, email, password_hash, role, preferred_language,
              campus_zone, bio, avatar_url, languages_json,
              verified_seller, credibility_score, created_at
       FROM users
       WHERE LOWER(email) = LOWER(?)`,
    )
    .get(input.email) as UserRow | undefined;

  if (!row) {
    // Run scrypt verification against dummy hash to mitigate timing enumeration.
    verifyPassword(input.password, DUMMY_PASSWORD_HASH);
    recordAuditEvent({
      eventType: 'AUTH_LOGIN_FAILURE',
      ipAddress,
      targetType: 'user',
      outcome: 'failure',
      detail: { reason: 'invalid_credentials', email: input.email },
    });
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const valid = verifyPassword(input.password, row.password_hash);
  if (!valid) {
    recordAuditEvent({
      eventType: 'AUTH_LOGIN_FAILURE',
      actorUserId: row.id,
      actorRole: row.role,
      ipAddress,
      targetType: 'user',
      targetId: row.id,
      outcome: 'failure',
      detail: { reason: 'invalid_credentials' },
    });
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const user = mapUserRow(row);
  const session = createSessionForUser(user);

  recordAuditEvent({
    eventType: 'AUTH_LOGIN_SUCCESS',
    actorUserId: user.id,
    actorRole: user.role,
    ipAddress,
    targetType: 'user',
    targetId: user.id,
    outcome: 'success',
  });

  return { user, session };
}

export function logoutSession(
  sessionId: string | undefined,
  actorUser: PublicUser | undefined,
  ipAddress: string,
): void {
  if (!sessionId) {
    return;
  }

  revokeSessionHash(sessionId);
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sessionId);

  recordAuditEvent({
    eventType: 'AUTH_LOGOUT',
    actorUserId: actorUser?.id ?? null,
    actorRole: actorUser?.role ?? null,
    ipAddress,
    targetType: 'session',
    outcome: 'success',
  });
}

export function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
  ipAddress: string,
): PublicUser {
  const db = getDb();
  const updates: string[] = [];
  const params: Array<string | null> = [];

  if (input.name !== undefined) {
    updates.push('name = ?');
    params.push(input.name);
  }
  if (input.bio !== undefined) {
    updates.push('bio = ?');
    params.push(input.bio);
  }
  if (input.campusZone !== undefined) {
    updates.push('campus_zone = ?');
    params.push(input.campusZone);
  }
  if (input.preferredLanguage !== undefined) {
    updates.push('preferred_language = ?');
    params.push(input.preferredLanguage);
  }
  if (input.languagesSpoken !== undefined) {
    updates.push('languages_json = ?');
    params.push(JSON.stringify(input.languagesSpoken));
  }
  if (input.avatarUrl !== undefined) {
    updates.push('avatar_url = ?');
    params.push(input.avatarUrl && input.avatarUrl.length > 0 ? input.avatarUrl : null);
  }

  if (updates.length > 0) {
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params, userId);
    recordAuditEvent({
      eventType: 'PROFILE_UPDATED',
      actorUserId: userId,
      ipAddress,
      targetType: 'user',
      targetId: userId,
      outcome: 'success',
      detail: { fields: updates.length },
    });
  }

  const row = db
    .prepare(
      `SELECT id, name, email, password_hash, role, preferred_language,
              campus_zone, bio, avatar_url, languages_json,
              verified_seller, credibility_score, created_at
       FROM users
       WHERE id = ?`,
    )
    .get(userId) as UserRow | undefined;

  if (!row) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  }
  return mapUserRow(row);
}
