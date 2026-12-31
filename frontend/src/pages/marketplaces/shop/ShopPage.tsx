import React from 'react';
import type { ListingItem } from '@mosa/shared';
import { MarketplaceScaffold } from '../_shared/MarketplaceScaffold.tsx';
import { shopConfig } from './shop.config.ts';

interface ShopPageProps {
  initialSubcategory?: string;
  initialCategoryGroup?: string;
  navigate: (path: string) => void;
  onOpenListing?: (listing: ListingItem) => void;
}

export const ShopPage: React.FC<ShopPageProps> = ({
  initialSubcategory,
  initialCategoryGroup,
  navigate,
  onOpenListing,
}) => (
  <MarketplaceScaffold
    config={shopConfig}
    initialSubcategory={initialSubcategory}
    initialCategoryGroup={initialCategoryGroup}
    navigate={navigate}
    onOpenListing={onOpenListing}
  />
);
