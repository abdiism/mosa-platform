import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Navigation, Search } from 'lucide-react';
import {
  LOCATION_HUBS,
  MARKETPLACES_META,
  type ListingItem,
  type LocationHubSlug,
  type MarketplaceSlug,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button, EmptyState, Input } from '@ui/index.ts';
import { api } from '@services/api-client.ts';
import { ListingCard } from '@modules/listings/ListingCard.tsx';
import { MoscowMetroMap } from '@pages/home/sections/MoscowMetroMap';
import './location.css';

interface LocationHubPageProps {
  hubSlug: LocationHubSlug;
  navigate: (path: string) => void;
  onOpenListing: (listing: ListingItem) => void;
}

export const LocationHubPage: React.FC<LocationHubPageProps> = ({
  hubSlug,
  navigate,
  onOpenListing,
}) => {
  const { lang, t } = useI18n();
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [selectedMarketplace, setSelectedMarketplace] = useState<MarketplaceSlug | 'all'>('all');
  const [query, setQuery] = useState('');

  const hubMeta = useMemo(
    () => LOCATION_HUBS.find((h) => h.slug === hubSlug) ?? LOCATION_HUBS[0],
    [hubSlug],
  );

  useEffect(() => {
    setSelectedZone('all');
    setSelectedMarketplace('all');
  }, [hubSlug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.listings
      .list({ locationHub: hubSlug, limit: 200 })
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
  }, [hubSlug]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings.filter((item) => {
      if (selectedMarketplace !== 'all' && item.marketplace !== selectedMarketplace) {
        return false;
      }
      if (
        selectedZone !== 'all' &&
        !item.locationZone.toLowerCase().includes(selectedZone.toLowerCase())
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
          item.locationZone,
          item.sellerName,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, selectedMarketplace, selectedZone, query]);

  return (
    <div className="mosa-loc-page">
      <section className="mosa-loc-hero">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
          <div className="mosa-loc-switcher" role="navigation" aria-label={t('Campus hubs', 'Выбор локации')}>
            {LOCATION_HUBS.map((hub) => (
              <button
                key={hub.slug}
                type="button"
                className={`mosa-loc-hub-btn${hub.slug === hubMeta.slug ? ' is-active' : ''}`}
                onClick={() => navigate(hub.route)}
              >
                <MapPin size={14} />
                {lang === 'ru' ? hub.nameRu : hub.name}
              </button>
            ))}
          </div>

          <Badge variant="dark" size="md">
            {filtered.length} {t('listings nearby', 'рядом')}
          </Badge>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Badge variant="green" dot>
              <Navigation size={11} />
              {t('Location-Focused Discovery', 'Поиск по локации')}
            </Badge>
          </div>
          <h1 className="mosa-loc-title">
            {lang === 'ru' ? hubMeta.nameRu : hubMeta.name}
          </h1>
          <p className="mosa-loc-sub">
            {lang === 'ru' ? hubMeta.subtitleRu : hubMeta.subtitle}
          </p>
        </div>

        <div className="mosa-loc-zones">
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            {t('Campus zones:', 'Зоны:')}
          </span>
          <button
            type="button"
            className={`mosa-loc-zone-chip${selectedZone === 'all' ? ' is-active' : ''}`}
            onClick={() => setSelectedZone('all')}
          >
            {t('All zones', 'Все зоны')}
          </button>
          {hubMeta.zones.map((zone) => (
            <button
              key={zone}
              type="button"
              className={`mosa-loc-zone-chip${selectedZone === zone ? ' is-active' : ''}`}
              onClick={() => setSelectedZone((prev) => (prev === zone ? 'all' : zone))}
            >
              {zone}
            </button>
          ))}
        </div>
      </section>

      <section
        style={{
          borderRadius: 24,
          padding: 20,
          background: '#0d0e11',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
        aria-label={t('Metro Radar Map', 'Радар метро')}
      >
        <MoscowMetroMap
          listings={listings}
          navigate={navigate}
          onOpenListing={onOpenListing}
          compact
        />
      </section>

      <div className="mosa-loc-controls">
        <div className="mosa-loc-mkt-pills">
          <button
            type="button"
            className={`mosa-loc-mkt-pill${selectedMarketplace === 'all' ? ' is-active' : ''}`}
            onClick={() => setSelectedMarketplace('all')}
          >
            {t('All 6 marketplaces', 'Все 6 маркетплейсов')}
          </button>
          {MARKETPLACES_META.map((mkt) => (
            <button
              key={mkt.slug}
              type="button"
              className={`mosa-loc-mkt-pill${selectedMarketplace === mkt.slug ? ' is-active' : ''}`}
              onClick={() => setSelectedMarketplace(mkt.slug)}
            >
              {lang === 'ru' ? mkt.shortNameRu : mkt.shortName}
            </button>
          ))}
        </div>

        <div style={{ minWidth: 230, flex: '0 1 290px' }}>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Search near this hub...', 'Поиск по району...')}
            leftIcon={<Search size={15} />}
          />
        </div>
      </div>

      {loading ? (
        <div className="mosa-loc-grid">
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
        <div className="mosa-loc-grid">
          {filtered.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onOpen={onOpenListing}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={t('No offerings match this zone filter', 'В этой зоне пока нет совпадений')}
          description={t(
            'Try switching to All zones or expanding your search across Moscow.',
            'Выберите «Все зоны» или переключитесь на весь город.',
          )}
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSelectedZone('all');
                setSelectedMarketplace('all');
                setQuery('');
              }}
            >
              {t('Reset location filters', 'Сбросить фильтры')}
            </Button>
          }
        />
      )}
    </div>
  );
};
