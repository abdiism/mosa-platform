import type { LocationHubSlug } from '../contracts/marketplace.types.ts';

export interface LocationHubMeta {
  slug: LocationHubSlug;
  route: string;
  name: string;
  nameRu: string;
  subtitle: string;
  subtitleRu: string;
  zones: string[];
}

export const LOCATION_HUBS: LocationHubMeta[] = [
  {
    slug: 'rudn',
    route: '/rudn',
    name: 'RUDN Campus',
    nameRu: 'Кампус РУДН',
    subtitle: 'Everything around Miklukho-Maklaya Street, RUDN dorms and campus gates.',
    subtitleRu: 'Всё рядом с ул. Миклухо-Маклая, общежитиями и корпусами РУДН.',
    zones: ['Miklukho-Maklaya', 'RUDN Dorms', 'Yugo-Zapadnaya'],
  },
  {
    slug: 'belyaevo',
    route: '/belyaevo',
    name: 'Belyaevo & Konkovo',
    nameRu: 'Беляево и Коньково',
    subtitle: 'Walking-distance providers, kitchens, groceries and salons near Belyaevo metro.',
    subtitleRu: 'Мастера, домашняя кухня, магазины и салоны у метро Беляево и Коньково.',
    zones: ['Belyaevo', 'Konkovo', 'Troparyovo'],
  },
  {
    slug: 'moscow',
    route: '/moscow',
    name: 'Across Moscow',
    nameRu: 'Вся Москва',
    subtitle: 'City-wide cultural festivals, airport transfers, custom tailoring and deliveries.',
    subtitleRu: 'Фестивали по всей Москве, трансферы, пошив и доставка.',
    zones: ['Central Moscow', 'Universitet', 'Baumanskaya', 'Citywide Delivery'],
  },
];
