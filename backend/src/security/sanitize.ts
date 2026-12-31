import { z } from 'zod';

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const DISALLOWED_URL_CHARS_REGEX = /[\u0000-\u001F\u007F\s]/;
const HTML_TAG_REGEX = /<[^>]*>/g;
const ANGLE_BRACKETS_REGEX = /[<>]/g;

/**
 * Strips dangerous control characters, HTML tags, and angle brackets from plain-text inputs.
 */
export function sanitizeText(input: string): string {
  return input
    .replace(/\r\n?/g, '\n')
    .replace(CONTROL_CHARS_REGEX, '')
    .replace(HTML_TAG_REGEX, '')
    .replace(ANGLE_BRACKETS_REGEX, '')
    .trim();
}

/**
 * Validates and sanitizes a plain-text string with length constraints enforced after sanitization.
 */
export function safeStringSchema(minLength: number, maxLength: number) {
  return z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(minLength, `Must be at least ${minLength} characters.`)
        .max(maxLength, `Must be at most ${maxLength} characters.`),
    );
}

/**
 * Optional sanitized plain-text string field.
 */
export function safeOptionalStringSchema(maxLength: number) {
  return z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().max(maxLength, `Must be at most ${maxLength} characters.`))
    .optional();
}

/**
 * Normalized lowercase email schema.
 */
export const safeEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Invalid email address.')
  .max(254, 'Email address is too long.');

/**
 * Strict safe external URL allowlist: ONLY http: and https: protocols are allowed.
 * Explicitly blocks javascript:, data:, vbscript:, file:, and protocol-relative // URLs.
 */
export const safeUrlSchema = z
  .string()
  .trim()
  .min(1, 'URL is required.')
  .max(500, 'URL is too long.')
  .refine((value) => !DISALLOWED_URL_CHARS_REGEX.test(value), {
    message: 'URL contains invalid control or whitespace characters.',
  })
  .refine((value) => !value.startsWith('//'), {
    message: 'Protocol-relative URLs are not allowed.',
  })
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return (
          (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
          parsed.hostname.length > 0 &&
          !parsed.username &&
          !parsed.password
        );
      } catch {
        return false;
      }
    },
    {
      message: 'URL must use a valid http:// or https:// address.',
    },
  );

/**
 * Safe URL-friendly slug validator (lowercase alphanumeric + hyphens).
 */
export const safeSlugSchema = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug format.');

/**
 * Safe identifier validator for IDs or slugs.
 */
export const safeIdSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid identifier format.');

/**
 * Strict hex color code (#RRGGBB).
 */
export const safeHexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color.');

/**
 * Escapes SQL LIKE wildcards for safe parameterized pattern matching.
 */
export function escapeSqlLike(term: string): string {
  return term.replace(/[\\%_]/g, '\\$&');
}

const SAFE_LOCAL_ASSET_PHOTO_REGEX = /^\/(?:showcase|avatars)\/[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp|svg)$/;
const SAFE_RASTER_DATA_URI_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/;
const MAX_LISTING_PHOTO_BYTES = 420 * 1024;

function hasValidRasterMagicBytes(mimeSubtype: string, buf: Buffer): boolean {
  if (buf.length < 12) return false;
  if (mimeSubtype === 'jpeg' || mimeSubtype === 'jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeSubtype === 'png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mimeSubtype === 'webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

/**
 * Strict photo source validator for product/provider images (up to 4 per listing).
 * Allows HTTPS image URLs, bundled /showcase/* assets, or magic-byte-verified JPEG/PNG/WebP uploads.
 * Explicitly blocks SVG uploads, javascript:, html data URIs, and oversized payloads.
 */
export const safeListingPhotoSchema = z
  .string()
  .trim()
  .min(4, 'Image source cannot be empty.')
  .max(600_000, 'Compressed image payload exceeds allowed size.')
  .refine(
    (value) => {
      if (value.startsWith('//') || /^javascript:/i.test(value) || /^vbscript:/i.test(value)) {
        return false;
      }

      if (SAFE_LOCAL_ASSET_PHOTO_REGEX.test(value)) {
        return true;
      }

      if (value.startsWith('data:')) {
        const match = SAFE_RASTER_DATA_URI_REGEX.exec(value);
        if (!match) {
          return false;
        }
        try {
          const decoded = Buffer.from(match[2], 'base64');
          if (decoded.length < 16 || decoded.length > MAX_LISTING_PHOTO_BYTES) {
            return false;
          }
          return hasValidRasterMagicBytes(match[1], decoded);
        } catch {
          return false;
        }
      }

      if (value.length > 500 || DISALLOWED_URL_CHARS_REGEX.test(value)) {
        return false;
      }

      try {
        const parsed = new URL(value);
        return (
          parsed.protocol === 'https:' &&
          parsed.hostname.length > 0 &&
          !parsed.username &&
          !parsed.password
        );
      } catch {
        return false;
      }
    },
    {
      message:
        'Photos must be compressed JPEG/PNG/WebP uploads (max 420 KB) or valid https:// image URLs.',
    },
  );

export const safeListingPhotosSchema = z
  .array(safeListingPhotoSchema)
  .max(4, 'Maximum 4 product/style photos allowed per listing.');
