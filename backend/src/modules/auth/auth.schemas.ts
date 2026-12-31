import { z } from 'zod';
import {
  safeEmailSchema,
  safeOptionalStringSchema,
  safeStringSchema,
  safeUrlSchema,
} from '../../security/sanitize.ts';

export const supportedLanguageEnum = z.enum(['en', 'ru', 'fr', 'ar', 'zh', 'es']);

export const avatarUrlSchema = z.union([
  z.null(),
  z.literal(''),
  z.string().regex(/^\/avatars\/[a-z0-9_-]+\.(svg|png|webp)$/i, 'Invalid avatar preset.'),
  safeUrlSchema,
]);

export const registerSchema = z.object({
  name: safeStringSchema(2, 80),
  email: safeEmailSchema,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password is too long.'),
  role: z.enum(['customer', 'seller']).default('customer'),
  preferredLanguage: supportedLanguageEnum.default('en'),
  campusZone: safeStringSchema(2, 80).default('RUDN Campus'),
});

export const loginSchema = z.object({
  email: safeEmailSchema,
  password: z
    .string()
    .min(1, 'Password is required.')
    .max(128, 'Password is too long.'),
});

export const updateProfileSchema = z.object({
  name: safeStringSchema(2, 80).optional(),
  bio: safeOptionalStringSchema(400),
  campusZone: safeStringSchema(2, 80).optional(),
  preferredLanguage: supportedLanguageEnum.optional(),
  languagesSpoken: z.array(safeStringSchema(2, 40)).min(1).max(8).optional(),
  avatarUrl: avatarUrlSchema.optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
