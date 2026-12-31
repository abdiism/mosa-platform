import type { SqlDatabase } from './types.ts';
import type {
  ActionMode,
  AdPlacement,
  AdSlotStatus,
  CommunitySlug,
  IntentionSlug,
  ListingStatus,
  LocationHubSlug,
  MarketplaceSlug,
  UserRole,
} from '@mosa/shared';
import { hashPassword } from '../security/crypto.ts';

interface SeedUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  preferredLanguage: 'en' | 'ru';
  campusZone: string;
  verifiedSeller: boolean;
}

interface SeedListing {
  id: string;
  slug: string;
  sellerId: string;
  marketplace: MarketplaceSlug;
  categoryGroup: string;
  subcategory: string;
  title: string;
  titleRu: string;
  summary: string;
  summaryRu: string;
  description: string;
  descriptionRu: string;
  priceRub: number;
  priceUnit: string;
  actionMode: ActionMode;
  locationHub: LocationHubSlug;
  locationZone: string;
  languages: string[];
  communities: CommunitySlug[];
  intentions: IntentionSlug[];
  tags: string[];
  photos?: string[];
  featured: boolean;
  launchPriorityCategory: string | null;
  status: ListingStatus;
  createdAt: string;
}

interface SeedAdSlot {
  id: string;
  slotKey: string;
  title: string;
  placement: AdPlacement;
  priceWeeklyRub: number;
  status: AdSlotStatus;
  advertiserName: string | null;
  tagline: string | null;
  taglineRu: string | null;
  badgeText: string | null;
  ctaUrl: string | null;
  iconEmoji: string | null;
  accentHex: string | null;
  marketplaceScope: MarketplaceSlug | 'all';
  impressions: number;
  clicks: number;
}

const SEED_USERS: SeedUser[] = [
  {
    id: 'usr_admin_mosa',
    name: 'MOSA Platform Admin',
    email: 'admin@mosa.local',
    password: 'MosaAdmin!2026',
    role: 'admin',
    preferredLanguage: 'en',
    campusZone: 'RUDN Campus',
    verifiedSeller: false,
  },
  {
    id: 'usr_seller_beauty',
    name: 'Chidi Braids & Styles',
    email: 'seller.beauty@mosa.local',
    password: 'MosaSeller!2026',
    role: 'seller',
    preferredLanguage: 'en',
    campusZone: 'Miklukho-Maklaya',
    verifiedSeller: true,
  },
  {
    id: 'usr_seller_food',
    name: 'Amina Kitchen & Spices',
    email: 'seller.food@mosa.local',
    password: 'MosaSeller!2026',
    role: 'seller',
    preferredLanguage: 'en',
    campusZone: 'Belyaevo',
    verifiedSeller: true,
  },
  {
    id: 'usr_seller_services',
    name: 'RUDN Campus Tech & Tutors',
    email: 'seller.services@mosa.local',
    password: 'MosaSeller!2026',
    role: 'seller',
    preferredLanguage: 'en',
    campusZone: 'RUDN Dorms',
    verifiedSeller: true,
  },
  {
    id: 'usr_customer_student',
    name: 'Tariq Al-Mansoor',
    email: 'student@mosa.local',
    password: 'MosaStudent!2026',
    role: 'customer',
    preferredLanguage: 'en',
    campusZone: 'RUDN Dorms',
    verifiedSeller: false,
  },
];

const SEED_LISTINGS: SeedListing[] = [
  // ======================== 01. BEAUTY ========================
  {
    id: 'lst_beauty_01',
    slug: 'chidi-knotless-box-braids',
    sellerId: 'usr_seller_beauty',
    marketplace: 'beauty',
    categoryGroup: 'hair',
    subcategory: 'African braiding',
    title: 'Knotless Box Braids, Fulani & Cornrows',
    titleRu: 'Афрокосы без узелков, брейды и корнроу',
    summary: 'Lightweight tension-free knotless braids & protective styling steps from RUDN Block 7.',
    summaryRu: 'Лёгкое плетение без натяжения и бережный уход в 5 минутах от общежитий РУДН.',
    description:
      'Specialized studio on Miklukho-Maklaya Street offering medium/small knotless box braids, Fulani braids, goddess locs, and stitch cornrows. Premium pre-stretched Kanekalon extensions available in natural and ombre shades.',
    descriptionRu:
      'Специализированная студия на ул. Миклухо-Маклая: брейды, косы бокс, богиня-локс и уход за натуральными волосами. Качественный канекалон включён по желанию.',
    priceRub: 4500,
    priceUnit: 'session',
    actionMode: 'book',
    locationHub: 'rudn',
    locationZone: 'Miklukho-Maklaya',
    languages: ['English', 'French', 'Russian'],
    communities: ['nigerian', 'ghanaian', 'pan-african', 'francophone'],
    intentions: ['change-hairstyle', 'graduating'],
    tags: ['knotless braids', 'box braids', 'cornrows', 'natural hair'],
    featured: true,
    launchPriorityCategory: 'african-braiding',
    status: 'approved',
    createdAt: '2026-03-01T10:00:00.000Z',
  },
  {
    id: 'lst_beauty_02',
    slug: 'rudn-afro-fade-mobile-barber',
    sellerId: 'usr_seller_beauty',
    marketplace: 'beauty',
    categoryGroup: 'hair',
    subcategory: "Men's haircuts",
    title: 'Sharp Afro Skin Fades & Beard Lineups',
    titleRu: 'Мужской фейд для кудрявых волос и борода',
    summary: 'Precision clippers, sponge twists, razor lineups and dorm visits near RUDN gates.',
    summaryRu: 'Чёткий фейд, оформление бороды и выезд в общежитие рядом с кампусом РУДН.',
    description:
      'Experienced barber trained in Afro-textured hair, waves, taper fades, and crisp beard sculpting. Hygienic tools sanitized between every client; evening slots open after classes.',
    descriptionRu:
      'Барбер с опытом работы с афро- и кудрявыми волосами: тейпер фейд, волны, бритьё контуров и вечерняя запись после пар.',
    priceRub: 1200,
    priceUnit: 'cut',
    actionMode: 'book',
    locationHub: 'rudn',
    locationZone: 'RUDN Dorms',
    languages: ['English', 'French', 'Russian'],
    communities: ['ghanaian', 'nigerian', 'kenyan', 'pan-african'],
    intentions: ['change-hairstyle', 'celebrate-birthday'],
    tags: ['barber', 'skin fade', 'beard', 'mobile barber'],
    featured: true,
    launchPriorityCategory: 'mens-barbers',
    status: 'approved',
    createdAt: '2026-03-02T10:00:00.000Z',
  },
  {
    id: 'lst_beauty_03',
    slug: 'silk-lace-wigs-shea-oils',
    sellerId: 'usr_seller_beauty',
    marketplace: 'beauty',
    categoryGroup: 'products',
    subcategory: 'Wigs',
    title: 'HD Lace Wigs, Raw Shea Butter & Hair Oils',
    titleRu: 'Парики HD-сетка, масло ши и уход за кожей',
    summary: 'Pre-plucked human hair wigs, edge control, Jamaican castor oil and satin bonnets.',
    summaryRu: 'Натуральные парики, касторовое масло, гель для укладки и шёлковые шапочки.',
    description:
      'Curated beauty stock sourced directly for textured hair and dry Moscow winters. Includes wig customization, melt installation options, and pickup near Belyaevo metro.',
    descriptionRu:
      'Оригинальная косметика и парики для защиты волос в московскую зиму. Возможна установка парика и самовывоз у метро Беляево.',
    priceRub: 3200,
    priceUnit: 'item',
    actionMode: 'buy',
    locationHub: 'belyaevo',
    locationZone: 'Belyaevo',
    languages: ['English', 'Russian'],
    communities: ['nigerian', 'kenyan', 'pan-african'],
    intentions: ['change-hairstyle', 'getting-married'],
    tags: ['wigs', 'shea butter', 'castor oil', 'hair care'],
    featured: false,
    launchPriorityCategory: 'wigs-hair-products',
    status: 'approved',
    createdAt: '2026-03-03T10:00:00.000Z',
  },
  {
    id: 'lst_beauty_04',
    slug: 'bridal-henna-glam-studio',
    sellerId: 'usr_seller_beauty',
    marketplace: 'beauty',
    categoryGroup: 'beauty',
    subcategory: 'Henna',
    title: 'Bridal Henna Mehndi, Nails & Soft Glam Makeup',
    titleRu: 'Свадебная хна мехенди, маникюр и макияж',
    summary: 'Organic Rajasthani henna cones, gel extensions and celebration makeup across Moscow.',
    summaryRu: 'Натуральная хна, стойкий гель-маникюр и праздничный макияж для любых оттенков кожи.',
    description:
      'Intricate traditional bridal and festive mehndi art alongside shade-matched soft glam makeup for all undertones. Available for graduation photos, weddings and Eid celebrations.',
    descriptionRu:
      'Тонкая роспись хной мехенди и профессиональный макияж с подбором тона для выпускных, свадеб и праздников.',
    priceRub: 2800,
    priceUnit: 'session',
    actionMode: 'book',
    locationHub: 'moscow',
    locationZone: 'Universitet',
    languages: ['English', 'Hindi', 'Urdu', 'Russian'],
    communities: ['indian', 'pakistani', 'bangladeshi', 'south-asian', 'arabic-speaking'],
    intentions: ['getting-married', 'graduating', 'celebrate-birthday'],
    tags: ['henna', 'mehndi', 'makeup', 'nails', 'bridal'],
    featured: true,
    launchPriorityCategory: 'nails-and-makeup',
    status: 'approved',
    createdAt: '2026-03-04T10:00:00.000Z',
  },

  // ======================== 02. FOOD ========================
  {
    id: 'lst_food_01',
    slug: 'amina-smoky-jollof-suya-plate',
    sellerId: 'usr_seller_food',
    marketplace: 'food',
    categoryGroup: 'prepared',
    subcategory: 'African food',
    title: 'Smoky Party Jollof Rice, Fried Plantains & Beef Suya',
    titleRu: 'Африканский джоллоф, жареные плантаны и суя',
    summary: 'Fresh West African plates cooked daily in Belyaevo with authentic yaji spice.',
    summaryRu: 'Свежие порции западноафриканской кухни на заказ рядом с Беляево и РУДН.',
    description:
      'Home-cooked smoky firewood-style Jollof rice served with tender spiced beef suya, sweet dodo plantains, and peppered chicken. Weekly meal prep boxes and group dorm deliveries available.',
    descriptionRu:
      'Настоящий дымный рис джоллоф с пряной говядиной суя, сладкими плантанами и острой курочкой. Готовые обеды и доставка в кампус.',
    priceRub: 750,
    priceUnit: 'plate',
    actionMode: 'order',
    locationHub: 'belyaevo',
    locationZone: 'Belyaevo',
    languages: ['English', 'French', 'Russian'],
    communities: ['nigerian', 'ghanaian', 'pan-african'],
    intentions: ['miss-home-food', 'celebrate-birthday'],
    tags: ['jollof', 'suya', 'plantains', 'halal', 'african food'],
    featured: true,
    launchPriorityCategory: 'african-food',
    status: 'approved',
    createdAt: '2026-03-05T10:00:00.000Z',
  },
  {
    id: 'lst_food_02',
    slug: 'hyderabadi-dum-biryani-thali',
    sellerId: 'usr_seller_food',
    marketplace: 'food',
    categoryGroup: 'prepared',
    subcategory: 'Indian food',
    title: 'Hyderabadi Halal Chicken Biryani & Home Thali',
    titleRu: 'Хайдарабадский халяль-бирьяни и домашний тали',
    summary: 'Slow-cooked basmati biryani, raita, butter paneer and masala chai for RUDN.',
    summaryRu: 'Ароматный басмати бирьяни, панир, райта и масала-чай с доставкой в кампус.',
    description:
      'Prepared with 100% halal meat, saffron, cardamom, and authentic Indian masalas. Vegetarian thali and student tiffin subscriptions available Monday through Sunday.',
    descriptionRu:
      'Готовится из халяль-продуктов с шафраном, кардамоном и индийскими специями. Доступны вегетарианские наборы и подписка на ужины.',
    priceRub: 680,
    priceUnit: 'box',
    actionMode: 'order',
    locationHub: 'rudn',
    locationZone: 'Miklukho-Maklaya',
    languages: ['English', 'Hindi', 'Urdu', 'Russian'],
    communities: ['indian', 'pakistani', 'bangladeshi', 'south-asian'],
    intentions: ['miss-home-food', 'just-arrived'],
    tags: ['biryani', 'indian food', 'halal', 'tiffin', 'vegetarian'],
    featured: true,
    launchPriorityCategory: 'indian-food',
    status: 'approved',
    createdAt: '2026-03-06T10:00:00.000Z',
  },
  {
    id: 'lst_food_03',
    slug: 'belyaevo-plantain-yam-spices',
    sellerId: 'usr_seller_food',
    marketplace: 'food',
    categoryGroup: 'groceries',
    subcategory: 'Spices',
    title: 'Imported Plantains, Yam, Egusi & Global Spices Bundle',
    titleRu: 'Плантаны, ямс, эгуси, халяль-продукты и специи',
    summary: 'Hard-to-find African, South Asian, Arabic & Sichuan pantry staples in Belyaevo.',
    summaryRu: 'Импортные специи, соусы, крупы и продукты из Африки, Азии и Ближнего Востока.',
    description:
      'Curated pantry store stocking ripe/green plantains, garri, egusi, basmati rice, Sichuan peppercorns, tahini, and halal snacks. Dorm delivery every evening.',
    descriptionRu:
      'Магазин редких продуктов: зелёные и спелые плантаны, гарри, басмати, тахини, сычуаньский перец и халяль-закуски.',
    priceRub: 1850,
    priceUnit: 'bundle',
    actionMode: 'buy',
    locationHub: 'belyaevo',
    locationZone: 'Konkovo',
    languages: ['English', 'Arabic', 'Chinese', 'Russian'],
    communities: ['nigerian', 'ghanaian', 'egyptian', 'indian', 'chinese', 'arabic-speaking'],
    intentions: ['miss-home-food', 'just-arrived'],
    tags: ['groceries', 'plantains', 'yam', 'spices', 'halal'],
    featured: false,
    launchPriorityCategory: 'international-groceries',
    status: 'approved',
    createdAt: '2026-03-07T10:00:00.000Z',
  },
  {
    id: 'lst_food_04',
    slug: 'custom-campus-birthday-cakes',
    sellerId: 'usr_seller_food',
    marketplace: 'food',
    categoryGroup: 'food-services',
    subcategory: 'Birthday cakes',
    title: 'Custom Birthday Cakes, Brigadeiros & Event Catering',
    titleRu: 'Торты на день рождения, бригадейро и кейтеринг',
    summary: 'Bespoke sponge cakes, Latin sweets & halal buffet platters across Moscow.',
    summaryRu: 'Авторские торты с надписью, бразильские сладости и кейтеринг на праздники.',
    description:
      'Order custom birthday, graduation, and engagement cakes in red velvet, passionfruit, pistachio, or chocolate fudge alongside fresh Brazilian brigadeiros.',
    descriptionRu:
      'Выпечка праздничных тортов на день рождения, выпускной и свадьбу, а также наборы традиционных сладостей с доставкой по Москве.',
    priceRub: 3500,
    priceUnit: 'cake',
    actionMode: 'custom',
    locationHub: 'moscow',
    locationZone: 'Central Moscow',
    languages: ['English', 'Portuguese', 'Spanish', 'Russian'],
    communities: ['brazilian', 'latin-american', 'russian'],
    intentions: ['celebrate-birthday', 'getting-married', 'graduating'],
    tags: ['cakes', 'desserts', 'brigadeiros', 'catering'],
    featured: false,
    launchPriorityCategory: 'cakes-and-desserts',
    status: 'approved',
    createdAt: '2026-03-08T10:00:00.000Z',
  },

  // ======================== 03. SHOP ========================
  {
    id: 'lst_shop_01',
    slug: 'ankara-custom-tailoring-atelier',
    sellerId: 'usr_seller_beauty',
    marketplace: 'shop',
    categoryGroup: 'fashion',
    subcategory: 'Ankara clothing',
    title: 'Custom Ankara Tailoring, Agbada & Habesha Dresses',
    titleRu: 'Индивидуальный пошив анкары, агбада и платьев',
    summary: 'Authentic wax-print fabrics & made-to-measure outfits for graduations and weddings.',
    summaryRu: 'Оригинальные африканские ткани и пошив по меркам к выпускному и свадьбе.',
    description:
      'Bring your own fabric or select from vibrant Ankara, Kente, and Habesha cotton weaves. Fast 7-day tailoring turnaround for graduation gowns, senator sets, and celebration attire.',
    descriptionRu:
      'Большой выбор тканей анкара и кенте, снятие мерок у метро и пошив костюмов, платьев и традиционных нарядов за 7 дней.',
    priceRub: 6500,
    priceUnit: 'outfit',
    actionMode: 'custom',
    locationHub: 'moscow',
    locationZone: 'Baumanskaya',
    languages: ['English', 'French', 'Russian'],
    communities: ['nigerian', 'ghanaian', 'ethiopian', 'pan-african'],
    intentions: ['getting-married', 'graduating'],
    tags: ['ankara', 'tailoring', 'traditional outfits', 'kente'],
    featured: true,
    launchPriorityCategory: 'traditional-fashion',
    status: 'approved',
    createdAt: '2026-03-09T10:00:00.000Z',
  },
  {
    id: 'lst_shop_02',
    slug: 'lehenga-abaya-event-rentals',
    sellerId: 'usr_seller_beauty',
    marketplace: 'shop',
    categoryGroup: 'fashion',
    subcategory: 'Outfit rentals',
    title: 'Embroidered Lehengas, Silk Abayas & Formal Rentals',
    titleRu: 'Аренда индийских лехенг, шёлковых абай и костюмов',
    summary: 'Weekend outfit rentals, silk hijabs and Oud gift sets near Belyaevo.',
    summaryRu: 'Прокат нарядов на культурные вечера и свадьбы, хиджабы и парфюм у Беляево.',
    description:
      'Save luggage space and rent luxury embroidered Indian lehengas, kurtas, Moroccan kaftans, and silk abayas for campus cultural nights, weddings, and photo shoots.',
    descriptionRu:
      'Удобная аренда праздничных лехенг, курта и изящных абай на 3 дня с химчисткой после мероприятия.',
    priceRub: 2900,
    priceUnit: 'weekend',
    actionMode: 'rent',
    locationHub: 'belyaevo',
    locationZone: 'Belyaevo',
    languages: ['English', 'Arabic', 'Hindi', 'Russian'],
    communities: ['indian', 'egyptian', 'arabic-speaking', 'south-asian'],
    intentions: ['getting-married', 'graduating'],
    tags: ['lehenga', 'abaya', 'rentals', 'formalwear'],
    featured: false,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-10T10:00:00.000Z',
  },
  {
    id: 'lst_shop_03',
    slug: 'rudn-dorm-resale-essentials',
    sellerId: 'usr_seller_services',
    marketplace: 'shop',
    categoryGroup: 'second-hand',
    subcategory: 'Dorm essentials',
    title: 'Graduating Student Resale: Winter Parka, Kettle & Desk Lamp',
    titleRu: 'Ресейл для общежития: зимняя парка, чайник и лампа',
    summary: 'Clean gently-used dorm appliances, -25C winter coats and Russian textbooks.',
    summaryRu: 'Тёплая зимняя одежда, техника и учебники от выпускников кампуса РУДН.',
    description:
      'Verified campus resale bundle for arriving or budget-savvy students: warm winter down parka, electric kettle, rice cooker, study lamp, and RUDN medical/engineering textbooks.',
    descriptionRu:
      'Проверенный набор вещей от выпускника: пуховик до -25°C, электрочайник, рисоварка, настольная лампа и учебники.',
    priceRub: 4200,
    priceUnit: 'bundle',
    actionMode: 'buy',
    locationHub: 'rudn',
    locationZone: 'RUDN Dorms',
    languages: ['English', 'Chinese', 'Russian'],
    communities: ['chinese', 'russian', 'kenyan'],
    intentions: ['leaving-russia', 'just-arrived'],
    tags: ['second-hand', 'dorm', 'winter clothes', 'resale'],
    featured: false,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-11T10:00:00.000Z',
  },
  {
    id: 'lst_shop_04',
    slug: 'handcrafted-cultural-gifts',
    sellerId: 'usr_seller_food',
    marketplace: 'shop',
    categoryGroup: 'general',
    subcategory: 'Cultural gifts',
    title: 'Ethiopian Coffee Gift Boxes & Beaded Artisan Jewelry',
    titleRu: 'Эфиопский кофе в подарок и авторские украшения',
    summary: 'Roasted Yirgacheffe gift sets, woven bracelets and cultural souvenirs.',
    summaryRu: 'Подарочные наборы кофе, браслеты ручной работы и сувениры с душой.',
    description:
      'Thoughtful cultural gifts for birthdays, faculty thank-yous, and campus festivals—featuring single-origin Ethiopian coffee beans, handmade beaded bracelets, and custom keychains.',
    descriptionRu:
      'Подарочные коробки со свежеобжаренным эфиопским кофе, плетёными украшениями и памятными сувенирами.',
    priceRub: 1600,
    priceUnit: 'gift box',
    actionMode: 'buy',
    locationHub: 'moscow',
    locationZone: 'Central Moscow',
    languages: ['English', 'Spanish', 'Portuguese', 'Russian'],
    communities: ['ethiopian', 'brazilian', 'latin-american'],
    intentions: ['celebrate-birthday', 'starting-business'],
    tags: ['gifts', 'jewelry', 'coffee', 'handmade'],
    featured: false,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-12T10:00:00.000Z',
  },

  // ======================== 04. SERVICES ========================
  {
    id: 'lst_services_01',
    slug: 'everyday-russian-english-tutors',
    sellerId: 'usr_seller_services',
    marketplace: 'services',
    categoryGroup: 'education',
    subcategory: 'Russian lessons',
    title: 'Practical Russian Survival & Academic Language Tutoring',
    titleRu: 'Разговорный русский для студентов и репетиторство',
    summary: '1-on-1 Russian speaking drills, exam prep & English/Arabic/French coaching.',
    summaryRu: 'Индивидуальные уроки русского, подготовка к экзаменам и языковая практика.',
    description:
      'Friendly bilingual tutors helping international students master everyday Moscow Russian (clinics, metro, dorms, exams) plus IELTS/TOEFL, French, and Arabic academic coaching.',
    descriptionRu:
      'Помогаем заговорить на русском в жизни и на парах: от поликлиники и банка до сессии, а также уроки английского, французского и арабского.',
    priceRub: 900,
    priceUnit: 'hour',
    actionMode: 'hire',
    locationHub: 'rudn',
    locationZone: 'RUDN Dorms',
    languages: ['Russian', 'English', 'Arabic', 'French', 'Chinese'],
    communities: ['russian', 'chinese', 'egyptian', 'arabic-speaking', 'francophone'],
    intentions: ['just-arrived', 'earn-money'],
    tags: ['russian lessons', 'tutoring', 'language', 'exam prep'],
    featured: true,
    launchPriorityCategory: 'language-tutoring',
    status: 'approved',
    createdAt: '2026-03-13T10:00:00.000Z',
  },
  {
    id: 'lst_services_02',
    slug: 'graduation-portrait-event-photo',
    sellerId: 'usr_seller_services',
    marketplace: 'services',
    categoryGroup: 'creative',
    subcategory: 'Photography',
    title: 'RUDN Graduation Portraits, Reels & Cultural Event Photo',
    titleRu: 'Выпускные фотосессии в РУДН и репортажная съёмка',
    summary: 'Golden-hour campus portraits, fast 48h color-graded gallery & event video.',
    summaryRu: 'Портретная съёмка на кампусе, рилс и готовые фото за 48 часов.',
    description:
      'Full-frame mirrorless portrait and event photography tailored for diverse skin tones and vibrant traditional attire. Includes 40 retouched photos plus short vertical video clips.',
    descriptionRu:
      'Профессиональная фото- и видеосъёмка выпускных, дней рождения и мероприятий с аккуратной цветокоррекцией за 48 часов.',
    priceRub: 3800,
    priceUnit: 'session',
    actionMode: 'hire',
    locationHub: 'rudn',
    locationZone: 'Miklukho-Maklaya',
    languages: ['English', 'Russian', 'Portuguese'],
    communities: ['nigerian', 'indian', 'brazilian', 'russian'],
    intentions: ['graduating', 'celebrate-birthday', 'starting-business'],
    tags: ['photography', 'portraits', 'graduation', 'videography'],
    featured: true,
    launchPriorityCategory: 'photography',
    status: 'approved',
    createdAt: '2026-03-14T10:00:00.000Z',
  },
  {
    id: 'lst_services_03',
    slug: 'dorm-iphone-laptop-repair',
    sellerId: 'usr_seller_services',
    marketplace: 'services',
    categoryGroup: 'practical',
    subcategory: 'Phone repair',
    title: 'Same-Day iPhone Screen, Battery & Laptop SSD Repair',
    titleRu: 'Срочный ремонт телефонов, замена экрана и ноутбуков',
    summary: 'Honest student pricing for phone screens, MacBook batteries & Windows cleanups.',
    summaryRu: 'Быстрый ремонт смартфонов и ноутбуков рядом с общежитиями РУДН.',
    description:
      'Certified campus electronics technician fixing cracked iPhone/Android screens, worn laptop batteries, keyboard spills, and SSD/RAM upgrades with a 90-day warranty.',
    descriptionRu:
      'Замена дисплеев, аккумуляторов, чистка системы охлаждения и апгрейд SSD с гарантией 90 дней прямо у кампуса.',
    priceRub: 2200,
    priceUnit: 'repair',
    actionMode: 'hire',
    locationHub: 'rudn',
    locationZone: 'Yugo-Zapadnaya',
    languages: ['English', 'Russian', 'Bengali', 'Urdu'],
    communities: ['bangladeshi', 'pakistani', 'indian', 'russian'],
    intentions: ['earn-money', 'just-arrived'],
    tags: ['phone repair', 'laptop repair', 'tech', 'diagnostics'],
    featured: false,
    launchPriorityCategory: 'technology-repair',
    status: 'approved',
    createdAt: '2026-03-15T10:00:00.000Z',
  },
  {
    id: 'lst_services_04',
    slug: 'bilingual-brand-web-studio',
    sellerId: 'usr_seller_services',
    marketplace: 'services',
    categoryGroup: 'creative',
    subcategory: 'Website development',
    title: 'Bilingual Brand Identity, Menu Design & Web Launch',
    titleRu: 'Дизайн бренда, меню и разработка сайтов EN/RU',
    summary: 'Logo packs, Telegram mini-menus & fast sites for campus founders and kitchens.',
    summaryRu: 'Логотипы, меню и сайты на двух языках для локальных брендов и стартапов.',
    description:
      'Launch your student brand, restaurant menu, or beauty studio online with clean EN/RU branding, Instagram templates, QR menus, and mobile-first landing pages.',
    descriptionRu:
      'Поможем запустить бизнес с нуля: логотип, прайс-лист, дизайн для соцсетей и современный двуязычный сайт.',
    priceRub: 5500,
    priceUnit: 'package',
    actionMode: 'hire',
    locationHub: 'moscow',
    locationZone: 'Central Moscow',
    languages: ['English', 'Russian', 'Arabic', 'Chinese'],
    communities: ['egyptian', 'chinese', 'nigerian', 'russian'],
    intentions: ['starting-business', 'earn-money'],
    tags: ['design', 'websites', 'branding', 'startup'],
    featured: false,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-16T10:00:00.000Z',
  },

  // ======================== 05. EVENTS ========================
  {
    id: 'lst_events_01',
    slug: 'afrobeats-amapiano-campus-night',
    sellerId: 'usr_seller_services',
    marketplace: 'events',
    categoryGroup: 'events',
    subcategory: 'International parties',
    title: 'Afrobeats, Amapiano & Francophone Campus Social Night',
    titleRu: 'Вечеринка Afrobeats, Amapiano и международный нетворк',
    summary: 'Friday night music showcase, live percussion & student meetup with VIP tables.',
    summaryRu: 'Пятничная музыкальная встреча студентов с диджеями и живым ритмом.',
    description:
      'Weekly international student social featuring top campus Afrobeats & Amapiano DJs, live talking-drum sets, street-food pop-ups, and an open welcome hour for newcomers.',
    descriptionRu:
      'Еженедельная международная вечеринка: лучшие сеты Afrobeats и Amapiano, перкуссия и знакомство с комьюнити.',
    priceRub: 800,
    priceUnit: 'ticket',
    actionMode: 'attend',
    locationHub: 'moscow',
    locationZone: 'Central Moscow',
    languages: ['English', 'French', 'Russian'],
    communities: ['nigerian', 'ghanaian', 'kenyan', 'pan-african', 'francophone'],
    intentions: ['meet-people', 'celebrate-birthday'],
    tags: ['afrobeats', 'amapiano', 'party', 'networking'],
    featured: true,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-17T10:00:00.000Z',
  },
  {
    id: 'lst_events_02',
    slug: 'salsa-bollywood-dance-workshop',
    sellerId: 'usr_seller_beauty',
    marketplace: 'events',
    categoryGroup: 'experiences',
    subcategory: 'Salsa lessons',
    title: 'Salsa, Samba & Bollywood Dance Weekend Workshop',
    titleRu: 'Мастер-класс по сальсе, самбе и болливуд-танцам',
    summary: 'Beginner-friendly studio session in Belyaevo—no partner required.',
    summaryRu: 'Дружелюбный танцевальный воркшоп у метро Беляево для любого уровня.',
    description:
      'Energetic 90-minute cultural dance workshop blending Brazilian samba & salsa footwork with vibrant Bollywood choreography. Great way to stay active and meet friends.',
    descriptionRu:
      'Яркое 90-минутное занятие с элементами сальсы, самбы и болливуд-хореографии. Отличный способ найти друзей!',
    priceRub: 650,
    priceUnit: 'seat',
    actionMode: 'attend',
    locationHub: 'belyaevo',
    locationZone: 'Belyaevo',
    languages: ['English', 'Portuguese', 'Spanish', 'Hindi', 'Russian'],
    communities: ['brazilian', 'indian', 'latin-american', 'south-asian'],
    intentions: ['meet-people'],
    tags: ['salsa', 'bollywood', 'dance', 'workshop'],
    featured: false,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-18T10:00:00.000Z',
  },
  {
    id: 'lst_events_03',
    slug: 'moscow-language-coffee-exchange',
    sellerId: 'usr_seller_services',
    marketplace: 'events',
    categoryGroup: 'events',
    subcategory: 'Language exchanges',
    title: 'Polyglot Language Exchange & Ethiopian Coffee Ceremony',
    titleRu: 'Языковой обмен и эфиопская кофейная церемония',
    summary: 'Practice Russian, Arabic, English & Chinese over freshly roasted buna.',
    summaryRu: 'Практика русского, английского, арабского и китайского за чашкой кофе.',
    description:
      'Guided Sunday afternoon language tables at a cozy lounge near RUDN, paired with a traditional Ethiopian buna coffee roasting ceremony and cultural storytelling.',
    descriptionRu:
      'Уютные воскресные встречи языкового обмена рядом с РУДН с традиционной эфиопской кофейной церемонией.',
    priceRub: 450,
    priceUnit: 'entry',
    actionMode: 'attend',
    locationHub: 'rudn',
    locationZone: 'Miklukho-Maklaya',
    languages: ['English', 'Russian', 'Arabic', 'Chinese'],
    communities: ['ethiopian', 'egyptian', 'arabic-speaking', 'russian', 'chinese'],
    intentions: ['meet-people', 'just-arrived'],
    tags: ['language exchange', 'coffee ceremony', 'meetup'],
    featured: false,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-19T10:00:00.000Z',
  },
  {
    id: 'lst_events_04',
    slug: 'multicultural-dj-mc-booking',
    sellerId: 'usr_seller_services',
    marketplace: 'events',
    categoryGroup: 'providers',
    subcategory: 'DJs',
    title: 'Multicultural Wedding & Birthday DJ, MC & Sound Gear',
    titleRu: 'Международный диджей, ведущий и звук на праздник',
    summary: 'Afrobeats, Reggaeton, Desi & Arabic playlists with wireless mics and lights.',
    summaryRu: 'Диджей на выпускной, свадьбу или день рождения с аппаратурой и светом.',
    description:
      'Professional multilingual DJ and host experienced in Nigerian weddings, Latin birthdays, South Asian sangeets, and university galas. Portable PA speakers included.',
    descriptionRu:
      'Опытный диджей и ведущий с подборками Afrobeats, Reggaeton, Desi и поп-хитов. Своя акустика и световое оборудование.',
    priceRub: 9500,
    priceUnit: 'event',
    actionMode: 'book',
    locationHub: 'moscow',
    locationZone: 'Citywide Delivery',
    languages: ['English', 'Spanish', 'Portuguese', 'Russian'],
    communities: ['nigerian', 'brazilian', 'latin-american', 'pan-african'],
    intentions: ['celebrate-birthday', 'getting-married', 'graduating'],
    tags: ['dj', 'mc', 'events', 'sound system'],
    featured: false,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-20T10:00:00.000Z',
  },

  // ======================== 06. LIVING ========================
  {
    id: 'lst_living_01',
    slug: 'svo-dme-airport-pickup-dorm',
    sellerId: 'usr_seller_services',
    marketplace: 'living',
    categoryGroup: 'arrival',
    subcategory: 'Airport pickup arrangements',
    title: 'SVO / DME / VKO Airport Pickup & Campus Check-In',
    titleRu: 'Встреча в аэропорту (SVO/DME/VKO) и помощь с заселением',
    summary: 'Friendly multilingual driver + SIM card guidance straight to your RUDN dorm.',
    summaryRu: 'Надёжный трансфер из аэропорта с помощью по сим-карте и заселению в РУДН.',
    description:
      'Zero-stress Moscow arrival package: flight tracking, luggage help, local Russian SIM/Mir card orientation, and safe direct ride to RUDN, Belyaevo, or central apartments.',
    descriptionRu:
      'Встречаем с табличкой в зале прилёта, помогаем оформить связь и довезём прямо до общежития или квартиры.',
    priceRub: 2600,
    priceUnit: 'transfer',
    actionMode: 'connect',
    locationHub: 'moscow',
    locationZone: 'Citywide Delivery',
    languages: ['English', 'French', 'Arabic', 'Chinese', 'Russian'],
    communities: ['nigerian', 'indian', 'egyptian', 'chinese', 'francophone'],
    intentions: ['just-arrived'],
    tags: ['airport pickup', 'arrival', 'sim card', 'transfer'],
    featured: true,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-21T10:00:00.000Z',
  },
  {
    id: 'lst_living_02',
    slug: 'miklukho-dorm-starter-pack',
    sellerId: 'usr_seller_services',
    marketplace: 'living',
    categoryGroup: 'arrival',
    subcategory: 'Dormitory starter packages',
    title: 'First-Week Dorm Starter Kit: Bedding, Kettle & Metro Card',
    titleRu: 'Стартовый набор для общежития: постельное, чайник, Тройка',
    summary: 'Everything needed on night one delivered to Miklukho-Maklaya dorm gates.',
    summaryRu: 'Готовый комплект для первой недели в Москве с доставкой к воротам общежития.',
    description:
      'Save hours of confusing shopping on day one: fresh pillow & duvet set, European-plug power strip, kettle, dishware basics, and step-by-step campus metro guide.',
    descriptionRu:
      'Всё нужное с первого дня: новое постельное бельё, удлинитель, чайник, посуда и подробный гид по кампусу и метро.',
    priceRub: 3900,
    priceUnit: 'kit',
    actionMode: 'connect',
    locationHub: 'rudn',
    locationZone: 'RUDN Dorms',
    languages: ['English', 'Bengali', 'Urdu', 'Russian'],
    communities: ['kenyan', 'bangladeshi', 'pakistani', 'ethiopian'],
    intentions: ['just-arrived'],
    tags: ['dorm starter', 'bedding', 'arrival', 'essentials'],
    featured: false,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-22T10:00:00.000Z',
  },
  {
    id: 'lst_living_03',
    slug: 'clinic-bank-russian-companion',
    sellerId: 'usr_seller_services',
    marketplace: 'living',
    categoryGroup: 'daily',
    subcategory: 'Everyday Russian-language assistance',
    title: 'Everyday Russian Companion for Bank, Clinic & Migration Office',
    titleRu: 'Языковое сопровождение в банк, клинику и МФЦ',
    summary: 'Bilingual student helper joins you in person or by call to translate forms.',
    summaryRu: 'Помощник с русским языком на приёме у врача, в банке или при оформлении документов.',
    description:
      'Stop stressing over complex Russian forms. Book a patient bilingual peer companion to accompany you to bank branches, polyclinics, pharmacies, or mobile carrier offices.',
    descriptionRu:
      'Сопровождение в поликлинику, банк, салон связи или нотариат, перевод документов и помощь в бытовых ситуациях.',
    priceRub: 1100,
    priceUnit: 'visit',
    actionMode: 'connect',
    locationHub: 'rudn',
    locationZone: 'Miklukho-Maklaya',
    languages: ['Russian', 'English', 'Chinese', 'French', 'Arabic'],
    communities: ['russian', 'chinese', 'francophone', 'arabic-speaking'],
    intentions: ['just-arrived', 'earn-money'],
    tags: ['translation', 'language help', 'clinic', 'bank'],
    featured: false,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-23T10:00:00.000Z',
  },
  {
    id: 'lst_living_04',
    slug: 'campus-group-buy-airport-moving',
    sellerId: 'usr_seller_food',
    marketplace: 'living',
    categoryGroup: 'community-ops',
    subcategory: 'Group buying',
    title: 'Group-Buying Groceries & End-of-Term Moving Cargo Van',
    titleRu: 'Совместные закупки и переезд вещей между общежитиями',
    summary: 'Split wholesale spice/rice orders or book a reliable van with boxes.',
    summaryRu: 'Групповые заказы продуктов по оптовым ценам и помощь с перевозкой коробок.',
    description:
      'Coordinate weekly wholesale rice, oil, and halal meat group buys across Belyaevo, or reserve a spacious cargo van with packing boxes when moving apartments or departing.',
    descriptionRu:
      'Организуем совместные закупки риса и специй для экономии и предоставляем фургон с коробками для переезда.',
    priceRub: 1500,
    priceUnit: 'trip',
    actionMode: 'connect',
    locationHub: 'belyaevo',
    locationZone: 'Troparyovo',
    languages: ['English', 'Russian', 'Urdu', 'Bengali'],
    communities: ['pakistani', 'bangladeshi', 'russian', 'nigerian'],
    intentions: ['leaving-russia', 'meet-people'],
    tags: ['group buying', 'moving', 'packing', 'shared'],
    featured: false,
    launchPriorityCategory: null,
    status: 'approved',
    createdAt: '2026-03-24T10:00:00.000Z',
  },

  // ======================== PENDING MODERATION QUEUE ========================
  {
    id: 'lst_pending_01',
    slug: 'kente-graduation-stoles-pending',
    sellerId: 'usr_seller_beauty',
    marketplace: 'shop',
    categoryGroup: 'fashion',
    subcategory: 'Traditional outfits',
    title: 'Handwoven Kente Graduation Stoles (Class of 2026)',
    titleRu: 'Тканые выпускные ленты кенте (Выпуск 2026)',
    summary: 'Authentic Ghanaian Kente graduation sashes with custom year embroidery.',
    summaryRu: 'Аутентичные ганские ленты кенте на выпускной с вышивкой года.',
    description:
      'Handwoven strip-loomed Kente stoles imported from Kumasi, finished with custom RUDN Class of 2026 gold lettering.',
    descriptionRu:
      'Оригинальные тканые выпускные шарфы кенте из Кумаси с аккуратной золотой вышивкой.',
    priceRub: 2400,
    priceUnit: 'stole',
    actionMode: 'custom',
    locationHub: 'rudn',
    locationZone: 'Miklukho-Maklaya',
    languages: ['English', 'Russian'],
    communities: ['ghanaian', 'pan-african'],
    intentions: ['graduating'],
    tags: ['kente', 'graduation', 'stole'],
    featured: false,
    launchPriorityCategory: 'traditional-fashion',
    status: 'pending',
    createdAt: '2026-03-25T10:00:00.000Z',
  },
  {
    id: 'lst_pending_02',
    slug: 'kenyan-nyama-choma-weekend-pending',
    sellerId: 'usr_seller_food',
    marketplace: 'food',
    categoryGroup: 'prepared',
    subcategory: 'African food',
    title: 'Kenyan Nyama Choma, Ugali & Kachumbari Weekend Grill',
    titleRu: 'Кенийский ньяма чома на гриле, угали и качумбари',
    summary: 'Chargrilled spiced beef platter with fresh tomato kachumbari every Saturday.',
    summaryRu: 'Ароматная говядина на гриле с угали и свежим салатом каждую субботу.',
    description:
      'Weekend East African grill platters prepared fresh on Saturdays for RUDN & Belyaevo students.',
    descriptionRu:
      'Свежие субботние порции восточноафриканского гриля для студентов РУДН и Беляево.',
    priceRub: 890,
    priceUnit: 'platter',
    actionMode: 'order',
    locationHub: 'belyaevo',
    locationZone: 'Belyaevo',
    languages: ['English', 'Swahili', 'Russian'],
    communities: ['kenyan', 'pan-african'],
    intentions: ['miss-home-food', 'meet-people'],
    tags: ['nyama choma', 'ugali', 'kenyan food'],
    featured: false,
    launchPriorityCategory: 'african-food',
    status: 'pending',
    createdAt: '2026-03-26T10:00:00.000Z',
  },
];

const SEED_AD_SLOTS: SeedAdSlot[] = [
  // 1 rail_featured
  {
    id: 'ad_featured_01',
    slotKey: 'featured-rudn-global-hub',
    title: 'RUDN Global Hub',
    placement: 'rail_featured',
    priceWeeklyRub: 4500,
    status: 'occupied',
    advertiserName: 'RUDN Global Hub',
    tagline: 'Powered by RUDN Global Hub — Campus partner spotlight',
    taglineRu: 'При поддержке RUDN Global Hub — Главный партнёр кампуса',
    badgeText: 'Campus Partner',
    ctaUrl: 'https://eng.rudn.ru',
    iconEmoji: '🌍',
    accentHex: '#1D4ED8',
    marketplaceScope: 'all',
    impressions: 1240,
    clicks: 94,
  },
  // 4 rail_grid (2 occupied, 2 open @ 2,500 RUB/wk)
  {
    id: 'ad_grid_01',
    slotKey: 'grid-afroremit-express',
    title: 'AfroRemit Campus Guide',
    placement: 'rail_grid',
    priceWeeklyRub: 2500,
    status: 'occupied',
    advertiserName: 'AfroRemit Guide',
    tagline: 'Zero-fee student remittance tips & currency desk',
    taglineRu: 'Переводы и обмен без лишних комиссий для студентов',
    badgeText: 'Sponsored',
    ctaUrl: 'https://example.org/afroremit',
    iconEmoji: '💸',
    accentHex: '#0F766E',
    marketplaceScope: 'all',
    impressions: 780,
    clicks: 41,
  },
  {
    id: 'ad_grid_02',
    slotKey: 'grid-spice-bazaar-msk',
    title: 'Global Spice Bazaar',
    placement: 'rail_grid',
    priceWeeklyRub: 2500,
    status: 'occupied',
    advertiserName: 'Global Spice Bazaar',
    tagline: '10% off halal groceries & plantains with student ID',
    taglineRu: 'Скидка 10% на халяль-продукты и плантаны по студенческому',
    badgeText: '10% Off',
    ctaUrl: 'https://example.org/spice-bazaar',
    iconEmoji: '🌶️',
    accentHex: '#B45309',
    marketplaceScope: 'food',
    impressions: 640,
    clicks: 37,
  },
  {
    id: 'ad_grid_03',
    slotKey: 'grid-open-brand-1',
    title: '+ Your brand here',
    placement: 'rail_grid',
    priceWeeklyRub: 2500,
    status: 'open',
    advertiserName: null,
    tagline: '+ Your brand here',
    taglineRu: '+ Ваш бренд здесь',
    badgeText: '2,500 ₽/wk',
    ctaUrl: null,
    iconEmoji: '✨',
    accentHex: '#4F46E5',
    marketplaceScope: 'all',
    impressions: 0,
    clicks: 0,
  },
  {
    id: 'ad_grid_04',
    slotKey: 'grid-open-brand-2',
    title: '+ Your brand here',
    placement: 'rail_grid',
    priceWeeklyRub: 2500,
    status: 'open',
    advertiserName: null,
    tagline: '+ Your brand here',
    taglineRu: '+ Ваш бренд здесь',
    badgeText: '2,500 ₽/wk',
    ctaUrl: null,
    iconEmoji: '📣',
    accentHex: '#0284C7',
    marketplaceScope: 'all',
    impressions: 0,
    clicks: 0,
  },
  // 3 rail_stack (1 occupied, 2 open @ 1,500 RUB/wk)
  {
    id: 'ad_stack_01',
    slotKey: 'stack-belyaevo-mobile',
    title: 'Belyaevo Mobile Lab',
    placement: 'rail_stack',
    priceWeeklyRub: 1500,
    status: 'occupied',
    advertiserName: 'Belyaevo Mobile Lab',
    tagline: 'Express phone screen & battery replacement in 45 min',
    taglineRu: 'Экспресс-замена экрана и батареи за 45 минут у Беляево',
    badgeText: 'Local Pro',
    ctaUrl: 'https://example.org/belyaevo-mobile',
    iconEmoji: '📱',
    accentHex: '#334155',
    marketplaceScope: 'services',
    impressions: 510,
    clicks: 29,
  },
  {
    id: 'ad_stack_02',
    slotKey: 'stack-open-1',
    title: '+ Advertise here',
    placement: 'rail_stack',
    priceWeeklyRub: 1500,
    status: 'open',
    advertiserName: null,
    tagline: '+ Advertise here',
    taglineRu: '+ Разместить рекламу',
    badgeText: '1,500 ₽/wk',
    ctaUrl: null,
    iconEmoji: '🏷️',
    accentHex: '#059669',
    marketplaceScope: 'all',
    impressions: 0,
    clicks: 0,
  },
  {
    id: 'ad_stack_03',
    slotKey: 'stack-open-2',
    title: '+ Advertise here',
    placement: 'rail_stack',
    priceWeeklyRub: 1500,
    status: 'open',
    advertiserName: null,
    tagline: '+ Advertise here',
    taglineRu: '+ Разместить рекламу',
    badgeText: '1,500 ₽/wk',
    ctaUrl: null,
    iconEmoji: '🚀',
    accentHex: '#7C3AED',
    marketplaceScope: 'all',
    impressions: 0,
    clicks: 0,
  },
];

const DEFAULT_SHOWCASE_PHOTOS: Record<MarketplaceSlug, string[]> = {
  beauty: ['/showcase/beauty-braids.svg', '/showcase/beauty-nails.svg'],
  food: ['/showcase/food-platter.svg', '/showcase/food-spices.svg'],
  shop: ['/showcase/shop-ankara.svg', '/showcase/shop-craft.svg'],
  services: ['/showcase/services-studio.svg'],
  events: ['/showcase/events-night.svg'],
  living: ['/showcase/living-dorm.svg'],
};

export function seedDatabase(db: SqlDatabase): void {
  const existingUsers = db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number };
  if (existingUsers.cnt > 0) {
    return;
  }

  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    const insertUser = db.prepare(
      `INSERT INTO users (
        id, name, email, password_hash, role, preferred_language,
        campus_zone, verified_seller, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    for (const user of SEED_USERS) {
      insertUser.run(
        user.id,
        user.name,
        user.email,
        hashPassword(user.password),
        user.role,
        user.preferredLanguage,
        user.campusZone,
        user.verifiedSeller ? 1 : 0,
        now,
      );
    }

    const insertListing = db.prepare(
      `INSERT INTO listings (
        id, slug, seller_id, marketplace, category_group, subcategory,
        title, title_ru, summary, summary_ru, description, description_ru,
        price_rub, price_unit, action_mode, location_hub, location_zone,
        languages_json, communities_json, intentions_json, tags_json, photos_json,
        featured, launch_priority_category, status, rating_avg, rating_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    for (const listing of SEED_LISTINGS) {
      const photos = listing.photos ?? (listing.featured ? DEFAULT_SHOWCASE_PHOTOS[listing.marketplace] : []);
      insertListing.run(
        listing.id,
        listing.slug,
        listing.sellerId,
        listing.marketplace,
        listing.categoryGroup,
        listing.subcategory,
        listing.title,
        listing.titleRu,
        listing.summary,
        listing.summaryRu,
        listing.description,
        listing.descriptionRu,
        listing.priceRub,
        listing.priceUnit,
        listing.actionMode,
        listing.locationHub,
        listing.locationZone,
        JSON.stringify(listing.languages),
        JSON.stringify(listing.communities),
        JSON.stringify(listing.intentions),
        JSON.stringify(listing.tags),
        JSON.stringify(photos.slice(0, 4)),
        listing.featured ? 1 : 0,
        listing.launchPriorityCategory,
        listing.status,
        0,
        0,
        listing.createdAt,
      );
    }

    const insertReview = db.prepare(
      `INSERT INTO reviews (id, listing_id, author_id, rating, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );

    const sampleReviews = [
      {
        id: 'rev_seed_01',
        listingId: 'lst_beauty_01',
        authorId: 'usr_customer_student',
        rating: 5,
        comment: 'Super neat knotless braids, finished right on schedule and zero scalp tension.',
        createdAt: '2026-03-26T12:00:00.000Z',
      },
      {
        id: 'rev_seed_02',
        listingId: 'lst_food_01',
        authorId: 'usr_customer_student',
        rating: 5,
        comment: 'Real smoky Jollof and generous suya portions. Delivered warm to RUDN Dorm 6.',
        createdAt: '2026-03-27T14:30:00.000Z',
      },
      {
        id: 'rev_seed_03',
        listingId: 'lst_food_02',
        authorId: 'usr_seller_services',
        rating: 5,
        comment: 'Authentic Hyderabadi spices and reliable lunch delivery every week.',
        createdAt: '2026-03-28T13:15:00.000Z',
      },
      {
        id: 'rev_seed_04',
        listingId: 'lst_services_01',
        authorId: 'usr_customer_student',
        rating: 4,
        comment: 'Very practical Russian clinic & banking vocabulary. Helped me in week two.',
        createdAt: '2026-03-29T16:45:00.000Z',
      },
    ];

    for (const review of sampleReviews) {
      insertReview.run(
        review.id,
        review.listingId,
        review.authorId,
        review.rating,
        review.comment,
        review.createdAt,
      );
    }

    // Sync rating_avg and rating_count from seeded reviews
    db.exec(`
      UPDATE listings
      SET
        rating_avg = COALESCE((SELECT ROUND(AVG(r.rating), 2) FROM reviews r WHERE r.listing_id = listings.id), 0),
        rating_count = (SELECT COUNT(*) FROM reviews r WHERE r.listing_id = listings.id)
    `);

    const insertBooking = db.prepare(
      `INSERT INTO bookings (
        id, listing_id, customer_id, seller_id, preferred_date,
        notes, contact_channel, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    insertBooking.run(
      'bkg_seed_01',
      'lst_food_01',
      'usr_customer_student',
      'usr_seller_food',
      '2026-04-05 18:30',
      'Two Jollof & Suya plates with extra plantains, please.',
      'Telegram @tariq_rudn',
      'accepted',
      '2026-03-28T09:00:00.000Z',
    );
    insertBooking.run(
      'bkg_seed_02',
      'lst_services_01',
      'usr_customer_student',
      'usr_seller_services',
      '2026-04-08 17:00',
      'Need 1-hour session focusing on medical clinic phrases.',
      'WhatsApp +7 999 000 1122',
      'pending',
      '2026-03-29T11:20:00.000Z',
    );

    const insertSaved = db.prepare(
      'INSERT INTO saved_items (user_id, listing_id, created_at) VALUES (?, ?, ?)',
    );
    insertSaved.run('usr_customer_student', 'lst_beauty_01', now);
    insertSaved.run('usr_customer_student', 'lst_food_02', now);
    insertSaved.run('usr_customer_student', 'lst_living_01', now);

    const insertAdSlot = db.prepare(
      `INSERT INTO ad_slots (
        id, slot_key, title, placement, price_weekly_rub, status,
        advertiser_name, tagline, tagline_ru, badge_text, cta_url,
        icon_emoji, accent_hex, marketplace_scope, impressions, clicks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    for (const slot of SEED_AD_SLOTS) {
      insertAdSlot.run(
        slot.id,
        slot.slotKey,
        slot.title,
        slot.placement,
        slot.priceWeeklyRub,
        slot.status,
        slot.advertiserName,
        slot.tagline,
        slot.taglineRu,
        slot.badgeText,
        slot.ctaUrl,
        slot.iconEmoji,
        slot.accentHex,
        slot.marketplaceScope,
        slot.impressions,
        slot.clicks,
      );
    }

    db.prepare(
      `INSERT INTO ad_inquiries (
        id, slot_key, business_name, contact_name, contact_email,
        target_url, pitch, budget_tier, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'adinq_seed_01',
      'grid-open-brand-1',
      'Nile Pastry House',
      'Youssef Karim',
      'youssef@nilepastry.example',
      'https://example.org/nile-pastry',
      'Fresh Egyptian basbousa, kunafa, and baklava boxes near RUDN campus every weekend.',
      '2,500 RUB / week',
      'new',
      '2026-03-29T15:00:00.000Z',
    );

    db.prepare(
      `INSERT INTO audit_logs (
        id, event_type, actor_user_id, actor_role, ip_address,
        target_type, target_id, outcome, detail_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'aud_seed_init',
      'SYSTEM_SEED_INITIALIZED',
      'usr_admin_mosa',
      'admin',
      '127.0.0.1',
      'database',
      'mosa',
      'success',
      JSON.stringify({ listingsCount: SEED_LISTINGS.length, adSlotsCount: SEED_AD_SLOTS.length }),
      now,
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
