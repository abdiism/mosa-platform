import type { CommunitySlug } from '../contracts/marketplace.types.ts';

export interface CommunityMeta {
  slug: CommunitySlug;
  flag: string;
  name: string;
  nameRu: string;
  regionLabel: string;
  tagline: string;
  taglineRu: string;
}

export const COMMUNITY_STOREFRONTS: CommunityMeta[] = [
  { slug: 'nigerian', flag: '🇳🇬', name: 'Nigerian', nameRu: 'Нигерийское', regionLabel: 'West Africa', tagline: 'Jollof, suya, Ankara tailoring, braiding & Naija student circles.', taglineRu: 'Джоллоф, суя, пошив анкары, брейдинг и студенческие встречи.' },
  { slug: 'ghanaian', flag: '🇬🇭', name: 'Ghanaian', nameRu: 'Ганское', regionLabel: 'West Africa', tagline: 'Waakye, shito, Kente outfits, barbers & diaspora meetups.', taglineRu: 'Уаакье, кенте, барберы и встречи диаспоры.' },
  { slug: 'kenyan', flag: '🇰🇪', name: 'Kenyan', nameRu: 'Кенийское', regionLabel: 'East Africa', tagline: 'Nyama choma, chapati, tutoring & East African campus life.', taglineRu: 'Ньяма чома, чапати, репетиторство и студенческое комьюнити.' },
  { slug: 'ethiopian', flag: '🇪🇹', name: 'Ethiopian', nameRu: 'Эфиопское', regionLabel: 'East Africa', tagline: 'Injera, coffee ceremonies, habesha fashion & cultural nights.', taglineRu: 'Инджера, кофейные церемонии и культурные вечера.' },
  { slug: 'indian', flag: '🇮🇳', name: 'Indian', nameRu: 'Индийское', regionLabel: 'South Asia', tagline: 'Biryani, masala groceries, henna, lehenga rentals & Bollywood dance.', taglineRu: 'Бирьяни, специи, хна, наряды и болливуд-танцы.' },
  { slug: 'pakistani', flag: '🇵🇰', name: 'Pakistani', nameRu: 'Пакистанское', regionLabel: 'South Asia', tagline: 'Halal karahi, biryani, cricket meetups & Urdu/English tutoring.', taglineRu: 'Халяль карачи, бирьяни, крикет и репетиторы.' },
  { slug: 'bangladeshi', flag: '🇧🇩', name: 'Bangladeshi', nameRu: 'Бангладешское', regionLabel: 'South Asia', tagline: 'Home-style curries, spices, dorm supplies & tech help.', taglineRu: 'Домашнее карри, специи, помощь с техникой и общежитием.' },
  { slug: 'egyptian', flag: '🇪🇬', name: 'Egyptian', nameRu: 'Египетское', regionLabel: 'MENA', tagline: 'Koshari, Arabic sweets, translation & Arabic language exchange.', taglineRu: 'Кошари, восточные сладости, переводы и языковой обмен.' },
  { slug: 'chinese', flag: '🇨🇳', name: 'Chinese', nameRu: 'Китайское', regionLabel: 'East Asia', tagline: 'Sichuan & hotpot ingredients, dorm resale & Russian tutors.', taglineRu: 'Азиатские продукты, ресейл для общежитий и уроки русского.' },
  { slug: 'brazilian', flag: '🇧🇷', name: 'Brazilian', nameRu: 'Бразильское', regionLabel: 'Latin America', tagline: 'Feijoada, brigadeiros, salsa/samba workshops & Portuguese lessons.', taglineRu: 'Фейжоада, десерты, танцы и уроки португальского.' },
  { slug: 'russian', flag: '🇷🇺', name: 'Russian', nameRu: 'Русскоязычное', regionLabel: 'Host Community', tagline: 'Everyday Russian practice, city guides, local repair & winter gear.', taglineRu: 'Практика русского языка, гиды по Москве, ремонт и зимние вещи.' },
  { slug: 'pan-african', flag: '🌍', name: 'Pan-African', nameRu: 'Панафриканское', regionLabel: 'Cross-border', tagline: 'Afrobeats nights, natural hair care, plantains & logistics.', taglineRu: 'Афробитс, уход за волосами, плантаны и доставка.' },
  { slug: 'south-asian', flag: '🌏', name: 'South Asian', nameRu: 'Южноазиатское', regionLabel: 'Cross-border', tagline: 'Spices, bridal henna, festival catering & academic coaching.', taglineRu: 'Специи, свадебная хна, кейтеринг и учебное наставничество.' },
  { slug: 'latin-american', flag: '🌎', name: 'Latin American', nameRu: 'Латиноамериканское', regionLabel: 'Cross-border', tagline: 'Salsa socials, empanadas, Spanish tutoring & photography.', taglineRu: 'Сальса-вечеринки, эмпанадас, испанский и фотосъёмка.' },
  { slug: 'arabic-speaking', flag: '🌍', name: 'Arabic-speaking', nameRu: 'Арабоязычное', regionLabel: 'Cross-border', tagline: 'Halal cuisine, abayas, Oud perfumes, Arabic lessons & decor.', taglineRu: 'Халяль кухня, абайи, парфюм, уроки арабского и декор.' },
  { slug: 'francophone', flag: '🌍', name: 'Francophone', nameRu: 'Франкофонное', regionLabel: 'Cross-border', tagline: 'French tutoring, West/Central African dishes, salons & pickups.', taglineRu: 'Уроки французского, блюда, салоны и трансфер из аэропорта.' },
];
