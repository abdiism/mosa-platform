import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Compass, MapPin, Sparkles, Store } from 'lucide-react';
import {
  COMMUNITY_STOREFRONTS,
  CUSTOMER_INTENTIONS,
  LOCATION_HUBS,
  MARKETPLACES_META,
  type AdSlot,
  type ListingItem,
  type LocationHubSlug,
  type MarketplaceSlug,
} from '@mosa/shared';
import { api } from '@services/api-client.ts';
import { getMarketplaceThemeVars, useTheme } from '@themes/index.ts';
import { useI18n } from '@i18n/index.ts';
import { CommandPalette, type CommandPaletteSection } from '@ui/index.ts';
import { AuthModal } from '@modules/auth/AuthModal.tsx';
import { PartnerModal } from '@modules/partners/PartnerModal.tsx';
import { LocationModal } from '@modules/location/LocationModal.tsx';
import { useUserLocation } from '@modules/location/LocationContext.tsx';
import { ListingDetailModal } from '@modules/listings/ListingDetailModal.tsx';
import { TopBar } from './TopBar.tsx';
import { SidebarNav } from './SidebarNav.tsx';
import { PartnerRail } from './PartnerRail.tsx';
import { MobileBottomDock } from './MobileBottomDock.tsx';
import './shell.css';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PlatformShellProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  activeMarketplace?: MarketplaceSlug | 'home';
  activeLocationHub?: LocationHubSlug;
  onLocationChange?: (hub: LocationHubSlug) => void;
  onOpenListing?: (listing: ListingItem) => void;
  counts?: Record<MarketplaceSlug, number>;
  totalListingsCount?: number;
  children: ReactNode;
}

export function PlatformShell({
  currentPath,
  onNavigate,
  activeMarketplace = 'home',
  onLocationChange,
  onOpenListing,
  counts: controlledCounts,
  totalListingsCount: controlledTotalCount,
  children,
}: PlatformShellProps) {
  const { mode } = useTheme();
  const { dict, t } = useI18n();
  const { setLocationModalOpen } = useUserLocation();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [adSlots, setAdSlots] = useState<AdSlot[]>([]);
  const [counts, setCounts] = useState<Record<MarketplaceSlug, number> | undefined>(controlledCounts);
  const [totalCount, setTotalCount] = useState<number | undefined>(controlledTotalCount);

  const [advertiseOpen, setAdvertiseOpen] = useState(false);
  const [selectedSlotKey, setSelectedSlotKey] = useState<string | undefined>(undefined);

  // Command palette state
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdLoading, setCmdLoading] = useState(false);
  const [liveListings, setLiveListings] = useState<ListingItem[]>([]);
  const [fallbackListing, setFallbackListing] = useState<ListingItem | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleLocationChange = (hub: LocationHubSlug) => {
    onLocationChange?.(hub);
  };

  const loadAdSlots = useCallback(async () => {
    try {
      const scope = activeMarketplace === 'home' ? undefined : activeMarketplace;
      const slots = await api.ads.listSlots(scope);
      setAdSlots(slots);
    } catch {
      setAdSlots([]);
    }
  }, [activeMarketplace]);

  useEffect(() => {
    void loadAdSlots();
  }, [loadAdSlots]);

  useEffect(() => {
    if (controlledCounts) {
      setCounts(controlledCounts);
      setTotalCount(controlledTotalCount);
      return;
    }

    let cancelled = false;
    void api.listings
      .counts()
      .then((res) => {
        if (!cancelled) {
          setCounts(res.byMarketplace);
          setTotalCount(res.total);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [controlledCounts, controlledTotalCount]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Debounced live listing search for CommandPalette
  useEffect(() => {
    if (!cmdOpen) return;
    const trimmed = cmdQuery.trim();
    if (trimmed.length < 2) {
      setLiveListings([]);
      setCmdLoading(false);
      return;
    }

    let cancelled = false;
    setCmdLoading(true);
    const timer = window.setTimeout(() => {
      void api.listings
        .list({ q: trimmed, limit: 6 })
        .then((items) => {
          if (!cancelled) {
            setLiveListings(items);
          }
        })
        .catch(() => {
          if (!cancelled) setLiveListings([]);
        })
        .finally(() => {
          if (!cancelled) setCmdLoading(false);
        });
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cmdOpen, cmdQuery]);

  const handleOpenAdvertise = useCallback((slotKey?: string) => {
    setSelectedSlotKey(slotKey);
    setAdvertiseOpen(true);
  }, []);

  const staticSections = useMemo<CommandPaletteSection[]>(
    () => [
      {
        id: 'marketplaces',
        title: dict.commandPalette.groupMarketplaces,
        items: MARKETPLACES_META.map((mp) => ({
          id: `mp-${mp.slug}`,
          label: t(mp.name, mp.nameRu),
          subtitle: t(mp.tagline, mp.taglineRu),
          badge: mp.indexCode,
          icon: <Store size={14} />,
          keywords: [mp.slug, mp.name, mp.nameRu, ...mp.columns.flatMap((c) => c.items)],
          onSelect: () => onNavigate(mp.route),
        })),
      },
      {
        id: 'intentions',
        title: dict.commandPalette.groupIntentions,
        items: CUSTOMER_INTENTIONS.map((intent) => ({
          id: `intent-${intent.slug}`,
          label: t(intent.label, intent.labelRu),
          subtitle: t(intent.relatedLabel, intent.relatedLabelRu),
          icon: <span>{intent.emoji}</span>,
          keywords: [intent.slug, intent.relatedLabel, intent.relatedLabelRu],
          onSelect: () => onNavigate(`/intentions?selected=${intent.slug}`),
        })),
      },
      {
        id: 'communities',
        title: dict.commandPalette.groupCommunities,
        items: COMMUNITY_STOREFRONTS.map((community) => ({
          id: `comm-${community.slug}`,
          label: t(community.name, community.nameRu),
          subtitle: t(community.tagline, community.taglineRu),
          badge: community.regionLabel,
          icon: <span>{community.flag}</span>,
          keywords: [community.slug, community.regionLabel, community.name, community.nameRu],
          onSelect: () => onNavigate(`/communities?selected=${community.slug}`),
        })),
      },
      {
        id: 'locations',
        title: dict.commandPalette.groupLocations,
        items: LOCATION_HUBS.map((hub) => ({
          id: `hub-${hub.slug}`,
          label: t(hub.name, hub.nameRu),
          subtitle: hub.zones.join(' · '),
          icon: <MapPin size={14} />,
          keywords: [hub.slug, ...hub.zones],
          onSelect: () => {
            handleLocationChange(hub.slug);
            onNavigate(hub.route);
          },
        })),
      },
      {
        id: 'quick-actions',
        title: dict.commandPalette.groupQuickActions,
        items: [
          {
            id: 'qa-all',
            label: dict.nav.allListings,
            icon: <Compass size={14} />,
            onSelect: () => onNavigate('/listings'),
          },
          {
            id: 'qa-seller',
            label: dict.nav.sellerStudio,
            icon: <Sparkles size={14} />,
            onSelect: () => onNavigate('/seller'),
          },
          {
            id: 'qa-advertise',
            label: dict.nav.advertise,
            icon: <Sparkles size={14} />,
            onSelect: () => onNavigate('/partners'),
          },
        ],
      },
    ],
    [dict, t, onNavigate, handleOpenAdvertise],
  );

  const liveResultsSection = useMemo<CommandPaletteSection | null>(() => {
    if (liveListings.length === 0) return null;
    return {
      id: 'live-listings',
      title: dict.commandPalette.groupListings,
      items: liveListings.map((listing) => ({
        id: `listing-${listing.id}`,
        label: t(listing.title, listing.titleRu),
        subtitle: `${listing.sellerName} · ${listing.locationZone}`,
        badge: listing.priceRub > 0 ? `${listing.priceRub} ₽` : undefined,
        icon: <Sparkles size={14} />,
        onSelect: () => {
          if (onOpenListing) {
            onOpenListing(listing);
          } else {
            setFallbackListing(listing);
          }
        },
      })),
    };
  }, [liveListings, dict.commandPalette.groupListings, t, onOpenListing]);

  const themeVars = getMarketplaceThemeVars(activeMarketplace, mode);

  return (
    <div className="mosa-shell-frame" style={themeVars}>
      <TopBar
        currentPath={currentPath}
        onNavigate={onNavigate}
        onOpenCommandPalette={() => setCmdOpen(true)}
        onOpenLocationModal={() => setLocationModalOpen(true)}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebarCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
        canInstallPwa={Boolean(installPrompt)}
        onInstallPwa={() => void handleInstallPwa()}
      />

      <div
        className={`mosa-shell-body ${sidebarCollapsed ? 'mosa-shell-body--collapsed' : ''}`}
      >
        <SidebarNav
          currentPath={currentPath}
          onNavigate={onNavigate}
          onOpenAdvertise={() => handleOpenAdvertise()}
          onOpenLocationModal={() => setLocationModalOpen(true)}
          canInstallPwa={Boolean(installPrompt)}
          onInstallPwa={() => void handleInstallPwa()}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          counts={counts}
          totalListingsCount={totalCount}
        />

        <main className="mosa-shell-main">{children}</main>

        <PartnerRail slots={adSlots} onOpenPartnerModal={handleOpenAdvertise} />
      </div>

      <MobileBottomDock
        currentPath={currentPath}
        onNavigate={onNavigate}
        onOpenSearch={() => setCmdOpen(true)}
      />

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        query={cmdQuery}
        onQueryChange={setCmdQuery}
        sections={staticSections}
        liveResultsSection={liveResultsSection}
        loading={cmdLoading}
        placeholder={dict.commandPalette.placeholder}
        emptyText={dict.commandPalette.emptyText}
        footerHint={dict.commandPalette.footerHint}
      />

      <AuthModal />

      <LocationModal />

      <PartnerModal
        open={advertiseOpen}
        onClose={() => setAdvertiseOpen(false)}
        initialSlotKey={selectedSlotKey}
        slots={adSlots}
        onSubmitted={() => void loadAdSlots()}
      />

      <ListingDetailModal
        listing={fallbackListing}
        open={Boolean(fallbackListing)}
        onClose={() => setFallbackListing(null)}
      />
    </div>
  );
}
