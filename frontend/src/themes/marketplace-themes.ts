import type { CSSProperties } from 'react';
import type { MarketplaceSlug } from '@mosa/shared';
import type { MarketplaceThemePalette, ThemeMode, ThemeSlug } from './theme.types.ts';
import { homeTheme } from './palettes/home.theme.ts';
import { beautyTheme } from './palettes/beauty.theme.ts';
import { foodTheme } from './palettes/food.theme.ts';
import { shopTheme } from './palettes/shop.theme.ts';
import { servicesTheme } from './palettes/services.theme.ts';
import { eventsTheme } from './palettes/events.theme.ts';
import { livingTheme } from './palettes/living.theme.ts';

export const MARKETPLACE_THEMES: Record<MarketplaceSlug | 'home', MarketplaceThemePalette> = {
  home: homeTheme,
  beauty: beautyTheme,
  food: foodTheme,
  shop: shopTheme,
  services: servicesTheme,
  events: eventsTheme,
  living: livingTheme,
};

export function getMarketplaceTheme(slug?: ThemeSlug | null): MarketplaceThemePalette {
  if (!slug || !(slug in MARKETPLACE_THEMES)) {
    return MARKETPLACE_THEMES.home;
  }
  return MARKETPLACE_THEMES[slug];
}

export function getMarketplaceThemeVars(
  slug: ThemeSlug | null | undefined,
  mode: ThemeMode,
): CSSProperties {
  const palette = getMarketplaceTheme(slug);
  const isDark = mode === 'dark';

  return {
    '--mp-accent': palette.accentHex,
    '--mp-soft-tint': isDark ? palette.softTintDark : palette.softTintLight,
    '--mp-stripe': isDark ? palette.stripeHexDark : palette.stripeHexLight,
    '--mp-badge-bg': isDark ? palette.badgeBgDark : palette.badgeBgLight,
    '--mp-badge-text': isDark ? palette.badgeTextDark : palette.badgeTextLight,
    '--mp-hero-gradient': isDark ? palette.heroGradientDark : palette.heroGradientLight,
  } as CSSProperties;
}
