import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  MapPin,
  PlusCircle,
  Scissors,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import {
  LOCATION_HUBS,
  MARKETPLACE_BY_SLUG,
  MARKETPLACES_META,
  TOTAL_POTENTIAL_SUBCATEGORIES,
  type ListingItem,
  type MarketplaceSlug,
} from '@mosa/shared';
import { MARKETPLACE_THEMES } from '@themes/index.ts';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button } from '@ui/index.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import { useUserLocation } from '@modules/location/LocationContext.tsx';
import { ListingCard } from '@modules/listings/ListingCard.tsx';
import { api } from '@services/api-client.ts';
import { IntentionsGrid } from './sections/IntentionsGrid';
import { CommunityMatchCard } from './sections/CommunityMatchCard';
import { MarketplacesShowcase } from './sections/MarketplacesShowcase';
import { Launch12Tracker } from './sections/Launch12Tracker';
import './home.css';

interface HomePageProps {
  navigate: (path: string) => void;
  onOpenListing: (listing: ListingItem) => void;
}

const MARKETPLACE_ICONS: Record<
  MarketplaceSlug,
  React.ComponentType<{ size?: number }>
> = {
  beauty: Scissors,
  food: UtensilsCrossed,
  shop: ShoppingBag,
  services: Wrench,
  events: CalendarHeart,
  living: Compass,
};

const LIVE_ACTIVITIES = [
  {
    en: 'Someone near RUDN Belyaevo explored Nigerian food 12 min ago',
    ru: 'Кто-то рядом с РУДН Беляево смотрел нигерийскую кухню 12 мин назад',
  },
  {
    en: 'A student booked African braiding near Miklukho-Maklaya 4 min ago',
    ru: 'Студент забронировал афроплетение у Миклухо-Маклая 4 мин назад',
  },
  {
    en: 'New Indian spice & masala order placed in Konkovo 9 min ago',
    ru: 'Новый заказ индийских специй и масалы в Коньково 9 мин назад',
  },
  {
    en: '2 graduates connected with a campus photographer 18 min ago',
    ru: 'Выпускники нашли фотографа для съёмки в кампусе 18 мин назад',
  },
  {
    en: 'Airport pickup request matched near Yugo-Zapadnaya 7 min ago',
    ru: 'Запрос на трансфер из аэропорта подтверждён 7 мин назад',
  },
];

export const HomePage: React.FC<HomePageProps> = ({
  navigate,
  onOpenListing,
}) => {
  const { lang, t } = useI18n();
  const { savedIds } = useAuth();
  const {
    userLocation,
    detecting,
    detectGpsLocation,
    setLocationModalOpen,
    dismissLocationPrompt,
    activeStation,
  } = useUserLocation();

  const [listings, setListings] = useState<ListingItem[]>([]);
  const [activityIdx, setActivityIdx] = useState(0);
  const [quickMarketplace, setQuickMarketplace] = useState<MarketplaceSlug | null>(null);

  const appActionsRef = useRef<HTMLDivElement>(null);
  const instantResultsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    api.listings
      .list({ limit: 200 })
      .then((res) => {
        if (active) setListings(res);
      })
      .catch(() => {
        if (active) setListings([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActivityIdx((prev) => (prev + 1) % LIVE_ACTIVITIES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const marketplaceCounts = useMemo(() => {
    const acc: Partial<Record<MarketplaceSlug, number>> = {};
    for (const mkt of MARKETPLACES_META) {
      acc[mkt.slug] = 0;
    }
    for (const item of listings) {
      acc[item.marketplace] = (acc[item.marketplace] ?? 0) + 1;
    }
    return acc;
  }, [listings]);

  const quickMarketplaceListings = useMemo(() => {
    if (!quickMarketplace) return [];
    return listings.filter((item) => item.marketplace === quickMarketplace);
  }, [listings, quickMarketplace]);

  const currentActivity = LIVE_ACTIVITIES[activityIdx];

  const scrollActions = (direction: 'left' | 'right') => {
    if (!appActionsRef.current) return;
    const offset = direction === 'left' ? -220 : 220;
    appActionsRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  // Zero-friction auto-scroll straight to results when tapping Beauty / Food / Shop / etc.
  const handleQuickMarketplaceTap = (slug: MarketplaceSlug) => {
    setQuickMarketplace(slug);
    window.setTimeout(() => {
      instantResultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 70);
  };

  const scrollToMarketplaces = () => {
    const el = document.getElementById('marketplaces-showcase');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/beauty');
    }
  };

  const activeMktMeta = quickMarketplace ? MARKETPLACE_BY_SLUG[quickMarketplace] : null;

  return (
    <div className="mosa-home">
      {/* Location Ask Banner when using default anchor */}
      {userLocation.source === 'default' && !userLocation.promptDismissed && (
        <div className="mosa-home-location-prompt" role="region" aria-label={t('Detect location', 'Определение локации')}>
          <div className="mosa-home-location-prompt__text">
            <MapPin size={16} />
            <span>
              {t(
                'Enable Moscow location or pick your metro to see exact distances (km) to providers.',
                'Укажите ваше метро или GPS, чтобы видеть точное расстояние в км до каждого мастера.',
              )}
            </span>
          </div>
          <div className="mosa-home-location-prompt__actions">
            <Button
              variant="primary"
              size="sm"
              loading={detecting}
              leftIcon={<Crosshair size={13} />}
              onClick={() => void detectGpsLocation()}
            >
              {t('Detect GPS', 'Определить GPS')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setLocationModalOpen(true)}
            >
              {t('Pick Metro', 'Выбрать метро')}
            </Button>
            <button
              type="button"
              className="mosa-home-location-prompt__dismiss"
              onClick={dismissLocationPrompt}
            >
              {t('Later', 'Позже')}
            </button>
          </div>
        </div>
      )}

      {/* Compact Welcome Header + Wealthsimple Quick Action Strip with Scroll Arrows */}
      <section className="mosa-home-hero mosa-home-hero--compact" aria-label={t('MOSA Header', 'Шапка MOSA')}>
        <div className="mosa-home-hero-inner">
          <div className="mosa-home-top-pills">
            <div className="mosa-home-live-pill" role="status" aria-live="polite">
              <span className="mosa-home-live-dot" aria-hidden="true" />
              <span>{lang === 'ru' ? currentActivity.ru : currentActivity.en}</span>
            </div>

            <div className="mosa-home-trust-pills">
              <button
                type="button"
                className="mosa-home-trust-pill"
                style={{ cursor: 'pointer' }}
                onClick={() => setLocationModalOpen(true)}
              >
                <MapPin size={12} />
                {lang === 'ru' ? activeStation.nameRu : activeStation.name}
              </button>
              <span className="mosa-home-trust-pill">
                6 {t('marketplaces', 'маркетплейсов')}
              </span>
              <span className="mosa-home-trust-pill">
                {TOTAL_POTENTIAL_SUBCATEGORIES}+ {t('subcategories', 'подкатегорий')}
              </span>
            </div>
          </div>

          <div className="mosa-home-hero-headline-row">
            <div>
              <div className="mosa-home-brand-row">
                <span className="mosa-home-brand-mark">MOSA.</span>
                <span className="mosa-home-platform-tag">
                  {t('One platform', 'Единая платформа')}
                </span>
              </div>
              <h1 className="mosa-home-title">
                {t('Everything around your campus.', 'Всё рядом с вашим кампусом.')}{' '}
                <span className="mosa-home-highlight-pill">
                  {t('Start with what you need.', 'Выберите цель ниже.')}
                </span>
              </h1>
            </div>

            <div className="mosa-home-cta-row">
              <Button variant="primary" size="md" onClick={scrollToMarketplaces}>
                <Sparkles size={15} />
                {t('6 Marketplaces', '6 маркетплейсов')}
              </Button>
              <Button variant="secondary" size="md" onClick={() => navigate('/seller')}>
                <PlusCircle size={15} />
                {t('Sell / Offer', 'Разместить')}
              </Button>
              <Button variant="ghost" size="md" onClick={() => navigate('/saved')}>
                <Bookmark size={15} />
                {t('Saved', 'Сохранённое')}
                <span className="mosa-home-saved-count">{savedIds.length}</span>
              </Button>
            </div>
          </div>

          {/* Horizontal Quick Marketplace Icons with Explicit Left/Right Scroll Arrows */}
          <div className="mosa-home-app-actions-wrap">
            <button
              type="button"
              className="mosa-home-scroll-arrow"
              onClick={() => scrollActions('left')}
              aria-label={t('Scroll categories left', 'Прокрутить влево')}
            >
              <ChevronLeft size={16} />
            </button>

            <div
              ref={appActionsRef}
              className="mosa-home-app-actions"
              aria-label={t('Quick marketplace shortcuts', 'Быстрый переход')}
            >
              {MARKETPLACES_META.map((mp) => {
                const Icon = MARKETPLACE_ICONS[mp.slug];
                const palette = MARKETPLACE_THEMES[mp.slug];
                const active = quickMarketplace === mp.slug;
                return (
                  <button
                    key={mp.slug}
                    type="button"
                    className={`mosa-home-app-action${active ? ' is-active' : ''}`}
                    onClick={() => handleQuickMarketplaceTap(mp.slug)}
                  >
                    <span
                      className="mosa-home-app-action__tile"
                      style={{
                        backgroundColor: palette.softTintLight,
                        color: palette.accentHex,
                        borderColor: active ? palette.accentHex : undefined,
                      }}
                    >
                      <Icon size={20} />
                    </span>
                    <span className="mosa-home-app-action__label">
                      {lang === 'ru' ? mp.shortNameRu : mp.shortName}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="mosa-home-scroll-arrow"
              onClick={() => scrollActions('right')}
              aria-label={t('Scroll categories right', 'Прокрутить вправо')}
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="mosa-home-location-strip">
            <span className="mosa-home-location-label">
              {t('Campus hubs:', 'Локации:')}
            </span>
            {LOCATION_HUBS.map((hub) => (
              <button
                key={hub.slug}
                type="button"
                className="mosa-home-location-chip"
                onClick={() => navigate(hub.route)}
              >
                <MapPin size={13} />
                {lang === 'ru' ? hub.nameRu : hub.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Instant Auto-Scrolled Results when tapping Beauty / Food / Shop / etc. above */}
      {quickMarketplace && activeMktMeta && (
        <section
          ref={instantResultsRef}
          className="mosa-home-instant-results"
          aria-live="polite"
        >
          <div className="mosa-home-section-head">
            <div>
              <Badge variant="dark" size="sm">
                {activeMktMeta.indexCode} · {quickMarketplaceListings.length} {t('results', 'найдено')}
              </Badge>
              <h2 className="mosa-home-h2" style={{ marginTop: 6 }}>
                {lang === 'ru' ? activeMktMeta.nameRu : activeMktMeta.name}
              </h2>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate(activeMktMeta.route)}
              >
                {t(`Open full ${activeMktMeta.shortName} page`, `Открыть весь раздел`)}
                <ArrowRight size={14} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setQuickMarketplace(null)}
              >
                {t('Close', 'Скрыть')}
              </Button>
            </div>
          </div>

          <div className="mosa-home-intent-preview-grid">
            {quickMarketplaceListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onOpen={onOpenListing}
              />
            ))}
          </div>
        </section>
      )}

      {/* #1 Primary Discovery Section: What do you want to do today? */}
      <IntentionsGrid
        listings={listings}
        onOpenListing={onOpenListing}
        navigate={navigate}
      />

      {/* #2 Community Storefronts + Dedicated Full-Width RUDN & Moscow Metro Radar Map */}
      <CommunityMatchCard
        listings={listings}
        navigate={navigate}
        onOpenListing={onOpenListing}
      />

      {/* #3 6 Isolated Marketplaces Showcase */}
      <MarketplacesShowcase counts={marketplaceCounts} navigate={navigate} />

      {/* #4 RUDN 12 Priority Launch Tracker */}
      <Launch12Tracker listings={listings} navigate={navigate} />
    </div>
  );
};
