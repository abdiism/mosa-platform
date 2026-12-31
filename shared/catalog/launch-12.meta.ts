import type { MarketplaceSlug } from '../contracts/marketplace.types.ts';

export interface LaunchCategoryTarget {
  priority: number;
  id: string;
  name: string;
  nameRu: string;
  marketplace: MarketplaceSlug;
  targetProviders: number;
}

export const LAUNCH_12_CATEGORIES: LaunchCategoryTarget[] = [
  { priority: 1, id: 'african-braiding', name: 'African braiding', nameRu: 'Афроплетение', marketplace: 'beauty', targetProviders: 10 },
  { priority: 2, id: 'mens-barbers', name: "Men's barbers", nameRu: 'Мужские барберы', marketplace: 'beauty', targetProviders: 8 },
  { priority: 3, id: 'wigs-hair-products', name: 'Wigs and hair products', nameRu: 'Парики и уход за волосами', marketplace: 'beauty', targetProviders: 8 },
  { priority: 4, id: 'african-food', name: 'African food', nameRu: 'Африканская кухня', marketplace: 'food', targetProviders: 10 },
  { priority: 5, id: 'indian-food', name: 'Indian food', nameRu: 'Индийская кухня', marketplace: 'food', targetProviders: 8 },
  { priority: 6, id: 'international-groceries', name: 'International groceries', nameRu: 'Импортные продукты', marketplace: 'food', targetProviders: 8 },
  { priority: 7, id: 'nails-and-makeup', name: 'Nails and makeup', nameRu: 'Маникюр и макияж', marketplace: 'beauty', targetProviders: 10 },
  { priority: 8, id: 'photography', name: 'Photography', nameRu: 'Фотография', marketplace: 'services', targetProviders: 8 },
  { priority: 9, id: 'cakes-and-desserts', name: 'Cakes and desserts', nameRu: 'Торты и десерты', marketplace: 'food', targetProviders: 6 },
  { priority: 10, id: 'traditional-fashion', name: 'Traditional fashion', nameRu: 'Традиционная одежда', marketplace: 'shop', targetProviders: 8 },
  { priority: 11, id: 'language-tutoring', name: 'Language tutoring', nameRu: 'Репетиторы языков', marketplace: 'services', targetProviders: 10 },
  { priority: 12, id: 'technology-repair', name: 'Technology repair', nameRu: 'Ремонт техники', marketplace: 'services', targetProviders: 6 },
];

export const TOTAL_LAUNCH_PROVIDER_TARGET = LAUNCH_12_CATEGORIES.reduce(
  (sum, item) => sum + item.targetProviders,
  0,
);
