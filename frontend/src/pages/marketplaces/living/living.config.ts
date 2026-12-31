import type { MarketplacePageConfig } from '../_shared/MarketplaceScaffold.tsx';

export const livingConfig: MarketplacePageConfig = {
  slug: 'living',
  curatedNoteEn:
    'Trusted airport pickups, dorm starter packages, everyday Russian help at clinics/banks, roommate matching, and group buys.',
  curatedNoteRu:
    'Надёжный трансфер из аэропорта, наборы для общежития, помощь с русским в банках и поликлиниках, поиск соседей и совместные покупки.',
  quickChips: [
    {
      id: 'airport-transfer',
      label: 'Airport Transfer',
      labelRu: 'Трансфер из аэропорта',
      filter: { subcategory: 'Airport pickup arrangements' },
    },
    {
      id: 'dorm-starter-kit',
      label: 'Dorm Starter Kit',
      labelRu: 'Набор для общежития',
      filter: { subcategory: 'Dormitory starter packages' },
    },
    {
      id: 'russian-help',
      label: 'Russian Assistance',
      labelRu: 'Помощь с русским',
      filter: { subcategory: 'Everyday Russian-language assistance' },
    },
    {
      id: 'roommates-group-buy',
      label: 'Roommates & Group Buy',
      labelRu: 'Соседи и закупки',
      filter: { categoryGroup: 'community-ops' },
    },
  ],
};
