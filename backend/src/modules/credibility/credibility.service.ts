import type { CredibilityEvent, CredibilityTier } from '@mosa/shared';
import { getDb } from '../../db/connection.ts';
import { recordAuditEvent } from '../../security/audit.ts';
import { generateSecureToken } from '../../security/crypto.ts';
import { AppError } from '../../security/errors.ts';

interface CredibilityEventRow {
  id: string;
  user_id: string;
  booking_id: string | null;
  event_type: string;
  delta: number;
  score_before: number;
  score_after: number;
  reason: string;
  created_at: string;
}

export function getCredibilityTier(score: number): CredibilityTier {
  if (score >= 90) return 'excellent';
  if (score >= 70) return 'good';
  return 'warning';
}

function mapCredibilityRow(row: CredibilityEventRow): CredibilityEvent {
  return {
    id: row.id,
    userId: row.user_id,
    bookingId: row.booking_id,
    eventType: row.event_type,
    delta: Number(row.delta),
    scoreBefore: Number(row.score_before),
    scoreAfter: Number(row.score_after),
    reason: row.reason,
    createdAt: row.created_at,
  };
}

export function applyCredibilityDelta(input: {
  userId: string;
  bookingId: string | null;
  eventType: string;
  delta: number;
  reason: string;
  actorUserId?: string;
  actorRole?: string;
  ipAddress?: string;
}): { scoreBefore: number; scoreAfter: number; delta: number } {
  const db = getDb();
  const userRow = db
    .prepare('SELECT id, credibility_score FROM users WHERE id = ?')
    .get(input.userId) as { id: string; credibility_score: number } | undefined;

  if (!userRow) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found for credibility update.');
  }

  const scoreBefore = Number(userRow.credibility_score ?? 100);
  const scoreAfter = Math.max(0, Math.min(100, scoreBefore + input.delta));
  const actualDelta = scoreAfter - scoreBefore;
  const eventId = `cred_${generateSecureToken(12)}`;
  const nowIso = new Date().toISOString();

  db.prepare('UPDATE users SET credibility_score = ? WHERE id = ?').run(scoreAfter, input.userId);
  db.prepare(
    `INSERT INTO credibility_events (
      id, user_id, booking_id, event_type, delta, score_before, score_after, reason, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    eventId,
    input.userId,
    input.bookingId,
    input.eventType,
    actualDelta,
    scoreBefore,
    scoreAfter,
    input.reason,
    nowIso,
  );

  recordAuditEvent({
    eventType: 'CREDIBILITY_UPDATED',
    actorUserId: input.actorUserId ?? input.userId,
    actorRole: input.actorRole ?? null,
    ipAddress: input.ipAddress ?? null,
    targetType: 'user',
    targetId: input.userId,
    outcome: 'success',
    detail: {
      bookingId: input.bookingId,
      eventType: input.eventType,
      scoreBefore,
      scoreAfter,
      delta: actualDelta,
    },
  });

  return { scoreBefore, scoreAfter, delta: actualDelta };
}

export function getUserCredibilityProfile(userId: string): {
  userId: string;
  score: number;
  tier: CredibilityTier;
  events: CredibilityEvent[];
} {
  const db = getDb();
  const row = db
    .prepare('SELECT id, credibility_score FROM users WHERE id = ?')
    .get(userId) as { id: string; credibility_score: number } | undefined;

  if (!row) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  }

  const score = Number(row.credibility_score ?? 100);
  const events = db
    .prepare(
      `SELECT id, user_id, booking_id, event_type, delta, score_before, score_after, reason, created_at
       FROM credibility_events
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 25`,
    )
    .all(userId) as unknown as CredibilityEventRow[];

  return {
    userId: row.id,
    score,
    tier: getCredibilityTier(score),
    events: events.map(mapCredibilityRow),
  };
}

export function getPublicUserCredibility(userId: string): {
  userId: string;
  score: number;
  tier: CredibilityTier;
} {
  const db = getDb();
  const row = db
    .prepare('SELECT id, credibility_score FROM users WHERE id = ?')
    .get(userId) as { id: string; credibility_score: number } | undefined;

  if (!row) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  }

  const score = Number(row.credibility_score ?? 100);
  return {
    userId: row.id,
    score,
    tier: getCredibilityTier(score),
  };
}
