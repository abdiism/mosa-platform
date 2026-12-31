import './tokens.css';

export type { ThemeMode, ThemeSlug, MarketplaceThemePalette } from './theme.types.ts';
export {
  MARKETPLACE_THEMES,
  getMarketplaceTheme,
  getMarketplaceThemeVars,
} from './marketplace-themes.ts';
export { ThemeProvider, useTheme, type ThemeContextValue } from './light-dark.tsx';
export { homeTheme } from './palettes/home.theme.ts';
export { beautyTheme } from './palettes/beauty.theme.ts';
export { foodTheme } from './palettes/food.theme.ts';
export { shopTheme } from './palettes/shop.theme.ts';
export { servicesTheme } from './palettes/services.theme.ts';
export { eventsTheme } from './palettes/events.theme.ts';
export { livingTheme } from './palettes/living.theme.ts';
