import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarHeart,
  Compass,
  Plus,
  RotateCcw,
  Scissors,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import {
  MARKETPLACE_BY_SLUG,
  type ListingItem,
  type ListingQueryFilters,
  type MarketplaceSlug,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { getMarketplaceThemeVars, MARKETPLACE_THEMES, useTheme } from '@themes/index.ts';
import { Badge, Button, EmptyState } from '@ui/index.ts';
import { api } from '@services/api-client.ts';
import { FilterBar } from '@modules/listings/FilterBar.tsx';
import { ListingCard } from '@modules/listings/ListingCard.tsx';
import { ListingDetailModal } from '@modules/listings/ListingDetailModal.tsx';
import './marketplace-scaffold.css';

export interface MarketplaceQuickChip {
  id: string;
  label: string;
  labelRu: string;
  filter: Partial<ListingQueryFilters>;
}

export interface MarketplacePageConfig {
  slug: MarketplaceSlug;
  quickChips: MarketplaceQuickChip[];
  curatedNoteEn: string;
  curatedNoteRu: string;
}

export interface MarketplaceScaffoldProps {
  config: MarketplacePageConfig;
  initialSubcategory?: string;
  initialCategoryGroup?: string;
  navigate: (path: string) => void;
  onOpenListing?: (listing: ListingItem) => void;
}

const WATERMARK_ICONS: Record<
  MarketplaceSlug,
  React.ComponentType<{ size?: number; strokeWidth?: number }>
> = {
  beauty: Scissors,
  food: UtensilsCrossed,
  shop: ShoppingBag,
  services: Wrench,
  events: CalendarHeart,
  living: Compass,
};

function matchesLanguage(listingLanguages: string[], filterLang: string): boolean {
  const f = filterLang.trim().toLowerCase();
  return listingLanguages.some((raw) => {
    const l = raw.trim().toLowerCase();
    if (l === f) return true;
    if (f === 'en' && l.startsWith('eng')) return true;
    if (f === 'ru' && l.startsWith('rus')) return true;
    if (f === 'fr' && l.startsWith('fre')) return true;
    if (f === 'ar' && l.startsWith('ara')) return true;
    if (f === 'hi' && l.startsWith('hin')) return true;
    if (f === 'zh' && (l.startsWith('chi') || l.startsWith('man'))) return true;
    if (f === 'pt' && l.startsWith('por')) return true;
    if (f === 'es' && l.startsWith('spa')) return true;
    return l.startsWith(f);
  });
}

export const MarketplaceScaffold: React.FC<MarketplaceScaffoldProps> = ({
  config,
  initialSubcategory,
  initialCategoryGroup,
  navigate,
  onOpenListing,
}) => {
  const { lang, t } = useI18n();
  const { mode } = useTheme();
  const meta = MARKETPLACE_BY_SLUG[config.slug];
  const palette = MARKETPLACE_THEMES[config.slug];
  const themeVars = getMarketplaceThemeVars(config.slug, mode);
  const WatermarkIcon = WATERMARK_ICONS[config.slug];

  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeChipId, setActiveChipId] = useState<string | null>(null);
  const [localModalListing, setLocalModalListing] = useState<ListingItem | null>(null);

  const [filters, setFilters] = useState<ListingQueryFilters>({
    marketplace: config.slug,
    subcategory: initialSubcategory || undefined,
    categoryGroup: initialCategoryGroup || undefined,
  });

  useEffect(() => {
    setFilters({
      marketplace: config.slug,
      subcategory: initialSubcategory || undefined,
      categoryGroup: initialCategoryGroup || undefined,
    });
    setActiveChipId(null);
  }, [config.slug, initialSubcategory, initialCategoryGroup]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.listings
      .list({ marketplace: config.slug, limit: 250 })
      .then((items) => {
        if (active) setListings(items);
      })
      .catch(() => {
        if (active) setListings([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [config.slug]);

  const handleOpen = (listing: ListingItem) => {
    if (onOpenListing) {
      onOpenListing(listing);
    } else {
      setLocalModalListing(listing);
    }
  };

  const applyQuickChip = (chip: MarketplaceQuickChip) => {
    if (activeChipId === chip.id) {
      setActiveChipId(null);
      setFilters({ marketplace: config.slug });
      return;
    }
    setActiveChipId(chip.id);
    setFilters({
      marketplace: config.slug,
      ...chip.filter,
    });
    window.setTimeout(() => {
      document.getElementById('mkt-catalog-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const toggleSubcategory = (sub: string) => {
    setActiveChipId(null);
    const nextSub = filters.subcategory === sub ? undefined : sub;
    setFilters((prev) => ({
      ...prev,
      categoryGroup: undefined,
      subcategory: nextSub,
    }));
    if (nextSub) {
      window.setTimeout(() => {
        document.getElementById('mkt-catalog-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const toggleCategoryGroup = (groupKey: string) => {
    setActiveChipId(null);
    setFilters((prev) => ({
      ...prev,
      subcategory: undefined,
      categoryGroup: prev.categoryGroup === groupKey ? undefined : groupKey,
    }));
  };

  const handleFilterBarChange = (next: ListingQueryFilters) => {
    setActiveChipId(null);
    setFilters({
      ...next,
      marketplace: config.slug,
    });
  };

  const filteredListings = useMemo(() => {
    const q = (filters.q ?? '').trim().toLowerCase();
    return listings.filter((item) => {
      if (
        filters.subcategory &&
        item.subcategory.toLowerCase() !== filters.subcategory.toLowerCase()
      ) {
        return false;
      }
      if (
        filters.categoryGroup &&
        item.categoryGroup.toLowerCase() !== filters.categoryGroup.toLowerCase()
      ) {
        return false;
      }
      if (filters.locationHub && item.locationHub !== filters.locationHub) {
        return false;
      }
      if (filters.community && !item.communities.includes(filters.community)) {
        return false;
      }
      if (filters.language && !matchesLanguage(item.languages, filters.language)) {
        return false;
      }
      if (filters.actionMode && item.actionMode !== filters.actionMode) {
        return false;
      }
      if (filters.featured && !item.featured) {
        return false;
      }
      if (q) {
        const hay = [
          item.title,
          item.titleRu,
          item.summary,
          item.summaryRu,
          item.subcategory,
          item.sellerName,
          item.locationZone,
          ...item.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, filters]);

  const featuredListings = useMemo(
    () => listings.filter((item) => item.featured).slice(0, 3),
    [listings],
  );

  const hasSubFilter = Boolean(filters.subcategory || filters.categoryGroup || activeChipId);

  return (
    <div className="mosa-mkt-page" style={themeVars}>
      <section className="mosa-mkt-hero">
        <div className="mosa-mkt-hero-watermark" aria-hidden="true">
          <WatermarkIcon size={210} strokeWidth={1.3} />
        </div>

        <div className="mosa-mkt-hero-content">
          <div className="mosa-mkt-hero-top">
            <span className="mosa-mkt-number-pill">
              {meta.indexCode} {t('Marketplace', 'Маркетплейс')}
            </span>
            {meta.isNew && <Badge variant="new">NEW</Badge>}
            <span className="mosa-mkt-count-dark tabular-nums">
              {listings.length} {t('listings', 'предложений')}
            </span>
            <span className="mosa-mkt-live-badge">
              <span className="mosa-live-dot" aria-hidden="true" />
              {t('Live around RUDN & Moscow', 'Активно в РУДН и Москве')}
            </span>
          </div>

          <h1 className="mosa-mkt-title">
            {lang === 'ru' ? meta.nameRu : meta.name}
          </h1>
          <p className="mosa-mkt-subtitle">
            {lang === 'ru' ? meta.taglineRu : meta.tagline}
          </p>

          <div className="mosa-mkt-action-row">
            <span className="mosa-mkt-action-pill">
              <Sparkles size={14} color={palette.accentHex} />
              {lang === 'ru' ? meta.mainActionRu : meta.mainAction}
            </span>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} />}
              onClick={() => navigate('/seller')}
            >
              {t('Post in this marketplace', 'Добавить сюда услугу')}
            </Button>
          </div>

          <div className="mosa-mkt-quick-chips" aria-label={t('Quick filters', 'Быстрые фильтры')}>
            {config.quickChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                className={`mosa-mkt-quick-chip${activeChipId === chip.id ? ' is-active' : ''}`}
                onClick={() => applyQuickChip(chip)}
              >
                {lang === 'ru' ? chip.labelRu : chip.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mosa-mkt-note-banner">
        <span>{lang === 'ru' ? config.curatedNoteRu : config.curatedNoteEn}</span>
        {hasSubFilter && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RotateCcw size={13} />}
            onClick={() => {
              setActiveChipId(null);
              setFilters({ marketplace: config.slug });
            }}
          >
            {t('Clear category selection', 'Сбросить категорию')}
          </Button>
        )}
      </div>

      {/* 3-Column Subcategory Explorer */}
      <section className="mosa-mkt-explorer" aria-labelledby="mkt-explorer-heading">
        <div className="mosa-mkt-explorer-head">
          <h2 id="mkt-explorer-heading" className="mosa-mkt-explorer-title">
            {t(
              `Explore ${meta.potentialSubcategoryCount}+ Subcategories in 3 Columns`,
              `Подкатегории (${meta.potentialSubcategoryCount}+) в 3 колонках`,
            )}
          </h2>
          {(filters.subcategory || filters.categoryGroup) && (
            <Badge variant="dark" size="md">
              {filters.subcategory || filters.categoryGroup}
            </Badge>
          )}
        </div>

        <div className="mosa-mkt-columns">
          {meta.columns.map((col) => {
            const isGroupSelected = filters.categoryGroup === col.groupKey;
            return (
              <div key={col.groupKey} className="mosa-mkt-col">
                <div className="mosa-mkt-col-head">
                  <button
                    type="button"
                    className="mosa-mkt-col-label"
                    onClick={() => toggleCategoryGroup(col.groupKey)}
                    style={{
                      color: isGroupSelected ? palette.accentHex : undefined,
                    }}
                  >
                    {lang === 'ru' ? col.labelRu : col.label}
                  </button>
                  <Badge variant={isGroupSelected ? 'dark' : 'outline'} size="sm">
                    {col.items.length}
                  </Badge>
                </div>

                <div className="mosa-mkt-col-list">
                  {col.items.map((sub) => {
                    const isSubActive =
                      filters.subcategory?.toLowerCase() === sub.toLowerCase();
                    return (
                      <button
                        key={sub}
                        type="button"
                        className={`mosa-mkt-sub-pill${isSubActive ? ' is-active' : ''}`}
                        onClick={() => toggleSubcategory(sub)}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Row */}
      {featuredListings.length > 0 && !hasSubFilter && !filters.q && (
        <section className="mosa-mkt-section" aria-labelledby="mkt-featured-heading">
          <div className="mosa-mkt-section-head">
            <h2 id="mkt-featured-heading" className="mosa-mkt-section-title">
              ⭐ {t('Featured Providers', 'Рекомендуемые предложения')}
            </h2>
            <Badge variant="yellow" size="md">
              {featuredListings.length} {t('highlighted', 'в топе')}
            </Badge>
          </div>
          <div className="mosa-mkt-grid">
            {featuredListings.map((listing) => (
              <ListingCard
                key={`feat-${listing.id}`}
                listing={listing}
                onOpen={handleOpen}
              />
            ))}
          </div>
        </section>
      )}

      {/* Full Filterable Catalog */}
      <section className="mosa-mkt-section" aria-labelledby="mkt-catalog-heading">
        <div className="mosa-mkt-section-head">
          <h2 id="mkt-catalog-heading" className="mosa-mkt-section-title">
            {t('Full Marketplace Catalog', 'Весь каталог направления')}
          </h2>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            {filteredListings.length} {t('results', 'найдено')}
          </span>
        </div>

        <FilterBar
          filters={filters}
          onChange={handleFilterBarChange}
          hideMarketplace
          totalCount={filteredListings.length}
        />

        {loading ? (
          <div className="mosa-mkt-grid">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                style={{
                  height: 220,
                  borderRadius: 20,
                  background: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-hairline)',
                }}
              />
            ))}
          </div>
        ) : filteredListings.length > 0 ? (
          <div className="mosa-mkt-grid">
            {filteredListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onOpen={handleOpen}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={t('No listings match these filters', 'По этим фильтрам ничего не найдено')}
            description={t(
              'Try resetting your subcategory or location filters, or be the first to post here.',
              'Попробуйте сбросить фильтры или разместите своё предложение первым.',
            )}
            action={
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setActiveChipId(null);
                    setFilters({ marketplace: config.slug });
                  }}
                >
                  {t('Reset all filters', 'Сбросить фильтры')}
                </Button>
                <Button variant="primary" onClick={() => navigate('/seller')}>
                  {t('Add your listing', 'Добавить услугу')}
                </Button>
              </div>
            }
          />
        )}
      </section>

      {!onOpenListing && (
        <ListingDetailModal
          listing={localModalListing}
          open={Boolean(localModalListing)}
          onClose={() => setLocalModalListing(null)}
        />
      )}
    </div>
  );
};
