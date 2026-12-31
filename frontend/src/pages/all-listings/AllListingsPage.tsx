import React, { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, Plus } from 'lucide-react';
import type { ListingItem, ListingQueryFilters } from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button, EmptyState } from '@ui/index.ts';
import { api } from '@services/api-client.ts';
import { FilterBar } from '@modules/listings/FilterBar.tsx';
import { ListingCard } from '@modules/listings/ListingCard.tsx';
import './all-listings.css';

interface AllListingsPageProps {
  navigate: (path: string) => void;
  onOpenListing: (listing: ListingItem) => void;
}

export const AllListingsPage: React.FC<AllListingsPageProps> = ({
  navigate,
  onOpenListing,
}) => {
  const { t } = useI18n();
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ListingQueryFilters>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.listings
      .list({ limit: 300 })
      .then((res) => {
        if (active) setListings(res);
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
  }, []);

  const filtered = useMemo(() => {
    const q = (filters.q ?? '').trim().toLowerCase();
    return listings.filter((item) => {
      if (filters.marketplace && item.marketplace !== filters.marketplace) return false;
      if (filters.locationHub && item.locationHub !== filters.locationHub) return false;
      if (filters.community && !item.communities.includes(filters.community)) return false;
      if (filters.actionMode && item.actionMode !== filters.actionMode) return false;
      if (filters.featured && !item.featured) return false;
      if (
        filters.language &&
        !item.languages.some((l) =>
          l.toLowerCase().startsWith(filters.language!.toLowerCase()),
        )
      ) {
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
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, filters]);

  return (
    <div className="mosa-all-page">
      <section className="mosa-all-hero">
        <div>
          <Badge variant="yellow" style={{ marginBottom: 8 }}>
            <LayoutGrid size={12} />
            {t('Cross-Marketplace Directory', 'Единый каталог MOSA')}
          </Badge>
          <h1 className="mosa-all-title">
            {t('All Listings Across 6 Marketplaces', 'Все предложения 6 маркетплейсов')}
          </h1>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus size={15} />}
          onClick={() => navigate('/seller')}
        >
          {t('List your service', 'Добавить услугу')}
        </Button>
      </section>

      <FilterBar
        filters={filters}
        onChange={setFilters}
        totalCount={filtered.length}
      />

      {loading ? (
        <div className="mosa-all-grid">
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
      ) : filtered.length > 0 ? (
        <div className="mosa-all-grid">
          {filtered.map((listing) => (
            <ListingCard key={listing.id} listing={listing} onOpen={onOpenListing} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={t('No matching listings found', 'Совпадений не найдено')}
          description={t(
            'Try clearing one or more filters to browse all community offerings.',
            'Сбросьте один из фильтров, чтобы увидеть больше предложений.',
          )}
          action={
            <Button variant="secondary" onClick={() => setFilters({})}>
              {t('Clear filters', 'Сбросить фильтры')}
            </Button>
          }
        />
      )}
    </div>
  );
};
