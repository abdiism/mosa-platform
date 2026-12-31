import React, { useEffect, useMemo, useState } from 'react';
import { Globe2, Search, Sparkles } from 'lucide-react';
import {
  COMMUNITY_STOREFRONTS,
  MARKETPLACES_META,
  type CommunitySlug,
  type ListingItem,
  type MarketplaceSlug,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button, EmptyState, Input } from '@ui/index.ts';
import { api } from '@services/api-client.ts';
import { ListingCard } from '@modules/listings/ListingCard.tsx';
import './community.css';

interface CommunityStorefrontPageProps {
  initialSlug?: CommunitySlug;
  navigate: (path: string) => void;
  onOpenListing: (listing: ListingItem) => void;
}

export const CommunityStorefrontPage: React.FC<CommunityStorefrontPageProps> = ({
  initialSlug,
  navigate,
  onOpenListing,
}) => {
  const { lang, t } = useI18n();
  const [allListings, setAllListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSlug, setActiveSlug] = useState<CommunitySlug | 'all'>(
    initialSlug ?? 'all',
  );
  const [activeMkt, setActiveMkt] = useState<MarketplaceSlug | 'all'>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setActiveSlug(initialSlug ?? 'all');
  }, [initialSlug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.listings
      .list({ limit: 250 })
      .then((items) => {
        if (active) setAllListings(items);
      })
      .catch(() => {
        if (active) setAllListings([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeMeta = useMemo(
    () =>
      activeSlug === 'all'
        ? null
        : COMMUNITY_STOREFRONTS.find((c) => c.slug === activeSlug) ?? null,
    [activeSlug],
  );

  const countsByCommunity = useMemo(() => {
    const map: Partial<Record<CommunitySlug, number>> = {};
    for (const item of allListings) {
      for (const c of item.communities) {
        map[c] = (map[c] ?? 0) + 1;
      }
    }
    return map;
  }, [allListings]);

  const filteredListings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allListings.filter((item) => {
      if (activeSlug !== 'all' && !item.communities.includes(activeSlug)) {
        return false;
      }
      if (activeMkt !== 'all' && item.marketplace !== activeMkt) {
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
  }, [allListings, activeSlug, activeMkt, query]);

  const selectCommunity = (slug: CommunitySlug | 'all') => {
    setActiveSlug(slug);
    setActiveMkt('all');
    if (slug === 'all') {
      navigate('/community');
    } else {
      navigate(`/community/${slug}`);
    }
  };

  return (
    <div className="mosa-comm-page">
      <section className="mosa-comm-hero">
        <div className="mosa-comm-hero-top">
          <div className="mosa-comm-title-row">
            <span className="mosa-comm-flag-lg" aria-hidden="true">
              {activeMeta ? activeMeta.flag : '🌍'}
            </span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Badge variant="yellow">
                  <Globe2 size={12} />
                  {activeMeta
                    ? activeMeta.regionLabel
                    : t('16 Community Storefronts', '16 витрин сообществ')}
                </Badge>
              </div>
              <h1 className="mosa-comm-title">
                {activeMeta
                  ? lang === 'ru'
                    ? `${activeMeta.nameRu} сообщество`
                    : `${activeMeta.name} Community Storefront`
                  : t('Multicultural Community Storefronts', 'Витрины культурных сообществ')}
              </h1>
              <p className="mosa-comm-tagline">
                {activeMeta
                  ? lang === 'ru'
                    ? activeMeta.taglineRu
                    : activeMeta.tagline
                  : t(
                      'Select any cultural community to explore matching food, beauty, fashion, tutoring, events, and living support together.',
                      'Выберите сообщество, чтобы увидеть объединённые предложения по еде, красоте, одежде, услугам, событиям и быту.',
                    )}
              </p>
            </div>
          </div>

          <div className="mosa-comm-stats">
            <span className="mosa-comm-stat-pill">
              {filteredListings.length} {t('matching listings', 'предложений')}
            </span>
          </div>
        </div>

        <div className="mosa-comm-strip" role="navigation" aria-label={t('Community filter', 'Выбор сообщества')}>
          <button
            type="button"
            className={`mosa-comm-flag-pill${activeSlug === 'all' ? ' is-active' : ''}`}
            onClick={() => selectCommunity('all')}
          >
            🌍 {t('All 16', 'Все 16')}
          </button>
          {COMMUNITY_STOREFRONTS.map((c) => (
            <button
              key={c.slug}
              type="button"
              className={`mosa-comm-flag-pill${activeSlug === c.slug ? ' is-active' : ''}`}
              onClick={() => selectCommunity(c.slug)}
            >
              <span aria-hidden="true">{c.flag}</span>
              <span>{lang === 'ru' ? c.nameRu : c.name}</span>
              <span style={{ opacity: 0.72, fontSize: '0.72rem' }}>
                {countsByCommunity[c.slug] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </section>

      {activeSlug === 'all' && !query && activeMkt === 'all' && (
        <section aria-label={t('All community cards', 'Все сообщества')}>
          <div className="mosa-comm-directory">
            {COMMUNITY_STOREFRONTS.map((c) => (
              <button
                key={c.slug}
                type="button"
                className="mosa-comm-dir-card"
                onClick={() => selectCommunity(c.slug)}
              >
                <div className="mosa-comm-dir-top">
                  <span style={{ fontSize: '1.65rem' }} aria-hidden="true">
                    {c.flag}
                  </span>
                  <Badge variant="outline">
                    {countsByCommunity[c.slug] ?? 0} {t('items', 'предл.')}
                  </Badge>
                </div>
                <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>
                  {lang === 'ru' ? c.nameRu : c.name}
                </strong>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {lang === 'ru' ? c.taglineRu : c.tagline}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="mosa-comm-controls">
        <div className="mosa-comm-mkt-tabs">
          <button
            type="button"
            className={`mosa-comm-mkt-tab${activeMkt === 'all' ? ' is-active' : ''}`}
            onClick={() => setActiveMkt('all')}
          >
            <Sparkles size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
            {t('All 6 Marketplaces', 'Все 6 маркетплейсов')}
          </button>
          {MARKETPLACES_META.map((mkt) => (
            <button
              key={mkt.slug}
              type="button"
              className={`mosa-comm-mkt-tab${activeMkt === mkt.slug ? ' is-active' : ''}`}
              onClick={() => setActiveMkt(mkt.slug)}
            >
              {lang === 'ru' ? mkt.shortNameRu : mkt.shortName}
            </button>
          ))}
        </div>

        <div className="mosa-comm-search-wrap">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Search within community...', 'Поиск по витрине...')}
            leftIcon={<Search size={15} />}
          />
        </div>
      </div>

      {loading ? (
        <div className="mosa-comm-grid">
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
        <div className="mosa-comm-grid">
          {filteredListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onOpen={onOpenListing}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={t('No matching listings in this community yet', 'В этом сообществе пока нет совпадений')}
          description={t(
            'Try clearing the marketplace filter or list your own offering for this community.',
            'Сбросьте фильтр маркетплейса или разместите своё предложение первым.',
          )}
          action={
            <Button variant="primary" onClick={() => navigate('/seller')}>
              {t('Create listing', 'Добавить предложение')}
            </Button>
          }
        />
      )}
    </div>
  );
};
