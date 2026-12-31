import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type NodeEnvironment = 'development' | 'production' | 'test';

export interface AppConfig {
  PORT: number;
  NODE_ENV: NodeEnvironment;
  DB_PATH: string;
  SESSION_SECRET: string;
  ALLOWED_ORIGINS: string[];
  COOKIE_SECURE: boolean;
  SESSION_TTL_MS: number;
  SESSION_COOKIE_NAME: string;
  CSRF_COOKIE_NAME: string;
  SUPABASE_URL: string | null;
  SUPABASE_ANON_KEY: string | null;
  SUPABASE_SERVICE_ROLE_KEY: string | null;
  DATABASE_URL: string | null;
}

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
];

const __resolvedDir =
  typeof __dirname !== 'undefined'
    ? __dirname
    : import.meta.url
      ? path.dirname(fileURLToPath(import.meta.url))
      : process.cwd();
const BACKEND_ROOT = path.resolve(__resolvedDir, '../..');

function parseNodeEnv(raw: string | undefined): NodeEnvironment {
  if (raw === 'production' || raw === 'test' || raw === 'development') {
    return raw;
  }
  return 'development';
}

function parsePort(raw: string | undefined): number {
  if (!raw) return 4000;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    return 4000;
  }
  return parsed;
}

function toValidOrigin(candidate: string | undefined): string | null {
  if (!candidate || !candidate.trim()) {
    return null;
  }
  try {
    const parsed = new URL(candidate.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
    return null;
  } catch {
    return null;
  }
}

function parseAllowedOrigins(raw: string | undefined): string[] {
  const configured =
    raw && raw.trim()
      ? raw
          .split(',')
          .map((entry) => toValidOrigin(entry))
          .filter((origin): origin is string => origin !== null)
      : [...DEFAULT_ALLOWED_ORIGINS];

  const platformOrigins = [
    process.env.URL,
    process.env.DEPLOY_PRIME_URL,
    process.env.DEPLOY_URL,
  ]
    .map((entry) => toValidOrigin(entry))
    .filter((origin): origin is string => origin !== null);

  const merged = Array.from(new Set([...configured, ...platformOrigins]));
  return merged.length > 0 ? merged : [...DEFAULT_ALLOWED_ORIGINS];
}

function resolveDbPath(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) {
    const isNetlifyLambda =
      (process.env.NETLIFY === 'true' && process.env.NETLIFY_DEV !== 'true') ||
      Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
    if (isNetlifyLambda) {
      return '/tmp/mosa.sqlite';
    }
    return path.resolve(BACKEND_ROOT, './data/mosa.sqlite');
  }
  if (value === ':memory:') {
    return ':memory:';
  }
  return path.isAbsolute(value) ? value : path.resolve(BACKEND_ROOT, value);
}

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

export function loadEnv(): AppConfig {
  const nodeEnv = parseNodeEnv(process.env.NODE_ENV);
  const envSecret = process.env.SESSION_SECRET?.trim();
  const sessionSecret =
    envSecret && envSecret.length >= 32 ? envSecret : EPHEMERAL_SESSION_SECRET;

  const cookieSecure =
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : nodeEnv === 'production' && process.env.NETLIFY_DEV !== 'true';

  return {
    PORT: parsePort(process.env.PORT),
    NODE_ENV: nodeEnv,
    DB_PATH: resolveDbPath(process.env.DB_PATH),
    SESSION_SECRET: sessionSecret,
    ALLOWED_ORIGINS: parseAllowedOrigins(process.env.ALLOWED_ORIGINS),
    COOKIE_SECURE: cookieSecure,
    SESSION_TTL_MS: 7 * 24 * 60 * 60 * 1000,
    SESSION_COOKIE_NAME: 'mosa_sid',
    CSRF_COOKIE_NAME: 'mosa_csrf',
    SUPABASE_URL: process.env.SUPABASE_URL?.trim() || null,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY?.trim() || null,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null,
    DATABASE_URL: process.env.DATABASE_URL?.trim() || null,
  };
}

export const env: AppConfig = loadEnv();

export function refreshEnv(): AppConfig {
  Object.assign(env, loadEnv());
  return env;
}
