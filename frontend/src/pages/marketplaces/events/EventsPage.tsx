import React from 'react';
import type { ListingItem } from '@mosa/shared';
import { MarketplaceScaffold } from '../_shared/MarketplaceScaffold.tsx';
import { eventsConfig } from './events.config.ts';

interface EventsPageProps {
  initialSubcategory?: string;
  initialCategoryGroup?: string;
  navigate: (path: string) => void;
  onOpenListing?: (listing: ListingItem) => void;
}

export const EventsPage: React.FC<EventsPageProps> = ({
  initialSubcategory,
  initialCategoryGroup,
  navigate,
  onOpenListing,
}) => (
  <MarketplaceScaffold
    config={eventsConfig}
    initialSubcategory={initialSubcategory}
    initialCategoryGroup={initialCategoryGroup}
    navigate={navigate}
    onOpenListing={onOpenListing}
  />
);
