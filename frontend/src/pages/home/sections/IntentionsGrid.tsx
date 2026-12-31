import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import {
  CUSTOMER_INTENTIONS,
  MARKETPLACE_BY_SLUG,
  type IntentionSlug,
  type ListingItem,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button, EmptyState } from '@ui/index.ts';
import { ListingCard } from '@modules/listings/ListingCard.tsx';

interface IntentionsGridProps {
  listings: ListingItem[];
  onOpenListing: (listing: ListingItem) => void;
  navigate: (path: string) => void;
}

export const IntentionsGrid: React.FC<IntentionsGridProps> = ({
  listings,
  onOpenListing,
  navigate,
}) => {
  const { lang, t } = useI18n();
  const [selectedSlug, setSelectedSlug] = useState<IntentionSlug>('change-hairstyle');
  const previewRef = useRef<HTMLDivElement>(null);

  const activeMeta = useMemo(
    () =>
      CUSTOMER_INTENTIONS.find((item) => item.slug === selectedSlug) ??
      CUSTOMER_INTENTIONS[0],
    [selectedSlug],
  );

  const matchedListings = useMemo(() => {
    const direct = listings.filter((item) =>
      item.intentions.includes(activeMeta.slug),
    );
    if (direct.length > 0) return direct.slice(0, 3);
    return listings
      .filter((item) => activeMeta.marketplaces.includes(item.marketplace))
      .slice(0, 3);
  }, [listings, activeMeta]);

  const handleSelectIntention = (slug: IntentionSlug) => {
    setSelectedSlug(slug);
    window.setTimeout(() => {
      previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  return (
    <section
      className="mosa-home-intent-card"
      aria-labelledby="home-intentions-heading"
    >
      <div className="mosa-home-section-head">
        <div>
          <span className="mosa-home-eyebrow">
            <Sparkles size={14} />
            {t('Quick Intention Finder', 'Быстрый подбор по задаче')}
          </span>
          <h2 id="home-intentions-heading" className="mosa-home-h2">
            {t('What do you want to do today?', 'Что вы хотите сделать сегодня?')}
          </h2>
          <p className="mosa-home-lead">
            {t(
              'Pick a life moment or goal — MOSA bundles matching providers across all 6 marketplaces.',
              'Выберите задачу или событие — MOSA соберёт подходящие предложения со всех 6 маркетплейсов.',
            )}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate(`/intent/${activeMeta.slug}`)}
        >
          {t('Open planner', 'Открыть планировщик')}
          <ArrowRight size={15} />
        </Button>
      </div>

      <div
        className="mosa-home-intent-pills"
        role="tablist"
        aria-label={t('Customer intentions', 'Сценарии пользователей')}
      >
        {CUSTOMER_INTENTIONS.map((intent) => {
          const isActive = intent.slug === activeMeta.slug;
          return (
            <button
              key={intent.slug}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`mosa-home-intent-pill${isActive ? ' is-active' : ''}`}
              onClick={() => handleSelectIntention(intent.slug)}
            >
              <span className="mosa-home-intent-emoji" aria-hidden="true">
                {intent.emoji}
              </span>
              <span className="mosa-home-intent-text">
                <span className="mosa-home-intent-title">
                  {lang === 'ru' ? intent.labelRu : intent.label}
                </span>
                <span className="mosa-home-intent-sub">
                  {lang === 'ru' ? intent.relatedLabelRu : intent.relatedLabel}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div ref={previewRef} className="mosa-home-intent-preview">
        <div className="mosa-home-intent-preview-top">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <strong style={{ fontSize: '0.96rem' }}>
              {activeMeta.emoji} {lang === 'ru' ? activeMeta.labelRu : activeMeta.label}
            </strong>
            {activeMeta.marketplaces.map((mSlug) => {
              const meta = MARKETPLACE_BY_SLUG[mSlug];
              return (
                <Badge key={mSlug} variant="outline">
                  {lang === 'ru' ? meta.shortNameRu : meta.shortName}
                </Badge>
              );
            })}
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate(`/intent/${activeMeta.slug}`)}
          >
            {t('View full cross-marketplace bundle', 'Открыть всю подборку')}
            <ArrowRight size={14} />
          </Button>
        </div>

        {matchedListings.length > 0 ? (
          <div className="mosa-home-intent-preview-grid">
            {matchedListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onOpen={onOpenListing}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={t('Matching providers are loading', 'Подборка предложений загружается')}
            description={t(
              'Explore the full intention page to browse or post a listing in these categories.',
              'Откройте страницу сценария или добавьте своё предложение в этих категориях.',
            )}
          />
        )}
      </div>
    </section>
  );
};
