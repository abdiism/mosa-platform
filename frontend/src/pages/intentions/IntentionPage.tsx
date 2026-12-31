import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Layers, Sparkles } from 'lucide-react';
import {
  CUSTOMER_INTENTIONS,
  MARKETPLACE_BY_SLUG,
  type IntentionSlug,
  type ListingItem,
  type MarketplaceSlug,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { MARKETPLACE_THEMES } from '@themes/index.ts';
import { Badge, Button, EmptyState } from '@ui/index.ts';
import { api } from '@services/api-client.ts';
import { ListingCard } from '@modules/listings/ListingCard.tsx';
import './intentions.css';

interface IntentionPageProps {
  initialSlug?: IntentionSlug;
  navigate: (path: string) => void;
  onOpenListing: (listing: ListingItem) => void;
}

export const IntentionPage: React.FC<IntentionPageProps> = ({
  initialSlug,
  navigate,
  onOpenListing,
}) => {
  const { lang, t } = useI18n();
  const [selectedSlug, setSelectedSlug] = useState<IntentionSlug>(
    initialSlug ?? CUSTOMER_INTENTIONS[0].slug,
  );
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialSlug) {
      setSelectedSlug(initialSlug);
    }
  }, [initialSlug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.listings
      .list({ limit: 250 })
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
  }, []);

  const activeIntent = useMemo(
    () =>
      CUSTOMER_INTENTIONS.find((i) => i.slug === selectedSlug) ??
      CUSTOMER_INTENTIONS[0],
    [selectedSlug],
  );

  const groupedByMarketplace = useMemo(() => {
    const direct = listings.filter((item) =>
      item.intentions.includes(activeIntent.slug),
    );
    const pool =
      direct.length > 0
        ? direct
        : listings.filter((item) =>
            activeIntent.marketplaces.includes(item.marketplace),
          );

    const groups = new Map<MarketplaceSlug, ListingItem[]>();
    for (const mktSlug of activeIntent.marketplaces) {
      groups.set(mktSlug, []);
    }
    for (const item of pool) {
      const arr = groups.get(item.marketplace) ?? [];
      arr.push(item);
      groups.set(item.marketplace, arr);
    }
    return Array.from(groups.entries()).filter(([, items]) => items.length > 0);
  }, [listings, activeIntent]);

  const totalMatches = useMemo(
    () => groupedByMarketplace.reduce((sum, [, arr]) => sum + arr.length, 0),
    [groupedByMarketplace],
  );

  const handleSelectIntention = (slug: IntentionSlug) => {
    setSelectedSlug(slug);
    navigate(`/intent/${slug}`);
  };

  return (
    <div className="mosa-intent-page">
      <section className="mosa-intent-hero">
        <div className="mosa-intent-hero-head">
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              <Badge variant="yellow">
                <Sparkles size={12} />
                {t('Cross-Marketplace Planner', 'Планировщик по сценариям')}
              </Badge>
              <Badge variant="dark">
                {totalMatches} {t('bundled providers', 'подходящих предложений')}
              </Badge>
            </div>
            <h1 className="mosa-intent-title">
              {activeIntent.emoji}{' '}
              {lang === 'ru' ? activeIntent.labelRu : activeIntent.label}
            </h1>
            <p className="mosa-intent-sub">
              {t('Bundled essentials:', 'Что входит в подборку:')}{' '}
              <strong>
                {lang === 'ru'
                  ? activeIntent.relatedLabelRu
                  : activeIntent.relatedLabel}
              </strong>
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {activeIntent.marketplaces.map((mSlug) => {
              const mMeta = MARKETPLACE_BY_SLUG[mSlug];
              return (
                <Button
                  key={mSlug}
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate(mMeta.route)}
                >
                  <Layers size={14} />
                  {lang === 'ru' ? mMeta.shortNameRu : mMeta.shortName}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="mosa-intent-selector" role="tablist" aria-label={t('Choose an intention', 'Выберите сценарий')}>
          {CUSTOMER_INTENTIONS.map((intent) => (
            <button
              key={intent.slug}
              type="button"
              role="tab"
              aria-selected={intent.slug === activeIntent.slug}
              className={`mosa-intent-pill${intent.slug === activeIntent.slug ? ' is-active' : ''}`}
              onClick={() => handleSelectIntention(intent.slug)}
            >
              <span aria-hidden="true">{intent.emoji}</span>
              <span>{lang === 'ru' ? intent.labelRu : intent.label}</span>
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="mosa-intent-grid">
          {[1, 2, 3].map((n) => (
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
      ) : groupedByMarketplace.length > 0 ? (
        groupedByMarketplace.map(([mSlug, items]) => {
          const mMeta = MARKETPLACE_BY_SLUG[mSlug];
          const palette = MARKETPLACE_THEMES[mSlug];
          return (
            <section key={mSlug} className="mosa-intent-bundle-group">
              <div className="mosa-intent-group-head">
                <div className="mosa-intent-group-title-wrap">
                  <span
                    className="mosa-intent-dot"
                    style={{ backgroundColor: palette.accentHex }}
                    aria-hidden="true"
                  />
                  <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                    {mMeta.indexCode} · {lang === 'ru' ? mMeta.nameRu : mMeta.name}
                  </h2>
                  <Badge variant="outline">{items.length}</Badge>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(mMeta.route)}
                >
                  {t('Explore full marketplace', 'Весь маркетплейс')}
                  <ArrowRight size={14} />
                </Button>
              </div>

              <div className="mosa-intent-grid">
                {items.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    onOpen={onOpenListing}
                  />
                ))}
              </div>
            </section>
          );
        })
      ) : (
        <EmptyState
          title={t('No providers bundled for this scenario yet', 'Для этого сценария пока нет предложений')}
          description={t(
            'Explore the connected marketplaces or publish your own service to appear in this bundle.',
            'Перейдите в нужный маркетплейс или разместите свою услугу для этого сценария.',
          )}
          action={
            <Button variant="primary" onClick={() => navigate('/seller')}>
              {t('List a service', 'Добавить услугу')}
            </Button>
          }
        />
      )}
    </div>
  );
};
