import { useState } from 'react';
import {
  Bookmark,
  Compass,
  Home,
  LayoutGrid,
  MapPin,
  Search,
  Store,
  User as UserIcon,
  X,
} from 'lucide-react';
import { MARKETPLACES_META } from '@mosa/shared';
import { MARKETPLACE_THEMES } from '@themes/index.ts';
import { useI18n } from '@i18n/index.ts';
import { CredibilityBadge } from '@ui/index.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import { useUserLocation } from '@modules/location/LocationContext.tsx';
import './shell.css';

export interface MobileBottomDockProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
}

export function MobileBottomDock({
  currentPath,
  onNavigate,
  onOpenSearch,
}: MobileBottomDockProps) {
  const { lang, t } = useI18n();
  const { user, savedIds, openAuthModal } = useAuth();
  const { setLocationModalOpen } = useUserLocation();
  const [hubsOpen, setHubsOpen] = useState(false);

  const isHome = currentPath === '/';
  const isSaved = currentPath.startsWith('/saved');
  const isMarket =
    MARKETPLACES_META.some((m) => currentPath.startsWith(m.route)) ||
    currentPath.startsWith('/listings');
  const isProfile =
    currentPath.startsWith('/profile') ||
    currentPath.startsWith('/seller') ||
    currentPath.startsWith('/admin');

  const go = (path: string) => {
    setHubsOpen(false);
    onNavigate(path);
  };

  return (
    <>
      {hubsOpen && (
        <div
          className="mosa-mobile-hubs-backdrop"
          onClick={() => setHubsOpen(false)}
          role="presentation"
        >
          <div
            className="mosa-mobile-hubs-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={t('Explore MOSA Hubs', 'Разделы MOSA')}
          >
            <div className="mosa-mobile-hubs-sheet__handle" aria-hidden="true" />
            <div className="mosa-mobile-hubs-sheet__head">
              <div>
                <strong>{t('6 Marketplaces & Hubs', '6 маркетплейсов и хабов')}</strong>
                <span>{t('Tap any hub to jump in', 'Выберите нужный раздел')}</span>
              </div>
              <button
                type="button"
                className="mosa-mobile-hubs-sheet__close"
                onClick={() => setHubsOpen(false)}
                aria-label={t('Close', 'Закрыть')}
              >
                <X size={16} />
              </button>
            </div>

            <div className="mosa-mobile-hubs-grid">
              {MARKETPLACES_META.map((mp) => {
                const palette = MARKETPLACE_THEMES[mp.slug];
                const active = currentPath.startsWith(mp.route);
                return (
                  <button
                    key={mp.slug}
                    type="button"
                    className={`mosa-mobile-hub-tile${active ? ' is-active' : ''}`}
                    onClick={() => go(mp.route)}
                  >
                    <span
                      className="mosa-mobile-hub-tile__icon"
                      style={{
                        backgroundColor: palette.softTintLight,
                        color: palette.accentHex,
                      }}
                    >
                      <Store size={17} />
                    </span>
                    <span className="mosa-mobile-hub-tile__name">
                      {lang === 'ru' ? mp.shortNameRu : mp.shortName}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mosa-mobile-hubs-quick">
              <button
                type="button"
                onClick={() => {
                  setHubsOpen(false);
                  setLocationModalOpen(true);
                }}
              >
                <MapPin size={14} />
                {t('My Moscow Location', 'Моё метро')}
              </button>
              <button type="button" onClick={() => go('/community')}>
                <Compass size={14} />
                {t('16 Communities', '16 сообществ')}
              </button>
              <button type="button" onClick={() => go('/listings')}>
                <LayoutGrid size={14} />
                {t('All Listings', 'Весь каталог')}
              </button>
            </div>
          </div>
        </div>
      )}

      <nav
        className="mosa-mobile-dock"
        aria-label={t('Mobile navigation dock', 'Мобильная навигация')}
      >
        <button
          type="button"
          className={`mosa-mobile-dock__btn${isHome ? ' is-active' : ''}`}
          onClick={() => go('/')}
          aria-label={t('Home', 'Главная')}
        >
          <Home size={19} strokeWidth={isHome ? 2.4 : 1.9} />
        </button>

        <button
          type="button"
          className="mosa-mobile-dock__btn"
          onClick={() => {
            setHubsOpen(false);
            onOpenSearch();
          }}
          aria-label={t('Search', 'Поиск')}
        >
          <Search size={19} strokeWidth={2} />
        </button>

        <button
          type="button"
          className={`mosa-mobile-dock__btn${isMarket || hubsOpen ? ' is-active' : ''}`}
          onClick={() => setHubsOpen((prev) => !prev)}
          aria-label={t('Marketplaces', 'Маркетплейсы')}
          aria-expanded={hubsOpen}
        >
          <LayoutGrid size={19} strokeWidth={isMarket || hubsOpen ? 2.4 : 1.9} />
        </button>

        <button
          type="button"
          className={`mosa-mobile-dock__btn${isSaved ? ' is-active' : ''}`}
          onClick={() => go('/saved')}
          aria-label={t('Bookmarks & Order History', 'Закладки и история')}
        >
          <Bookmark size={19} strokeWidth={isSaved ? 2.4 : 1.9} />
          {savedIds.length > 0 && (
            <span className="mosa-mobile-dock__dot" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          className={`mosa-mobile-dock__btn${isProfile ? ' is-active' : ''}`}
          onClick={() => {
            setHubsOpen(false);
            if (!user) {
              openAuthModal('login');
            } else {
              go('/profile');
            }
          }}
          aria-label={user ? `${user.name} (${user.credibilityScore}/100)` : t('Profile & Sign in', 'Профиль')}
        >
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              style={{ width: 24, height: 24, borderRadius: 999, objectFit: 'cover' }}
            />
          ) : (
            <UserIcon size={19} strokeWidth={isProfile ? 2.4 : 1.9} />
          )}
          {user && (
            <span className="mosa-mobile-dock__score-pill">
              <CredibilityBadge score={user.credibilityScore} showMax={false} />
            </span>
          )}
        </button>
      </nav>
    </>
  );
}
