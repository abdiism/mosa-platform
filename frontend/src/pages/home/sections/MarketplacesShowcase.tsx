import React from 'react';
import {
  ArrowRight,
  CalendarHeart,
  Compass,
  Scissors,
  ShoppingBag,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { MARKETPLACES_META, type MarketplaceSlug } from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { getMarketplaceThemeVars, MARKETPLACE_THEMES, useTheme } from '@themes/index.ts';

interface MarketplacesShowcaseProps {
  counts: Partial<Record<MarketplaceSlug, number>>;
  navigate: (path: string) => void;
}

const MARKETPLACE_ICONS: Record<MarketplaceSlug, React.ComponentType<{ size?: number }>> = {
  beauty: Scissors,
  food: UtensilsCrossed,
  shop: ShoppingBag,
  services: Wrench,
  events: CalendarHeart,
  living: Compass,
};

export const MarketplacesShowcase: React.FC<MarketplacesShowcaseProps> = ({
  counts,
  navigate,
}) => {
  const { lang, t } = useI18n();
  const { mode } = useTheme();

  return (
    <section
      id="marketplaces-showcase"
      className="mosa-home-marketplaces"
      aria-labelledby="home-marketplaces-heading"
    >
      <div className="mosa-home-section-head">
        <div>
          <span className="mosa-home-eyebrow">
            {t('6 Core Pillars', '6 ключевых направлений')}
          </span>
          <h2 id="home-marketplaces-heading" className="mosa-home-h2">
            {t('Explore 6 specialized marketplaces', 'Откройте 6 специализированных маркетплейсов')}
          </h2>
          <p className="mosa-home-lead">
            {t(
              'Each marketplace keeps its own curated categories, quick filters, and community providers.',
              'У каждого направления — свои подкатегории, фильтры и проверенные мастера.',
            )}
          </p>
        </div>
      </div>

      <div className="mosa-home-mkt-grid">
        {MARKETPLACES_META.map((mkt) => {
          const Icon = MARKETPLACE_ICONS[mkt.slug];
          const themeVars = getMarketplaceThemeVars(mkt.slug, mode);
          const palette = MARKETPLACE_THEMES[mkt.slug];
          const liveCount = counts[mkt.slug] ?? 0;
          const previewChips = mkt.columns.flatMap((col) => col.items.slice(0, 1));

          return (
            <article
              key={mkt.slug}
              className="mosa-home-mkt-card"
              style={themeVars}
              onClick={() => navigate(mkt.route)}
            >
              <div>
                <div className="mosa-home-mkt-top">
                  <div className="mosa-home-mkt-badges">
                    <span className="mosa-home-mkt-index">{mkt.indexCode}</span>
                    {mkt.isNew && <span className="mosa-home-mkt-new">NEW</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="mosa-home-mkt-count">
                      {liveCount} {t('live', 'активн.')}
                    </span>
                    <span style={{ color: palette.accentHex }}>
                      <Icon size={20} />
                    </span>
                  </div>
                </div>

                <h3 className="mosa-home-mkt-title">
                  {lang === 'ru' ? mkt.nameRu : mkt.name}
                </h3>
                <p className="mosa-home-mkt-tagline">
                  {lang === 'ru' ? mkt.taglineRu : mkt.tagline}
                </p>
              </div>

              <div className="mosa-home-mkt-chips">
                {previewChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="mosa-home-mkt-chip"
                    onClick={(event) => {
                      event.stopPropagation();
                      navigate(`${mkt.route}?sub=${encodeURIComponent(chip)}`);
                    }}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div className="mosa-home-mkt-foot">
                <span>
                  {mkt.potentialSubcategoryCount}+ {t('subcategories', 'подкатегорий')}
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    color: palette.accentHex,
                  }}
                >
                  {t('Browse', 'Открыть')} <ArrowRight size={15} />
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
