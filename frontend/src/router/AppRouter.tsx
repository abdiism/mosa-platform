import React from 'react';
import type { ListingItem } from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Button, EmptyState } from '@ui/index.ts';
import { HomePage } from '@pages/home/HomePage.tsx';
import { BeautyPage } from '@pages/marketplaces/beauty/BeautyPage.tsx';
import { FoodPage } from '@pages/marketplaces/food/FoodPage.tsx';
import { ShopPage } from '@pages/marketplaces/shop/ShopPage.tsx';
import { ServicesPage } from '@pages/marketplaces/services/ServicesPage.tsx';
import { EventsPage } from '@pages/marketplaces/events/EventsPage.tsx';
import { LivingPage } from '@pages/marketplaces/living/LivingPage.tsx';
import { CommunityStorefrontPage } from '@pages/community/CommunityStorefrontPage.tsx';
import { LocationHubPage } from '@pages/location/LocationHubPage.tsx';
import { IntentionPage } from '@pages/intentions/IntentionPage.tsx';
import { AllListingsPage } from '@pages/all-listings/AllListingsPage.tsx';
import { SavedAndBookingsPage } from '@pages/saved/SavedAndBookingsPage.tsx';
import { ProfilePage } from '@pages/profile/ProfilePage.tsx';
import { SellerDashboardPage } from '@pages/seller-dashboard/SellerDashboardPage.tsx';
import { AdminDashboardPage } from '@pages/admin-dashboard/AdminDashboardPage.tsx';
import { PartnersPage } from '@pages/partners/PartnersPage.tsx';
import type { ResolvedRoute } from './route-registry.ts';

interface AppRouterProps {
  route: ResolvedRoute;
  navigate: (path: string) => void;
  onOpenListing: (listing: ListingItem) => void;
}

export const AppRouter: React.FC<AppRouterProps> = ({
  route,
  navigate,
  onOpenListing,
}) => {
  const { t } = useI18n();

  switch (route.id) {
    case 'home':
      return <HomePage navigate={navigate} onOpenListing={onOpenListing} />;

    case 'marketplace': {
      const common = {
        initialSubcategory: route.subcategory,
        initialCategoryGroup: route.categoryGroup,
        navigate,
        onOpenListing,
      };
      switch (route.marketplaceSlug) {
        case 'beauty':
          return <BeautyPage {...common} />;
        case 'food':
          return <FoodPage {...common} />;
        case 'shop':
          return <ShopPage {...common} />;
        case 'services':
          return <ServicesPage {...common} />;
        case 'events':
          return <EventsPage {...common} />;
        case 'living':
          return <LivingPage {...common} />;
        default:
          return <HomePage navigate={navigate} onOpenListing={onOpenListing} />;
      }
    }

    case 'location':
      return (
        <LocationHubPage
          hubSlug={route.locationSlug ?? 'rudn'}
          navigate={navigate}
          onOpenListing={onOpenListing}
        />
      );

    case 'community':
      return (
        <CommunityStorefrontPage
          initialSlug={route.communitySlug}
          navigate={navigate}
          onOpenListing={onOpenListing}
        />
      );

    case 'intentions':
      return (
        <IntentionPage
          initialSlug={route.intentionSlug}
          navigate={navigate}
          onOpenListing={onOpenListing}
        />
      );

    case 'all-listings':
      return <AllListingsPage navigate={navigate} onOpenListing={onOpenListing} />;

    case 'saved':
      return (
        <SavedAndBookingsPage navigate={navigate} onOpenListing={onOpenListing} />
      );

    case 'profile':
      return <ProfilePage navigate={navigate} />;

    case 'seller':
      return (
        <SellerDashboardPage navigate={navigate} onOpenListing={onOpenListing} />
      );

    case 'admin':
      return (
        <AdminDashboardPage navigate={navigate} onOpenListing={onOpenListing} />
      );

    case 'advertise':
      return <PartnersPage />;

    case 'not-found':
    default:
      return (
        <EmptyState
          title={t('Page not found', 'Страница не найдена')}
          description={t(
            `No MOSA route matches "${route.pathname}".`,
            `Маршрут «${route.pathname}» не найден.`,
          )}
          action={
            <Button variant="primary" onClick={() => navigate('/')}>
              {t('Back to MOSA Home', 'На главную MOSA')}
            </Button>
          }
        />
      );
  }
};
