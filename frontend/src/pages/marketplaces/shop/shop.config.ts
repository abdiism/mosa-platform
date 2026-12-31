import type { MarketplacePageConfig } from '../_shared/MarketplaceScaffold.tsx';

export const shopConfig: MarketplacePageConfig = {
  slug: 'shop',
  curatedNoteEn:
    'Custom Ankara & cultural outfits, jewelry, gifts, plus verified student second-hand gear & winter coats before you move.',
  curatedNoteRu:
    'Пошив из анкары, традиционная одежда, подарки и студенческий ресейл вещей для общежития и зимы.',
  quickChips: [
    {
      id: 'custom-tailoring',
      label: 'Custom Tailoring',
      labelRu: 'Индивидуальный пошив',
      filter: { subcategory: 'Custom tailoring' },
    },
    {
      id: 'dorm-resale',
      label: 'Dorm Resale',
      labelRu: 'Товары для общежития',
      filter: { subcategory: 'Dorm essentials' },
    },
    {
      id: 'ankara-outfits',
      label: 'Ankara & Traditional',
      labelRu: 'Традиционная одежда',
      filter: { categoryGroup: 'fashion' },
    },
    {
      id: 'winter-electronics',
      label: 'Second-hand Deals',
      labelRu: 'Ресейл и Б/У',
      filter: { categoryGroup: 'second-hand' },
    },
  ],
};
