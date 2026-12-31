import type { MarketplacePageConfig } from '../_shared/MarketplaceScaffold.tsx';

export const beautyConfig: MarketplacePageConfig = {
  slug: 'beauty',
  curatedNoteEn:
    'Looking for dorm-friendly braiding, quick fade barbers, or authentic hair oils near Miklukho-Maklaya? Filter by hair, beauty, or product.',
  curatedNoteRu:
    'Ищете брейдинг в общежитии, барбера или уход за волосами рядом с Миклухо-Маклая? Выбирайте категорию или фильтр ниже.',
  quickChips: [
    {
      id: 'mobile-braiders',
      label: 'Mobile Braiders',
      labelRu: 'Брейдеры с выездом',
      filter: { subcategory: 'African braiding' },
    },
    {
      id: 'walk-in-barbers',
      label: 'Walk-in Barbers',
      labelRu: 'Мужские барберы',
      filter: { subcategory: "Men's haircuts" },
    },
    {
      id: 'wigs-care',
      label: 'Wigs & Care',
      labelRu: 'Парики и уход',
      filter: { subcategory: 'Wigs' },
    },
    {
      id: 'nails-makeup',
      label: 'Nails & Makeup',
      labelRu: 'Маникюр и макияж',
      filter: { categoryGroup: 'beauty' },
    },
  ],
};
