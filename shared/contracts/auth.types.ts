export type UserRole = 'customer' | 'seller' | 'admin';

export type SupportedLanguage = 'en' | 'ru' | 'fr' | 'ar' | 'zh' | 'es';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  preferredLanguage: SupportedLanguage;
  campusZone: string;
  bio: string;
  avatarUrl: string | null;
  languagesSpoken: string[];
  verifiedSeller: boolean;
  credibilityScore: number;
  createdAt: string;
}

export interface AuthSessionState {
  authenticated: boolean;
  user: PublicUser | null;
  csrfToken: string;
}
