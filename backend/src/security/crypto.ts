import crypto from 'node:crypto';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;
const SCRYPT_SALT_BYTES = 16;
const SCRYPT_MAXMEM = 64 * 1024 * 1024;

/**
 * Hashes a user password with scrypt using a random 16-byte salt (N=16384, keylen=64).
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(SCRYPT_SALT_BYTES);
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM,
  });

  return [
    'scrypt',
    String(SCRYPT_N),
    String(SCRYPT_R),
    String(SCRYPT_P),
    salt.toString('hex'),
    derived.toString('hex'),
  ].join('$');
}

/**
 * Verifies a plaintext password against a stored scrypt hash using crypto.timingSafeEqual.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const parts = storedHash.split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') {
      return false;
    }

    const n = Number.parseInt(parts[1], 10);
    const r = Number.parseInt(parts[2], 10);
    const p = Number.parseInt(parts[3], 10);
    const saltHex = parts[4];
    const hashHex = parts[5];

    if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p) || n < 1024) {
      return false;
    }
    if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex)) {
      return false;
    }

    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    if (salt.length < 8 || expected.length < 32) {
      return false;
    }

    const derived = crypto.scryptSync(password, salt, expected.length, {
      N: n,
      r,
      p,
      maxmem: SCRYPT_MAXMEM,
    });

    if (derived.length !== expected.length) {
      return false;
    }

    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/**
 * Generates a cryptographically strong random URL-safe token via CSPRNG.
 */
export function generateSecureToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString('base64url');
}

/**
 * Hashes a raw token with SHA-256 so raw session tokens are never stored at rest in SQLite.
 */
export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

/**
 * Constant-time string comparison using SHA-256 fixed-width digests and crypto.timingSafeEqual.
 */
export function timingSafeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  const digestA = crypto.createHash('sha256').update(bufA).digest();
  const digestB = crypto.createHash('sha256').update(bufB).digest();
  return crypto.timingSafeEqual(digestA, digestB) && bufA.length === bufB.length;
}

/**
 * Creates a deterministic HMAC-SHA256 signature for integrity checks.
 */
export function createHmacSignature(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('base64url');
}

/**
 * Verifies an HMAC-SHA256 signature in constant time.
 */
export function verifyHmacSignature(payload: string, signature: string, secret: string): boolean {
  const expected = createHmacSignature(payload, secret);
  return timingSafeEqualStrings(expected, signature);
}

export interface SignedSessionClaims {
  sid: string;
  uid: string;
  role: string;
  csrf: string;
  exp: number;
  name?: string;
  email?: string;
  lang?: string;
  zone?: string;
}

const revokedTokenHashes = new Set<string>();

export function revokeSessionHash(tokenHash: string): void {
  revokedTokenHashes.add(tokenHash);
  if (revokedTokenHashes.size > 10_000) {
    const first = revokedTokenHashes.values().next().value;
    if (first) revokedTokenHashes.delete(first);
  }
}

export function isSessionHashRevoked(tokenHash: string): boolean {
  return revokedTokenHashes.has(tokenHash);
}

export function signStatelessSessionToken(claims: SignedSessionClaims, secret: string): string {
  const payloadB64 = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const sig = createHmacSignature(payloadB64, secret);
  return `${claims.sid}.${payloadB64}.${sig}`;
}

export function verifyStatelessSessionToken(
  token: string,
  secret: string,
): SignedSessionClaims | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    const [sid, payloadB64, sig] = parts;
    if (!sid || !payloadB64 || !sig || !verifyHmacSignature(payloadB64, sig, secret)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Partial<
      SignedSessionClaims
    >;
    if (
      typeof decoded.sid !== 'string' ||
      decoded.sid !== sid ||
      typeof decoded.uid !== 'string' ||
      typeof decoded.role !== 'string' ||
      typeof decoded.csrf !== 'string' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= Date.now()
    ) {
      return null;
    }
    return decoded as SignedSessionClaims;
  } catch {
    return null;
  }
}
