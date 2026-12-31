import React from 'react';
import type { ListingItem } from '@mosa/shared';
import { MarketplaceScaffold } from '../_shared/MarketplaceScaffold.tsx';
import { livingConfig } from './living.config.ts';

interface LivingPageProps {
  initialSubcategory?: string;
  initialCategoryGroup?: string;
  navigate: (path: string) => void;
  onOpenListing?: (listing: ListingItem) => void;
}

export const LivingPage: React.FC<LivingPageProps> = ({
  initialSubcategory,
  initialCategoryGroup,
  navigate,
  onOpenListing,
}) => (
  <MarketplaceScaffold
    config={livingConfig}
    initialSubcategory={initialSubcategory}
    initialCategoryGroup={initialCategoryGroup}
    navigate={navigate}
    onOpenListing={onOpenListing}
  />
);
