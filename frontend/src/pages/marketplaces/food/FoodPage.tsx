import React from 'react';
import type { ListingItem } from '@mosa/shared';
import { MarketplaceScaffold } from '../_shared/MarketplaceScaffold.tsx';
import { foodConfig } from './food.config.ts';

interface FoodPageProps {
  initialSubcategory?: string;
  initialCategoryGroup?: string;
  navigate: (path: string) => void;
  onOpenListing?: (listing: ListingItem) => void;
}

export const FoodPage: React.FC<FoodPageProps> = ({
  initialSubcategory,
  initialCategoryGroup,
  navigate,
  onOpenListing,
}) => (
  <MarketplaceScaffold
    config={foodConfig}
    initialSubcategory={initialSubcategory}
    initialCategoryGroup={initialCategoryGroup}
    navigate={navigate}
    onOpenListing={onOpenListing}
  />
);
