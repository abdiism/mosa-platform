import type { Request } from 'express';
import { getDb } from '../db/connection.ts';
import { generateSecureToken } from './crypto.ts';

export type AuditOutcome = 'success' | 'failure' | 'denied';

export interface AuditEventInput {
  eventType: string;
  actorUserId?: string | null;
  actorRole?: string | null;
  ipAddress?: string | null;
  targetType?: string | null;
  targetId?: string | null;
  outcome: AuditOutcome;
  detail?: Record<string, unknown>;
}

export interface AuditLogEntry {
  id: string;
  eventType: string;
  actorUserId: string | null;
  actorRole: string | null;
  ipAddress: string | null;
  targetType: string | null;
  targetId: string | null;
  outcome: AuditOutcome;
  detail: Record<string, unknown>;
  createdAt: string;
}

const REDACTED_KEYS = new Set([
  'password',
  'passwordhash',
  'password_hash',
  'token',
  'sessiontoken',
  'csrftoken',
  'cookie',
  'authorization',
]);

function redactSensitiveDetail(detail: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(detail)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) {
      clean[key] = '[REDACTED]';
    } else {
      clean[key] = value;
    }
  }
  return clean;
}

/**
 * Extracts normalized client IP without trusting spoofable proxy headers unless configured.
 */
export function getClientIp(req: Request): string {
  const raw = req.ip || req.socket?.remoteAddress || 'unknown';
  return raw.startsWith('::ffff:') ? raw.slice(7) : raw;
}

/**
 * Records a structured security or moderation audit event into SQLite using parameterized SQL.
 */
export function recordAuditEvent(input: AuditEventInput): void {
  try {
    const db = getDb();
    const id = `aud_${generateSecureToken(12)}`;
    const now = new Date().toISOString();
    const safeDetail = JSON.stringify(redactSensitiveDetail(input.detail ?? {}));

    db.prepare(
      `INSERT INTO audit_logs (
        id, event_type, actor_user_id, actor_role, ip_address,
        target_type, target_id, outcome, detail_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.eventType,
      input.actorUserId ?? null,
      input.actorRole ?? null,
      input.ipAddress ?? null,
      input.targetType ?? null,
      input.targetId ?? null,
      input.outcome,
      safeDetail,
      now,
    );
  } catch {
    // Audit recording must never crash an active request path or leak stack details.
  }
}
