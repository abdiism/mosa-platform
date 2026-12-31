import type { MarketplacePageConfig } from '../_shared/MarketplaceScaffold.tsx';

export const foodConfig: MarketplacePageConfig = {
  slug: 'food',
  curatedNoteEn:
    'Home-cooked jollof, masala, koshari, halal meat, plantains, and custom celebration cakes right around RUDN & Belyaevo.',
  curatedNoteRu:
    'Домашний джоллоф, масала, кошари, халяль-продукты, плантаны и торты на заказ у РУДН и Беляево.',
  quickChips: [
    {
      id: 'halal-verified',
      label: 'Halal Verified',
      labelRu: 'Халяль-продукты',
      filter: { subcategory: 'Halal products' },
    },
    {
      id: 'hot-meals',
      label: 'Hot Meals Now',
      labelRu: 'Готовая еда',
      filter: { categoryGroup: 'prepared' },
    },
    {
      id: 'catering',
      label: 'Catering',
      labelRu: 'Кейтеринг',
      filter: { subcategory: 'Catering' },
    },
    {
      id: 'spices-groceries',
      label: 'Spices & Plantains',
      labelRu: 'Специи и продукты',
      filter: { categoryGroup: 'groceries' },
    },
  ],
};
