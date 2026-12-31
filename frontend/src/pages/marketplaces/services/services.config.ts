import type { MarketplacePageConfig } from '../_shared/MarketplaceScaffold.tsx';

export const servicesConfig: MarketplacePageConfig = {
  slug: 'services',
  curatedNoteEn:
    'Hire multilingual peers for Russian/Arabic/French tutoring, graduation photography, web builds, translation, and fast laptop repair.',
  curatedNoteRu:
    'Репетиторы по русскому, арабскому и французскому, фотографы на выпускной, веб-разработка, переводы и ремонт техники.',
  quickChips: [
    {
      id: 'multilingual-help',
      label: 'English/French/Arabic',
      labelRu: 'Англ / Франц / Араб',
      filter: { language: 'English' },
    },
    {
      id: 'same-day-repair',
      label: 'Same-day Repair',
      labelRu: 'Быстрый ремонт',
      filter: { subcategory: 'Phone repair' },
    },
    {
      id: 'photography',
      label: 'Photography',
      labelRu: 'Фотосъёмка',
      filter: { subcategory: 'Photography' },
    },
    {
      id: 'russian-lessons',
      label: 'Russian Lessons',
      labelRu: 'Уроки русского',
      filter: { subcategory: 'Russian lessons' },
    },
  ],
};
