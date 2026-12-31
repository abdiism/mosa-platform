import type { MarketplaceSlug } from '@mosa/shared';

export type ThemeMode = 'light' | 'dark';

export type ThemeSlug = MarketplaceSlug | 'home';

export interface MarketplaceThemePalette {
  slug: ThemeSlug;
  accentHex: string;
  softTintLight: string;
  softTintDark: string;
  stripeHexLight: string;
  stripeHexDark: string;
  badgeBgLight: string;
  badgeBgDark: string;
  badgeTextLight: string;
  badgeTextDark: string;
  heroGradientLight: string;
  heroGradientDark: string;
}
