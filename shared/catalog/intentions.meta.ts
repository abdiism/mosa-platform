import type { IntentionSlug, MarketplaceSlug } from '../contracts/marketplace.types.ts';

export interface CustomerIntentionMeta {
  slug: IntentionSlug;
  emoji: string;
  label: string;
  labelRu: string;
  relatedLabel: string;
  relatedLabelRu: string;
  marketplaces: MarketplaceSlug[];
}

export const CUSTOMER_INTENTIONS: CustomerIntentionMeta[] = [
  {
    slug: 'change-hairstyle',
    emoji: '💇',
    label: 'I want to change my hairstyle',
    labelRu: 'Хочу сменить причёску',
    relatedLabel: 'Braiders, extensions, wigs, haircare',
    relatedLabelRu: 'Брейдеры, накладные пряди, парики и уход',
    marketplaces: ['beauty', 'shop'],
  },
  {
    slug: 'celebrate-birthday',
    emoji: '🎂',
    label: "I'm celebrating my birthday",
    labelRu: 'У меня день рождения',
    relatedLabel: 'Cakes, photographers, decorations, catering',
    relatedLabelRu: 'Торты, фотографы, декор и кейтеринг',
    marketplaces: ['food', 'services', 'events'],
  },
  {
    slug: 'graduating',
    emoji: '🎓',
    label: "I'm graduating",
    labelRu: 'У меня выпускной',
    relatedLabel: 'Outfits, makeup, photographers, venues',
    relatedLabelRu: 'Наряды, макияж, фотографы и площадки',
    marketplaces: ['shop', 'beauty', 'services', 'events'],
  },
  {
    slug: 'just-arrived',
    emoji: '🛬',
    label: 'I just arrived in Russia',
    labelRu: 'Я только приехал(а) в Россию',
    relatedLabel: 'Airport pickup, groceries, dorm essentials',
    relatedLabelRu: 'Трансфер, продукты, товары для общежития',
    marketplaces: ['living', 'food', 'shop'],
  },
  {
    slug: 'miss-home-food',
    emoji: '🍛',
    label: 'I miss food from home',
    labelRu: 'Скучаю по домашней еде',
    relatedLabel: 'Restaurants, cooks, groceries, ingredients',
    relatedLabelRu: 'Повара, кафе, специи и привычные продукты',
    marketplaces: ['food'],
  },
  {
    slug: 'getting-married',
    emoji: '💍',
    label: "I'm getting married",
    labelRu: 'Готовлюсь к свадьбе',
    relatedLabel: 'Clothing, makeup, catering, music',
    relatedLabelRu: 'Традиционные наряды, визаж, кейтеринг, музыка',
    marketplaces: ['shop', 'beauty', 'food', 'events'],
  },
  {
    slug: 'earn-money',
    emoji: '💰',
    label: 'I want to earn money',
    labelRu: 'Хочу зарабатывать на навыках',
    relatedLabel: 'Service listings, tutoring, freelance opportunities',
    relatedLabelRu: 'Размещение услуг, репетиторство и фриланс',
    marketplaces: ['services', 'living'],
  },
  {
    slug: 'leaving-russia',
    emoji: '📦',
    label: "I'm leaving Russia",
    labelRu: 'Уезжаю и продаю вещи',
    relatedLabel: 'Sell belongings, moving assistance, packing',
    relatedLabelRu: 'Ресейл мебели и техники, помощь с переездом',
    marketplaces: ['shop', 'living', 'services'],
  },
  {
    slug: 'meet-people',
    emoji: '🎉',
    label: 'I want to meet people',
    labelRu: 'Хочу найти друзей и комьюнити',
    relatedLabel: 'Events, workshops, language exchanges',
    relatedLabelRu: 'Вечеринки, воркшопы и языковые клубы',
    marketplaces: ['events', 'living'],
  },
  {
    slug: 'starting-business',
    emoji: '🏪',
    label: "I'm starting a business",
    labelRu: 'Запускаю свой проект',
    relatedLabel: 'Designers, developers, translators, photographers',
    relatedLabelRu: 'Дизайнеры, разработчики, переводчики, фото',
    marketplaces: ['services', 'shop'],
  },
];
