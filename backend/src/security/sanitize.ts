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
