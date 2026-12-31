import {
  Bookmark,
  Compass,
  Download,
  Grid,
  Home,
  LayoutGrid,
  LogIn,
  MapPin,
  Megaphone,
  Shield,
  Sparkles,
  Store,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { LOCATION_HUBS, MARKETPLACES_META, type MarketplaceSlug } from '@mosa/shared';
import { MARKETPLACE_THEMES } from '@themes/index.ts';
import { useI18n } from '@i18n/index.ts';
import { Badge, CredibilityBadge } from '@ui/index.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import './shell.css';

export interface SidebarNavProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenAdvertise: () => void;
  onOpenLocationModal: () => void;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  counts?: Record<MarketplaceSlug, number>;
  totalListingsCount?: number;
}

export function SidebarNav({
  currentPath,
  onNavigate,
  onOpenAdvertise,
  onOpenLocationModal,
  canInstallPwa,
  onInstallPwa,
  collapsed,
  mobileOpen,
  onCloseMobile,
  counts,
  totalListingsCount,
}: SidebarNavProps) {
  const { dict, t } = useI18n();
  const { user, savedIds, openAuthModal } = useAuth();

  const go = (path: string) => {
    onNavigate(path);
    onCloseMobile();
  };

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    return currentPath === path || currentPath.startsWith(`${path}/`);
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="mosa-sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          'mosa-sidebar',
          collapsed ? 'mosa-sidebar--collapsed' : '',
          mobileOpen ? 'mosa-sidebar--mobile-open' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label="Sidebar navigation"
      >
        {/* Primary Navigation */}
        <div className="mosa-sidebar__section">
          <button
            type="button"
            className={`mosa-sidebar__item ${isActive('/') ? 'mosa-sidebar__item--active' : ''}`}
            onClick={() => go('/')}
            title={dict.nav.home}
          >
            <span className="mosa-sidebar__item-left">
              <Home size={16} />
              {!collapsed && <span className="mosa-sidebar__item-label">{dict.nav.home}</span>}
            </span>
          </button>

          <button
            type="button"
            className={`mosa-sidebar__item ${isActive('/listings') ? 'mosa-sidebar__item--active' : ''}`}
            onClick={() => go('/listings')}
            title={dict.nav.allListings}
          >
            <span className="mosa-sidebar__item-left">
              <LayoutGrid size={16} />
              {!collapsed && <span className="mosa-sidebar__item-label">{dict.nav.allListings}</span>}
            </span>
            {!collapsed && typeof totalListingsCount === 'number' && totalListingsCount > 0 && (
              <span className="mosa-sidebar__count tabular-nums">{totalListingsCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`mosa-sidebar__item ${isActive('/saved') ? 'mosa-sidebar__item--active' : ''}`}
            onClick={() => go('/saved')}
            title={dict.nav.myList}
          >
            <span className="mosa-sidebar__item-left">
              <Bookmark size={16} />
              {!collapsed && <span className="mosa-sidebar__item-label">{dict.nav.myList}</span>}
            </span>
            {!collapsed && (
              <span className="mosa-sidebar__count tabular-nums">{savedIds.length}</span>
            )}
          </button>

          <button
            type="button"
            className={`mosa-sidebar__item ${isActive('/profile') ? 'mosa-sidebar__item--active' : ''}`}
            onClick={() => {
              if (!user) {
                onCloseMobile();
                openAuthModal('login');
              } else {
                go('/profile');
              }
            }}
            title={t('Profile & Credibility', 'Профиль и рейтинг')}
          >
            <span className="mosa-sidebar__item-left">
              {user ? <UserIcon size={16} /> : <LogIn size={16} />}
              {!collapsed && (
                <span className="mosa-sidebar__item-label">
                  {user ? t('Profile & Credibility', 'Профиль и рейтинг') : dict.topbar.signIn}
                </span>
              )}
            </span>
            {!collapsed && user && (
              <CredibilityBadge score={user.credibilityScore} showMax={false} />
            )}
          </button>

          <button
            type="button"
            className="mosa-sidebar__item"
            onClick={() => {
              onCloseMobile();
              onOpenLocationModal();
            }}
            title={t('My Moscow Location', 'Моё метро')}
          >
            <span className="mosa-sidebar__item-left">
              <MapPin size={16} />
              {!collapsed && (
                <span className="mosa-sidebar__item-label">
                  {t('My Moscow Location', 'Моё метро')}
                </span>
              )}
            </span>
          </button>

          {canInstallPwa && onInstallPwa && (
            <button
              type="button"
              className="mosa-sidebar__item"
              onClick={() => {
                onCloseMobile();
                onInstallPwa();
              }}
            >
              <span className="mosa-sidebar__item-left">
                <Download size={16} />
                {!collapsed && (
                  <span className="mosa-sidebar__item-label">
                    {t('Install MOSA App', 'Установить MOSA')}
                  </span>
                )}
              </span>
            </button>
          )}

          <button
            type="button"
            className="mosa-sidebar__item"
            onClick={() => {
              onCloseMobile();
              onOpenAdvertise();
            }}
            title={dict.nav.advertise}
          >
            <span className="mosa-sidebar__item-left">
              <Megaphone size={16} />
              {!collapsed && <span className="mosa-sidebar__item-label">{dict.nav.advertise}</span>}
            </span>
            {!collapsed && (
              <Badge variant="new" size="sm">
                {dict.nav.newBadge}
              </Badge>
            )}
          </button>
        </div>

        {/* 6 Marketplaces */}
        <div className="mosa-sidebar__section">
          {!collapsed && <div className="mosa-sidebar__heading">{dict.nav.marketplacesLabel}</div>}
          {MARKETPLACES_META.map((mp) => {
            const palette = MARKETPLACE_THEMES[mp.slug];
            const active = isActive(mp.route);
            const countVal = counts?.[mp.slug];
            return (
              <button
                key={mp.slug}
                type="button"
                className={`mosa-sidebar__item ${active ? 'mosa-sidebar__item--active' : ''}`}
                onClick={() => go(mp.route)}
                title={t(mp.shortName, mp.shortNameRu)}
              >
                <span className="mosa-sidebar__item-left">
                  <span
                    className="mosa-sidebar__dot"
                    style={{ backgroundColor: palette.accentHex }}
                    aria-hidden="true"
                  />
                  {!collapsed && (
                    <span className="mosa-sidebar__item-label">
                      {t(mp.shortName, mp.shortNameRu)}
                    </span>
                  )}
                </span>

                {!collapsed && (
                  <span className="mosa-sidebar__item-right">
                    {mp.isNew && !active && (
                      <Badge variant="new" size="sm">
                        {dict.nav.newBadge}
                      </Badge>
                    )}
                    {typeof countVal === 'number' && (
                      <span className="mosa-sidebar__count tabular-nums">{countVal}</span>
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Discover By */}
        <div className="mosa-sidebar__section">
          {!collapsed && <div className="mosa-sidebar__heading">{dict.nav.discoverByLabel}</div>}
          {LOCATION_HUBS.map((hub) => {
            const active = isActive(hub.route);
            return (
              <button
                key={hub.slug}
                type="button"
                className={`mosa-sidebar__item ${active ? 'mosa-sidebar__item--active' : ''}`}
                onClick={() => go(hub.route)}
                title={t(hub.name, hub.nameRu)}
              >
                <span className="mosa-sidebar__item-left">
                  <MapPin size={15} />
                  {!collapsed && (
                    <span className="mosa-sidebar__item-label">
                      {hub.slug === 'rudn'
                        ? t('RUDN Campus', 'Кампус РУДН')
                        : hub.slug === 'belyaevo'
                          ? t('Belyaevo', 'Беляево')
                          : t('Moscow', 'Москва')}
                    </span>
                  )}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            className={`mosa-sidebar__item ${isActive('/communities') ? 'mosa-sidebar__item--active' : ''}`}
            onClick={() => go('/communities')}
            title={dict.nav.communitiesLabel}
          >
            <span className="mosa-sidebar__item-left">
              <Users size={15} />
              {!collapsed && (
                <span className="mosa-sidebar__item-label">{dict.nav.communitiesLabel}</span>
              )}
            </span>
          </button>

          <button
            type="button"
            className={`mosa-sidebar__item ${isActive('/intentions') ? 'mosa-sidebar__item--active' : ''}`}
            onClick={() => go('/intentions')}
            title={dict.nav.intentionsLabel}
          >
            <span className="mosa-sidebar__item-left">
              <Compass size={15} />
              {!collapsed && (
                <span className="mosa-sidebar__item-label">{dict.nav.intentionsLabel}</span>
              )}
            </span>
          </button>
        </div>

        {/* Portals */}
        <div className="mosa-sidebar__section">
          {!collapsed && <div className="mosa-sidebar__heading">{dict.nav.portalsLabel}</div>}
          <button
            type="button"
            className={`mosa-sidebar__item ${isActive('/seller') ? 'mosa-sidebar__item--active' : ''}`}
            onClick={() => go('/seller')}
            title={dict.nav.sellerStudio}
          >
            <span className="mosa-sidebar__item-left">
              <Store size={15} />
              {!collapsed && (
                <span className="mosa-sidebar__item-label">{dict.nav.sellerStudio}</span>
              )}
            </span>
            {!collapsed && <Sparkles size={12} className="mosa-muted" />}
          </button>

          <button
            type="button"
            className={`mosa-sidebar__item ${isActive('/admin') ? 'mosa-sidebar__item--active' : ''}`}
            onClick={() => go('/admin')}
            title={dict.nav.adminConsole}
          >
            <span className="mosa-sidebar__item-left">
              <Shield size={15} />
              {!collapsed && (
                <span className="mosa-sidebar__item-label">{dict.nav.adminConsole}</span>
              )}
            </span>
            {!collapsed && <Grid size={12} className="mosa-muted" />}
          </button>
        </div>
      </aside>
    </>
  );
}
