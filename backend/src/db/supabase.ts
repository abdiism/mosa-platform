import { env } from '../config/env.ts';

export interface SupabaseConnectorConfig {
  configured: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  hasServiceRoleKey: boolean;
  hasDatabaseUrl: boolean;
  urlOrigin: string | null;
  activeDriver: 'sqlite' | 'supabase-ready';
}

export interface SupabaseHealthStatus extends SupabaseConnectorConfig {
  reachable: boolean;
  httpStatus: number | null;
  message: string;
}

function parseSafeOrigin(rawUrl: string | null): string | null {
  if (!rawUrl) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Returns redacted Supabase/Postgres readiness state without exposing credentials or secrets.
 */
export function getSupabaseConnectorStatus(): SupabaseConnectorConfig {
  const urlOrigin = parseSafeOrigin(env.SUPABASE_URL);
  const hasUrl = Boolean(urlOrigin);
  const hasAnonKey = Boolean(env.SUPABASE_ANON_KEY);
  const hasServiceRoleKey = Boolean(env.SUPABASE_SERVICE_ROLE_KEY);
  const hasDatabaseUrl = Boolean(env.DATABASE_URL);
  const configured = hasUrl && (hasAnonKey || hasServiceRoleKey);

  return {
    configured,
    hasUrl,
    hasAnonKey,
    hasServiceRoleKey,
    hasDatabaseUrl,
    urlOrigin,
    activeDriver: configured || hasDatabaseUrl ? 'supabase-ready' : 'sqlite',
  };
}

/**
 * Performs an optional read-only PostgREST ping when SUPABASE_URL + key are configured.
 * Uses standard Web Fetch without leaking headers or keys in errors.
 */
export async function probeSupabaseHealth(): Promise<SupabaseHealthStatus> {
  const status = getSupabaseConnectorStatus();
  if (!status.configured || !status.urlOrigin) {
    return {
      ...status,
      reachable: false,
      httpStatus: null,
      message: 'Supabase environment variables not set yet; running on embedded SQLite driver.',
    };
  }

  const key = env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_ANON_KEY ?? '';
  try {
    const response = await fetch(`${status.urlOrigin}/rest/v1/`, {
      method: 'GET',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      signal: AbortSignal.timeout(4000),
    });

    return {
      ...status,
      reachable: response.ok,
      httpStatus: response.status,
      message: response.ok
        ? 'Supabase PostgREST endpoint reachable; ready for Postgres cutover.'
        : `Supabase responded with status ${response.status}.`,
    };
  } catch {
    return {
      ...status,
      reachable: false,
      httpStatus: null,
      message: 'Unable to reach configured Supabase URL within 4s timeout.',
    };
  }
}

/**
 * Minimal REST helper for future Supabase PostgREST queries from backend services.
 */
export async function supabaseRestRequest<T>(
  tablePath: string,
  init: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown } = {},
): Promise<T> {
  const urlOrigin = parseSafeOrigin(env.SUPABASE_URL);
  const key = env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_ANON_KEY;

  if (!urlOrigin || !key) {
    throw new Error('Supabase REST connector is not configured (set SUPABASE_URL and key).');
  }

  const cleanPath = tablePath.replace(/^\/+/, '');
  const response = await fetch(`${urlOrigin}/rest/v1/${cleanPath}`, {
    method: init.method ?? 'GET',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Supabase REST request failed with HTTP ${response.status}.`);
  }

  return (await response.json()) as T;
}
