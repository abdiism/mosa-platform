import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { SupportedLanguage } from '@mosa/shared';
import { en, type I18nDictionary } from './en.ts';
import { ru } from './ru.ts';
import { fr } from './fr.ts';
import { ar } from './ar.ts';
import { zh } from './zh.ts';
import { es } from './es.ts';

export type Language = SupportedLanguage;

export interface LanguageOptionMeta {
  code: Language;
  short: string;
  nativeLabel: string;
  flag: string;
  rtl?: boolean;
}

export const LANGUAGE_OPTIONS: LanguageOptionMeta[] = [
  { code: 'en', short: 'EN', nativeLabel: 'English', flag: '🇬🇧' },
  { code: 'ru', short: 'RU', nativeLabel: 'Русский', flag: '🇷🇺' },
  { code: 'fr', short: 'FR', nativeLabel: 'Français', flag: '🇫🇷' },
  { code: 'ar', short: 'AR', nativeLabel: 'العربية', flag: '🇸🇦', rtl: true },
  { code: 'zh', short: '中文', nativeLabel: '中文', flag: '🇨🇳' },
  { code: 'es', short: 'ES', nativeLabel: 'Español', flag: '🇪🇸' },
];

const STORAGE_KEY = 'mosa_lang';

const DICTIONARIES: Record<Language, I18nDictionary> = {
  en,
  ru,
  fr,
  ar,
  zh,
  es,
};

export interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  dict: I18nDictionary;
  t: (enText: string, ruText?: string | null) => string;
  isRtl: boolean;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const VALID_LANGS = new Set<string>(LANGUAGE_OPTIONS.map((l) => l.code));

function resolveInitialLanguage(): Language {
  if (typeof window === 'undefined') {
    return 'en';
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && VALID_LANGS.has(saved)) {
      return saved as Language;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(resolveInitialLanguage);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage access errors
    }
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const idx = LANGUAGE_OPTIONS.findIndex((item) => item.code === prev);
      const next = LANGUAGE_OPTIONS[(idx + 1) % LANGUAGE_OPTIONS.length];
      return next.code;
    });
  }, []);

  const dict = DICTIONARIES[lang];

  const t = useCallback(
    (enText: string, ruText?: string | null): string => {
      if (lang === 'ru' && ruText && ruText.trim().length > 0) {
        return ruText;
      }
      if (lang !== 'en' && lang !== 'ru') {
        const translated = dict.phrases?.[enText];
        if (translated && translated.trim().length > 0) {
          return translated;
        }
      }
      return enText;
    },
    [lang, dict],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      dict,
      t,
      isRtl: lang === 'ar',
    }),
    [lang, setLang, toggleLang, dict, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside an I18nProvider');
  }
  return ctx;
}
