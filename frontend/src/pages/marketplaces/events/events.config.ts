import type { MarketplacePageConfig } from '../_shared/MarketplaceScaffold.tsx';

export const eventsConfig: MarketplacePageConfig = {
  slug: 'events',
  curatedNoteEn:
    'Afrobeats & salsa socials, cultural food nights, language exchanges, and verified DJs, decorators, and graduation hosts.',
  curatedNoteRu:
    'Вечеринки, фестивали, языковые клубы, воркшопы, а также диджеи, декораторы и ведущие мероприятий.',
  quickChips: [
    {
      id: 'this-weekend',
      label: 'This Weekend',
      labelRu: 'На выходных',
      filter: { categoryGroup: 'events' },
    },
    {
      id: 'language-exchanges',
      label: 'Language Exchanges',
      labelRu: 'Языковой обмен',
      filter: { subcategory: 'Language exchanges' },
    },
    {
      id: 'cultural-workshops',
      label: 'Cultural Workshops',
      labelRu: 'Мастер-классы',
      filter: { categoryGroup: 'experiences' },
    },
    {
      id: 'djs-planners',
      label: 'DJs & Planners',
      labelRu: 'Диджеи и организаторы',
      filter: { categoryGroup: 'providers' },
    },
  ],
};
