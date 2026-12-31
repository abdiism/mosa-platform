import type {
  ActionMode,
  MarketplaceAxisGroup,
  MarketplaceSlug,
} from '../contracts/marketplace.types.ts';

export interface SubcategoryColumn {
  groupKey: string;
  label: string;
  labelRu: string;
  items: string[];
}

export interface MarketplaceMeta {
  indexCode: string;
  slug: MarketplaceSlug;
  route: string;
  axis: MarketplaceAxisGroup;
  name: string;
  nameRu: string;
  shortName: string;
  shortNameRu: string;
  tagline: string;
  taglineRu: string;
  mainAction: string;
  mainActionRu: string;
  defaultActionMode: ActionMode;
  potentialSubcategoryCount: number;
  isNew?: boolean;
  columns: SubcategoryColumn[];
}

export const MARKETPLACES_META: MarketplaceMeta[] = [
  {
    indexCode: '01',
    slug: 'beauty',
    route: '/beauty',
    axis: 'services',
    name: 'Beauty & Wellness',
    nameRu: 'Красота и уход',
    shortName: 'Beauty',
    shortNameRu: 'Красота',
    tagline: 'Braiders, barbers, nails, wigs, cosmetics and natural hair specialists.',
    taglineRu: 'Брейдеры, барберы, маникюр, парики, косметика и уход за волосами.',
    mainAction: 'Book an appointment or purchase a product',
    mainActionRu: 'Записаться на приём или купить товар',
    defaultActionMode: 'book',
    potentialSubcategoryCount: 40,
    isNew: true,
    columns: [
      {
        groupKey: 'hair',
        label: 'Hair',
        labelRu: 'Волосы',
        items: [
          'African braiding',
          'Dreadlocks',
          "Men's haircuts",
          'Wig installation',
          'Hair maintenance',
          'Mobile barbers',
          'Natural hair care',
        ],
      },
      {
        groupKey: 'beauty',
        label: 'Beauty',
        labelRu: 'Бьюти-услуги',
        items: ['Nails', 'Eyelashes', 'Makeup', 'Eyebrows', 'Henna', 'Bridal styling', 'Pedicures'],
      },
      {
        groupKey: 'products',
        label: 'Products',
        labelRu: 'Товары',
        items: [
          'Wigs',
          'Hair extensions',
          'Hair oils',
          'Cosmetics',
          'Skincare',
          'Perfumes',
          'Hair accessories',
        ],
      },
    ],
  },
  {
    indexCode: '02',
    slug: 'food',
    route: '/food',
    axis: 'products',
    name: 'Food & Groceries',
    nameRu: 'Еда и продукты',
    shortName: 'Food',
    shortNameRu: 'Еда',
    tagline: 'Authentic home-cooked meals, imported ingredients, halal groceries and catering.',
    taglineRu: 'Домашняя кухня, импортные ингредиенты, халяль-продукты и кейтеринг.',
    mainAction: 'Find availability, order food or arrange a service',
    mainActionRu: 'Проверить наличие, заказать еду или кейтеринг',
    defaultActionMode: 'order',
    potentialSubcategoryCount: 50,
    isNew: true,
    columns: [
      {
        groupKey: 'prepared',
        label: 'Prepared food',
        labelRu: 'Готовая еда',
        items: [
          'African food',
          'Indian food',
          'Arabic food',
          'Chinese food',
          'Latin American food',
          'Russian food',
          'International desserts',
        ],
      },
      {
        groupKey: 'groceries',
        label: 'Groceries',
        labelRu: 'Продукты',
        items: [
          'Plantains',
          'Yam',
          'Spices',
          'Halal products',
          'Imported snacks',
          'Traditional ingredients',
          'Specialty drinks',
        ],
      },
      {
        groupKey: 'food-services',
        label: 'Food services',
        labelRu: 'Кулинарные услуги',
        items: [
          'Catering',
          'Meal subscriptions',
          'Private chefs',
          'Group orders',
          'Cooking classes',
          'Birthday cakes',
          'Event catering',
        ],
      },
    ],
  },
  {
    indexCode: '03',
    slug: 'shop',
    route: '/shop',
    axis: 'products',
    name: 'Shopping & Fashion',
    nameRu: 'Шопинг и мода',
    shortName: 'Shop',
    shortNameRu: 'Магазин',
    tagline: 'Traditional clothing, custom tailoring, cultural gifts and campus resale.',
    taglineRu: 'Традиционная одежда, пошив, подарки, техника и товары для кампуса.',
    mainAction: 'Buy, sell, rent or request a custom product',
    mainActionRu: 'Купить, арендовать или заказать пошив',
    defaultActionMode: 'buy',
    potentialSubcategoryCount: 40,
    columns: [
      {
        groupKey: 'fashion',
        label: 'Fashion',
        labelRu: 'Мода',
        items: [
          'Ankara clothing',
          'Indian outfits',
          'Abayas',
          'African fabrics',
          'Custom tailoring',
          'Traditional outfits',
          'Outfit rentals',
        ],
      },
      {
        groupKey: 'general',
        label: 'General shopping',
        labelRu: 'Товары',
        items: [
          'Handmade products',
          'Jewelry',
          'Cultural gifts',
          'Accessories',
          'Bags',
          'Footwear',
          'Personalized items',
        ],
      },
      {
        groupKey: 'second-hand',
        label: 'Second-hand',
        labelRu: 'Ресейл и Б/У',
        items: [
          'Electronics',
          'Furniture',
          'Winter clothes',
          'Kitchen equipment',
          'Textbooks',
          'Dorm essentials',
          'Graduation items',
        ],
      },
    ],
  },
  {
    indexCode: '04',
    slug: 'services',
    route: '/services',
    axis: 'services',
    name: 'Services & Skills',
    nameRu: 'Услуги и навыки',
    shortName: 'Services',
    shortNameRu: 'Услуги',
    tagline: 'Language tutors, photographers, software builders, translators and device repair.',
    taglineRu: 'Репетиторы, фотографы, разработчики, переводчики и ремонт техники.',
    mainAction: 'Hire someone',
    mainActionRu: 'Нанять специалиста',
    defaultActionMode: 'hire',
    potentialSubcategoryCount: 50,
    columns: [
      {
        groupKey: 'education',
        label: 'Education',
        labelRu: 'Обучение',
        items: [
          'English tutoring',
          'Russian lessons',
          'Arabic lessons',
          'French lessons',
          'Mathematics',
          'Programming',
          'Academic coaching',
        ],
      },
      {
        groupKey: 'creative',
        label: 'Creative',
        labelRu: 'Креатив',
        items: [
          'Photography',
          'Videography',
          'Graphic design',
          'Website development',
          'Content creation',
          'Music production',
          'Social media management',
        ],
      },
      {
        groupKey: 'practical',
        label: 'Practical',
        labelRu: 'Практические услуги',
        items: [
          'Phone repair',
          'Laptop repair',
          'Furniture assembly',
          'Moving assistance',
          'Local interpretation',
          'Translation',
          'Business assistance',
        ],
      },
    ],
  },
  {
    indexCode: '05',
    slug: 'events',
    route: '/events',
    axis: 'experiences',
    name: 'Events & Experiences',
    nameRu: 'События и впечатления',
    shortName: 'Events',
    shortNameRu: 'События',
    tagline: 'International parties, cultural workshops, language exchanges and event pros.',
    taglineRu: 'Международные вечеринки, фестивали, мастер-классы, диджеи и декор.',
    mainAction: 'Discover, attend, organize or book',
    mainActionRu: 'Найти, посетить или организовать событие',
    defaultActionMode: 'attend',
    potentialSubcategoryCount: 30,
    isNew: true,
    columns: [
      {
        groupKey: 'events',
        label: 'Events',
        labelRu: 'События',
        items: [
          'International parties',
          'Cultural festivals',
          'Student gatherings',
          'Networking events',
          'Language exchanges',
          'Food festivals',
          'Graduation events',
        ],
      },
      {
        groupKey: 'experiences',
        label: 'Experiences',
        labelRu: 'Впечатления',
        items: [
          'African cooking',
          'Bollywood dancing',
          'Salsa lessons',
          'African drumming',
          'Cultural workshops',
          'City experiences',
          'Group activities',
        ],
      },
      {
        groupKey: 'providers',
        label: 'Providers',
        labelRu: 'Организаторы',
        items: [
          'DJs',
          'Photographers',
          'Decorators',
          'Performers',
          'Event hosts',
          'Equipment rentals',
          'Event planners',
        ],
      },
    ],
  },
  {
    indexCode: '06',
    slug: 'living',
    route: '/living',
    axis: 'experiences',
    name: 'Living & Community',
    nameRu: 'Жизнь и комьюнити',
    shortName: 'Living',
    shortNameRu: 'Жизнь',
    tagline: 'Airport pickups, dorm starter kits, roommates, language help and group buying.',
    taglineRu: 'Трансфер из аэропорта, наборы для общежития, соседи, помощь и совместные покупки.',
    mainAction: 'Find help, people or everyday necessities',
    mainActionRu: 'Найти помощь, людей и всё нужное для жизни',
    defaultActionMode: 'connect',
    potentialSubcategoryCount: 30,
    columns: [
      {
        groupKey: 'arrival',
        label: 'Arrival & Moving',
        labelRu: 'Переезд и приезд',
        items: [
          'Airport pickup arrangements',
          'Relocation assistance',
          'Dormitory starter packages',
          'Furniture transportation',
        ],
      },
      {
        groupKey: 'daily',
        label: 'Daily Life & Language',
        labelRu: 'Быт и язык',
        items: [
          'Local shopping assistance',
          'Everyday Russian-language assistance',
          'International student guides',
          'Community recommendations',
        ],
      },
      {
        groupKey: 'community-ops',
        label: 'Shared & Mutual Aid',
        labelRu: 'Совместные сервисы',
        items: [
          'Roommate discovery',
          'Equipment borrowing and rentals',
          'Lost and found',
          'Group buying',
        ],
      },
    ],
  },
];

export const MARKETPLACE_BY_SLUG: Record<MarketplaceSlug, MarketplaceMeta> = MARKETPLACES_META.reduce(
  (acc, item) => {
    acc[item.slug] = item;
    return acc;
  },
  {} as Record<MarketplaceSlug, MarketplaceMeta>,
);

export const TOTAL_POTENTIAL_SUBCATEGORIES = MARKETPLACES_META.reduce(
  (sum, m) => sum + m.potentialSubcategoryCount,
  0,
);
