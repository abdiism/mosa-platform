import React, { useMemo, useState } from 'react';
import { ArrowRight, Globe2 } from 'lucide-react';
import {
  COMMUNITY_STOREFRONTS,
  TOTAL_POTENTIAL_SUBCATEGORIES,
  type CommunitySlug,
  type ListingItem,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { MoscowMetroMap } from './MoscowMetroMap';

interface CommunityMatchCardProps {
  listings: ListingItem[];
  navigate: (path: string) => void;
  onOpenListing?: (listing: ListingItem) => void;
}

export const CommunityMatchCard: React.FC<CommunityMatchCardProps> = ({
  listings,
  navigate,
  onOpenListing,
}) => {
  const { lang, t } = useI18n();
  const [showAllCommunities, setShowAllCommunities] = useState(false);

  const countsByCommunity = useMemo(() => {
    const counts: Partial<Record<CommunitySlug, number>> = {};
    for (const item of listings) {
      for (const cSlug of item.communities) {
        counts[cSlug] = (counts[cSlug] ?? 0) + 1;
      }
    }
    return counts;
  }, [listings]);

  const visibleCommunities = showAllCommunities
    ? COMMUNITY_STOREFRONTS
    : COMMUNITY_STOREFRONTS.slice(0, 12);

  return (
    <div className="mosa-home-hub-stack">
      {/* 1. Spacious Community Storefronts Card */}
      <section
        className="mosa-home-community-dark"
        aria-labelledby="home-community-hub-heading"
      >
        <div className="mosa-home-community-left">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <span className="mosa-home-dark-eyebrow">
              <Globe2 size={14} />
              {t('Multicultural Community Hub', 'Мультикультурный хаб')}
            </span>

            <div className="mosa-home-dark-counter-row">
              <div className="mosa-home-dark-counter">
                {TOTAL_POTENTIAL_SUBCATEGORIES}+
              </div>
              <div className="mosa-home-dark-counter-meta">
                <strong>
                  {t('Subcategories across 6 marketplaces', 'Подкатегорий на 6 маркетплейсах')}
                </strong>
                <span>
                  {t(
                    `${listings.length} verified listings live around RUDN & Moscow`,
                    `${listings.length} активных предложений рядом с РУДН и в Москве`,
                  )}
                </span>
              </div>
            </div>
          </div>

          <h2 id="home-community-hub-heading" className="mosa-home-dark-heading">
            {t('Choose a community storefront', 'Выберите витрину сообщества')}
          </h2>
          <p className="mosa-home-dark-sub">
            {t(
              'Jump straight into food, braiders, fashion, tutors, events, and everyday help curated by and for your diaspora.',
              'Откройте еду, бьюти-мастеров, одежду, репетиторов, события и бытовую помощь от вашего сообщества.',
            )}
          </p>

          <div className="mosa-home-flag-grid">
            {visibleCommunities.map((community) => {
              const count = countsByCommunity[community.slug] ?? 0;
              return (
                <button
                  key={community.slug}
                  type="button"
                  className="mosa-home-flag-btn"
                  onClick={() => navigate(`/community/${community.slug}`)}
                  title={lang === 'ru' ? community.taglineRu : community.tagline}
                >
                  <span aria-hidden="true">{community.flag}</span>
                  <span>{lang === 'ru' ? community.nameRu : community.name}</span>
                  <span className="mosa-home-flag-count">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="mosa-home-dark-actions">
            <button
              type="button"
              className="mosa-home-dark-link-btn"
              onClick={() => navigate('/community')}
            >
              {t('Explore all 16 communities', 'Все 16 витрин сообществ')}
              <ArrowRight size={15} />
            </button>

            <button
              type="button"
              className="mosa-home-dark-toggle-btn"
              onClick={() => setShowAllCommunities((prev) => !prev)}
            >
              {showAllCommunities
                ? t('Show fewer flags', 'Свернуть список')
                : t(
                    `Show all ${COMMUNITY_STOREFRONTS.length} storefronts`,
                    `Показать все ${COMMUNITY_STOREFRONTS.length}`,
                  )}
            </button>
          </div>
        </div>
      </section>

      {/* 2. Dedicated Full-Width Interactive RUDN & Moscow Metro Map Section (Zero crowding!) */}
      <section
        className="mosa-home-metro-section"
        aria-label={t('Interactive RUDN & SW Moscow Metro Map', 'Интерактивная карта метро РУДН и Москвы')}
      >
        <MoscowMetroMap
          listings={listings}
          navigate={navigate}
          onOpenListing={onOpenListing}
        />
      </section>
    </div>
  );
};
