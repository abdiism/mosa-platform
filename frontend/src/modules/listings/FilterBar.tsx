import { RotateCcw, Search, Sparkles } from 'lucide-react';
import {
  COMMUNITY_STOREFRONTS,
  LOCATION_HUBS,
  MARKETPLACES_META,
  type ActionMode,
  type CommunitySlug,
  type ListingQueryFilters,
  type LocationHubSlug,
  type MarketplaceSlug,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Button, Input, Select } from '@ui/index.ts';
import './listings.css';

export interface FilterBarProps {
  filters: ListingQueryFilters;
  onChange: (next: ListingQueryFilters) => void;
  hideMarketplace?: boolean;
  showFeaturedToggle?: boolean;
  totalCount?: number;
}

const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English (EN)' },
  { value: 'ru', label: 'Русский (RU)' },
  { value: 'fr', label: 'Français (FR)' },
  { value: 'ar', label: 'العربية (AR)' },
  { value: 'hi', label: 'हिन्दी (HI)' },
  { value: 'zh', label: '中文 (ZH)' },
  { value: 'pt', label: 'Português (PT)' },
  { value: 'es', label: 'Español (ES)' },
];

const ACTION_MODES: ActionMode[] = [
  'book',
  'order',
  'buy',
  'rent',
  'custom',
  'hire',
  'attend',
  'connect',
];

export function FilterBar({
  filters,
  onChange,
  hideMarketplace = false,
  showFeaturedToggle = true,
  totalCount,
}: FilterBarProps) {
  const { dict, t } = useI18n();

  const hasActiveFilters = Boolean(
    filters.q ||
      (!hideMarketplace && filters.marketplace) ||
      filters.locationHub ||
      filters.community ||
      filters.language ||
      filters.actionMode ||
      filters.featured,
  );

  const updateFilter = <K extends keyof ListingQueryFilters>(
    key: K,
    value: ListingQueryFilters[K] | '',
  ) => {
    const next = { ...filters };
    if (value === '' || value === undefined || value === false) {
      delete next[key];
    } else {
      next[key] = value as ListingQueryFilters[K];
    }
    onChange(next);
  };

  const resetFilters = () => {
    const base: ListingQueryFilters = {};
    if (hideMarketplace && filters.marketplace) {
      base.marketplace = filters.marketplace;
    }
    onChange(base);
  };

  return (
    <section className="mosa-filterbar" aria-label={dict.actions.filter}>
      <div className="mosa-filterbar__grid">
        <Input
          leftIcon={<Search size={14} />}
          placeholder={dict.filters.searchPlaceholder}
          value={filters.q ?? ''}
          onChange={(e) => updateFilter('q', e.target.value)}
          aria-label={dict.actions.search}
        />

        {!hideMarketplace && (
          <Select
            aria-label={dict.filters.allMarketplaces}
            value={filters.marketplace ?? ''}
            onChange={(e) => updateFilter('marketplace', e.target.value as MarketplaceSlug | '')}
            options={[
              { value: '', label: dict.filters.allMarketplaces },
              ...MARKETPLACES_META.map((mp) => ({
                value: mp.slug,
                label: t(mp.shortName, mp.shortNameRu),
              })),
            ]}
          />
        )}

        <Select
          aria-label={dict.filters.allLocations}
          value={filters.locationHub ?? ''}
          onChange={(e) => updateFilter('locationHub', e.target.value as LocationHubSlug | '')}
          options={[
            { value: '', label: dict.filters.allLocations },
            ...LOCATION_HUBS.map((hub) => ({
              value: hub.slug,
              label: t(hub.name, hub.nameRu),
            })),
          ]}
        />

        <Select
          aria-label={dict.filters.allCommunities}
          value={filters.community ?? ''}
          onChange={(e) => updateFilter('community', e.target.value as CommunitySlug | '')}
          options={[
            { value: '', label: dict.filters.allCommunities },
            ...COMMUNITY_STOREFRONTS.map((c) => ({
              value: c.slug,
              label: `${c.flag} ${t(c.name, c.nameRu)}`,
            })),
          ]}
        />

        <Select
          aria-label={dict.filters.allLanguages}
          value={filters.language ?? ''}
          onChange={(e) => updateFilter('language', e.target.value)}
          options={[
            { value: '', label: dict.filters.allLanguages },
            ...LANGUAGE_OPTIONS,
          ]}
        />

        <Select
          aria-label={dict.filters.allActions}
          value={filters.actionMode ?? ''}
          onChange={(e) => updateFilter('actionMode', e.target.value as ActionMode | '')}
          options={[
            { value: '', label: dict.filters.allActions },
            ...ACTION_MODES.map((mode) => ({
              value: mode,
              label: dict.actions[mode],
            })),
          ]}
        />
      </div>

      <div className="mosa-filterbar__bottom">
        <div className="mosa-filterbar__toggles">
          {showFeaturedToggle && (
            <Button
              variant={filters.featured ? 'accent' : 'secondary'}
              size="sm"
              leftIcon={<Sparkles size={13} />}
              onClick={() => updateFilter('featured', !filters.featured)}
            >
              {dict.filters.featuredOnly}
            </Button>
          )}

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw size={13} />}
              onClick={resetFilters}
            >
              {dict.filters.clearFilters}
            </Button>
          )}
        </div>

        {typeof totalCount === 'number' && (
          <span className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-muted)' }}>
            {totalCount}{' '}
            {totalCount === 1 ? dict.filters.resultsSingular : dict.filters.resultsPlural}
          </span>
        )}
      </div>
    </section>
  );
}
