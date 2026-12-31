import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ListingItem, LocationHubSlug } from '@mosa/shared';
import { ThemeProvider } from '@themes/index.ts';
import { I18nProvider, useI18n } from '@i18n/index.ts';
import { ToastProvider } from '@ui/index.ts';
import { AuthProvider } from '@modules/auth/AuthContext.tsx';
import { LocationProvider } from '@modules/location/LocationContext.tsx';
import { ListingDetailModal } from '@modules/listings/ListingDetailModal.tsx';
import { PlatformShell } from '@layouts/index.ts';
import { api, type ListingCountsResponse } from '@services/api-client.ts';
import { AppRouter } from './router/AppRouter.tsx';
import { resolveRoute } from './router/route-registry.ts';

function getBrowserUrl(): string {
  if (typeof window === 'undefined') return '/';
  return `${window.location.pathname}${window.location.search}`;
}

function MosaShellContainer() {
  const { lang } = useI18n();
  const [currentUrl, setCurrentUrl] = useState<string>(getBrowserUrl);
  const [activeLocationHub, setActiveLocationHub] = useState<LocationHubSlug>('rudn');
  const [counts, setCounts] = useState<ListingCountsResponse | null>(null);
  const [selectedListing, setSelectedListing] = useState<ListingItem | null>(null);

  const route = useMemo(() => resolveRoute(currentUrl), [currentUrl]);

  useEffect(() => {
    if (route.locationSlug) {
      setActiveLocationHub(route.locationSlug);
    }
  }, [route.locationSlug]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = lang === 'ru' ? route.titleRu : route.titleEn;
    }
  }, [lang, route.titleEn, route.titleRu]);

  useEffect(() => {
    let active = true;
    api.listings
      .counts()
      .then((res) => {
        if (active) setCounts(res);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [route.pathname]);

  const navigate = useCallback((nextPath: string) => {
    const normalized = nextPath.startsWith('/') ? nextPath : `/${nextPath}`;
    if (typeof window !== 'undefined') {
      const current = `${window.location.pathname}${window.location.search}`;
      if (current !== normalized) {
        window.history.pushState({}, '', normalized);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setCurrentUrl(normalized);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentUrl(getBrowserUrl());
    };

    const handleInternalAnchorClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href') ?? '';
      if (!rawHref.startsWith('/') || rawHref.startsWith('//')) return;

      event.preventDefault();
      navigate(rawHref);
    };

    window.addEventListener('popstate', handlePopState);
    document.addEventListener('click', handleInternalAnchorClick);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('click', handleInternalAnchorClick);
    };
  }, [navigate]);

  return (
    <PlatformShell
      currentPath={route.pathname}
      onNavigate={navigate}
      activeMarketplace={route.activeMarketplace}
      activeLocationHub={activeLocationHub}
      onLocationChange={setActiveLocationHub}
      onOpenListing={(listing) => setSelectedListing(listing)}
      counts={counts?.byMarketplace}
      totalListingsCount={counts?.total}
    >
      <AppRouter
        route={route}
        navigate={navigate}
        onOpenListing={(listing) => setSelectedListing(listing)}
      />

      <ListingDetailModal
        listing={selectedListing}
        open={Boolean(selectedListing)}
        onClose={() => setSelectedListing(null)}
      />
    </PlatformShell>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <ToastProvider>
          <AuthProvider>
            <LocationProvider>
              <MosaShellContainer />
            </LocationProvider>
          </AuthProvider>
        </ToastProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

export default App;
