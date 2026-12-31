import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  Download,
  Globe,
  LogOut,
  MapPin,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  Store,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { MARKETPLACES_META } from '@mosa/shared';
import { useTheme } from '@themes/index.ts';
import { LANGUAGE_OPTIONS, useI18n } from '@i18n/index.ts';
import { Badge, Button, CredibilityBadge } from '@ui/index.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import { useUserLocation } from '@modules/location/LocationContext.tsx';
import './shell.css';

export interface TopBarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenCommandPalette: () => void;
  onOpenLocationModal: () => void;
  sidebarCollapsed: boolean;
  onToggleSidebarCollapse: () => void;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
}

export function TopBar({
  currentPath,
  onNavigate,
  onOpenCommandPalette,
  onOpenLocationModal,
  sidebarCollapsed,
  onToggleSidebarCollapse,
  mobileMenuOpen,
  onToggleMobileMenu,
  canInstallPwa,
  onInstallPwa,
}: TopBarProps) {
  const { mode, toggleMode } = useTheme();
  const { lang, setLang, dict, t } = useI18n();
  const { user, savedIds, openAuthModal, logout } = useAuth();
  const { activeStation, userLocation } = useUserLocation();

  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const accountWrapRef = useRef<HTMLDivElement>(null);
  const langWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (accountWrapRef.current && !accountWrapRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
      if (langWrapRef.current && !langWrapRef.current.contains(event.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLinkClick = (event: React.MouseEvent, path: string) => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      onNavigate(path);
    }
  };

  const currentLangOption =
    LANGUAGE_OPTIONS.find((item) => item.code === lang) ?? LANGUAGE_OPTIONS[0];

  const stationShort =
    activeStation.id === 'rudn-udn'
      ? 'RUDN'
      : lang === 'ru'
        ? activeStation.nameRu.split(' ')[0]
        : activeStation.name.split(' ')[0];

  return (
    <header className="mosa-topbar">
      <div className="mosa-topbar__left">
        <button
          type="button"
          className="mosa-topbar__icon-btn mosa-topbar__collapse-btn"
          onClick={onToggleSidebarCollapse}
          aria-label={sidebarCollapsed ? dict.nav.expandSidebar : dict.nav.collapseSidebar}
          title={sidebarCollapsed ? dict.nav.expandSidebar : dict.nav.collapseSidebar}
        >
          {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>

        <a
          href="/"
          className="mosa-brand-link"
          onClick={(e) => handleLinkClick(e, '/')}
        >
          <span className="mosa-brand-mark" aria-hidden="true">
            <span className="mosa-brand-mark__sq" />
            <span className="mosa-brand-mark__sq mosa-brand-mark__sq--accent" />
            <span className="mosa-brand-mark__sq" />
            <span className="mosa-brand-mark__sq" />
          </span>
          <span className="mosa-brand-name">{dict.brand.name}</span>
          <Badge variant="yellow" size="sm" className="mosa-topbar__brand-badge">
            {dict.brand.badge}
          </Badge>
        </a>

        <nav className="mosa-topbar__quick-nav" aria-label="Quick marketplaces">
          <a
            href="/"
            className={`mosa-topbar__nav-link ${currentPath === '/' ? 'mosa-topbar__nav-link--active' : ''}`}
            onClick={(e) => handleLinkClick(e, '/')}
          >
            {dict.nav.home}
          </a>
          {MARKETPLACES_META.map((mp) => {
            const active = currentPath === mp.route || currentPath.startsWith(`${mp.route}/`);
            return (
              <a
                key={mp.slug}
                href={mp.route}
                className={`mosa-topbar__nav-link ${active ? 'mosa-topbar__nav-link--active' : ''}`}
                onClick={(e) => handleLinkClick(e, mp.route)}
              >
                {t(mp.shortName, mp.shortNameRu)}
              </a>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        className="mosa-topbar__search-trigger"
        onClick={onOpenCommandPalette}
        aria-label={dict.topbar.searchPlaceholder}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
          <Search size={14} />
          <span className="mosa-topbar__search-text" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {dict.topbar.searchPlaceholder}
          </span>
        </span>
        <kbd className="mosa-topbar__kbd">{dict.topbar.searchShortcut}</kbd>
      </button>

      <div className="mosa-topbar__right">
        {canInstallPwa && onInstallPwa && (
          <button
            type="button"
            className="mosa-topbar__pill mosa-topbar__install-pill"
            onClick={onInstallPwa}
            title={t('Install MOSA app', 'Установить приложение MOSA')}
          >
            <Download size={13} />
            <span className="mosa-topbar__hide-sm">App</span>
          </button>
        )}

        <button
          type="button"
          className="mosa-topbar__pill mosa-topbar__location-pill"
          onClick={onOpenLocationModal}
          title={dict.topbar.locationLabel}
        >
          <span className="mosa-live-dot" aria-hidden="true" />
          <MapPin size={12} />
          <span>{stationShort}</span>
          {userLocation.source === 'gps' && (
            <span style={{ fontSize: 10.5, opacity: 0.72 }}>
              {userLocation.distanceToStationKm}km
            </span>
          )}
        </button>

        {/* 6-Language Picker */}
        <div className="mosa-account-wrap" ref={langWrapRef}>
          <button
            type="button"
            className="mosa-topbar__pill"
            onClick={() => setLangMenuOpen((prev) => !prev)}
            aria-label={dict.topbar.switchLang}
            aria-expanded={langMenuOpen}
            title={dict.topbar.switchLang}
          >
            <Globe size={13} />
            <span>{currentLangOption.short}</span>
          </button>

          {langMenuOpen && (
            <div className="mosa-account-menu mosa-lang-menu" role="menu">
              <div className="mosa-account-menu__header">
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                  {dict.topbar.switchLang}
                </div>
              </div>
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  className="mosa-account-menu__item"
                  style={{
                    fontWeight: opt.code === lang ? 700 : 500,
                    backgroundColor: opt.code === lang ? 'var(--bg-surface-subtle)' : undefined,
                  }}
                  onClick={() => {
                    setLang(opt.code);
                    setLangMenuOpen(false);
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <span>{opt.flag}</span>
                    <span>{opt.nativeLabel}</span>
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--text-subtle)' }}>{opt.short}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className="mosa-topbar__icon-btn"
          onClick={toggleMode}
          aria-label={mode === 'light' ? dict.topbar.darkMode : dict.topbar.lightMode}
          title={mode === 'light' ? dict.topbar.darkMode : dict.topbar.lightMode}
        >
          {mode === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </button>

        {/* Mobile Hamburger Button (right side, clean app topbar) */}
        <button
          type="button"
          className="mosa-topbar__icon-btn mosa-topbar__mobile-menu-btn"
          onClick={onToggleMobileMenu}
          aria-label={mobileMenuOpen ? dict.nav.closeMenu : dict.nav.openMenu}
        >
          {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
        </button>

        {/* Desktop Account Menu (hidden on mobile <= 900px where Bottom Dock + Hamburger Menu serve Profile cleanly) */}
        {!user ? (
          <Button
            variant="primary"
            size="sm"
            className="mosa-topbar__sign-in-btn"
            onClick={() => openAuthModal('login')}
          >
            {dict.topbar.signIn}
          </Button>
        ) : (
          <div className="mosa-account-wrap mosa-topbar__desktop-account" ref={accountWrapRef}>
            <button
              type="button"
              className="mosa-topbar__pill"
              onClick={() => setAccountMenuOpen((prev) => !prev)}
              aria-expanded={accountMenuOpen}
            >
              <UserIcon size={13} />
              <span style={{ maxWidth: 108, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user.name.split(' ')[0]}
              </span>
              <CredibilityBadge score={user.credibilityScore} showMax={false} />
              <ChevronDown size={13} />
            </button>

            {accountMenuOpen && (
              <div className="mosa-account-menu" role="menu">
                <div className="mosa-account-menu__header">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {user.name}
                    </div>
                    <CredibilityBadge score={user.credibilityScore} />
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2 }}>
                    {user.email}
                  </div>
                </div>

                <button
                  type="button"
                  className="mosa-account-menu__item"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    onNavigate('/profile');
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <UserIcon size={14} />
                    {t('Profile & Credibility', 'Профиль и рейтинг')}
                  </span>
                </button>

                <button
                  type="button"
                  className="mosa-account-menu__item"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    onNavigate('/saved');
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <Bookmark size={14} />
                    {dict.topbar.saved}
                  </span>
                  <Badge variant="default" size="sm" className="tabular-nums">
                    {savedIds.length}
                  </Badge>
                </button>

                {(user.role === 'seller' || user.role === 'admin') && (
                  <button
                    type="button"
                    className="mosa-account-menu__item"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onNavigate('/seller');
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                      <Store size={14} />
                      {dict.nav.sellerStudio}
                    </span>
                  </button>
                )}

                {user.role === 'admin' && (
                  <button
                    type="button"
                    className="mosa-account-menu__item"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onNavigate('/admin');
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                      <Shield size={14} />
                      {dict.nav.adminConsole}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className="mosa-account-menu__item"
                  style={{ color: 'var(--status-red)' }}
                  onClick={() => {
                    setAccountMenuOpen(false);
                    void logout();
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <LogOut size={14} />
                    {dict.topbar.signOut}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
