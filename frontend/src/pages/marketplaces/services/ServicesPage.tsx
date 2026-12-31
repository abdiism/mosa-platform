import React from 'react';
import type { ListingItem } from '@mosa/shared';
import { MarketplaceScaffold } from '../_shared/MarketplaceScaffold.tsx';
import { servicesConfig } from './services.config.ts';

interface ServicesPageProps {
  initialSubcategory?: string;
  initialCategoryGroup?: string;
  navigate: (path: string) => void;
  onOpenListing?: (listing: ListingItem) => void;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  initialSubcategory,
  initialCategoryGroup,
  navigate,
  onOpenListing,
}) => (
  <MarketplaceScaffold
    config={servicesConfig}
    initialSubcategory={initialSubcategory}
    initialCategoryGroup={initialCategoryGroup}
    navigate={navigate}
    onOpenListing={onOpenListing}
  />
);
