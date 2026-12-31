export interface I18nDictionary {
  brand: {
    name: string;
    badge: string;
    tagline: string;
    motto: string;
  };
  nav: {
    home: string;
    allListings: string;
    myList: string;
    advertise: string;
    marketplacesLabel: string;
    discoverByLabel: string;
    portalsLabel: string;
    communitiesLabel: string;
    intentionsLabel: string;
    sellerStudio: string;
    adminConsole: string;
    newBadge: string;
    openMenu: string;
    closeMenu: string;
    collapseSidebar: string;
    expandSidebar: string;
  };
  topbar: {
    searchPlaceholder: string;
    searchShortcut: string;
    locationLabel: string;
    saved: string;
    switchLang: string;
    lightMode: string;
    darkMode: string;
    signIn: string;
    signOut: string;
    account: string;
  };
  hero: {
    eyebrow: string;
    titlePrefix: string;
    titleHighlight: string;
    titleSuffix: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    liveIndicator: string;
    marketplacesCount: string;
    categoriesCount: string;
    communitiesCount: string;
  };
  actions: {
    open: string;
    save: string;
    saved: string;
    book: string;
    order: string;
    buy: string;
    rent: string;
    custom: string;
    hire: string;
    attend: string;
    connect: string;
    submit: string;
    cancel: string;
    close: string;
    apply: string;
    reset: string;
    edit: string;
    delete: string;
    approve: string;
    reject: string;
    pause: string;
    search: string;
    filter: string;
    viewAll: string;
    back: string;
    backToHome: string;
    learnMore: string;
  };
  filters: {
    searchPlaceholder: string;
    allMarketplaces: string;
    allLocations: string;
    allCommunities: string;
    allLanguages: string;
    allActions: string;
    featuredOnly: string;
    clearFilters: string;
    resultsSingular: string;
    resultsPlural: string;
    noResultsTitle: string;
    noResultsSubtitle: string;
  };
  listing: {
    featured: string;
    verified: string;
    verifiedProvider: string;
    provider: string;
    reviews: string;
    noReviewsYet: string;
    writeReview: string;
    rating: string;
    commentPlaceholder: string;
    submitReview: string;
    reviewPosted: string;
    priceFrom: string;
    languages: string;
    communities: string;
    intentions: string;
    location: string;
    category: string;
    bookOrContact: string;
    preferredDate: string;
    preferredDatePlaceholder: string;
    contactChannel: string;
    notes: string;
    notesPlaceholder: string;
    sendRequest: string;
    requestSentTitle: string;
    requestSentBody: string;
    signInToBook: string;
    signInToReview: string;
    savedAdded: string;
    savedRemoved: string;
  };
  auth: {
    signInTab: string;
    registerTab: string;
    signInTitle: string;
    signInSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    email: string;
    emailPlaceholder: string;
    password: string;
    passwordPlaceholder: string;
    fullName: string;
    fullNamePlaceholder: string;
    role: string;
    roleCustomer: string;
    roleSeller: string;
    preferredLanguage: string;
    campusZone: string;
    submitLogin: string;
    submitRegister: string;
    switchToRegister: string;
    switchToLogin: string;
    demoAccountsTitle: string;
    demoAccountsNote: string;
    demoStudent: string;
    demoSeller: string;
    demoAdmin: string;
    localDemoBadge: string;
    welcomeBack: string;
    accountCreated: string;
    loggedOut: string;
  };
  adsRail: {
    headerTitle: string;
    liveTag: string;
    advertiseLink: string;
    poweredBy: string;
    sponsoredBy: string;
    campusPartners: string;
    advertiseHere: string;
    yourBrandHere: string;
    weeklySuffix: string;
    openSlotHint: string;
    footerNote: string;
    bookSlotCta: string;
  };
  advertiseModal: {
    title: string;
    subtitle: string;
    slotSelect: string;
    businessName: string;
    businessNamePlaceholder: string;
    contactName: string;
    contactNamePlaceholder: string;
    contactEmail: string;
    contactEmailPlaceholder: string;
    targetUrl: string;
    targetUrlPlaceholder: string;
    budgetTier: string;
    pitch: string;
    pitchPlaceholder: string;
    submitInquiry: string;
    successTitle: string;
    successBody: string;
    done: string;
  };
  commandPalette: {
    placeholder: string;
    emptyText: string;
    footerHint: string;
    groupMarketplaces: string;
    groupIntentions: string;
    groupCommunities: string;
    groupLocations: string;
    groupListings: string;
    groupQuickActions: string;
  };
  dashboards: {
    sellerTitle: string;
    sellerSubtitle: string;
    newListing: string;
    myListings: string;
    incomingBookings: string;
    adminTitle: string;
    adminSubtitle: string;
    moderationQueue: string;
    adSlotsManager: string;
    adInquiries: string;
    auditLogs: string;
  };
  status: {
    pending: string;
    accepted: string;
    completed: string;
    cancelled: string;
    approved: string;
    rejected: string;
    paused: string;
    occupied: string;
    open: string;
    new: string;
  };
  common: {
    loading: string;
    errorGeneric: string;
    retry: string;
    rubSymbol: string;
    perWeek: string;
    yes: string;
    no: string;
    all: string;
  };
  phrases?: Record<string, string>;
}

export const en: I18nDictionary = {
  brand: {
    name: 'MOSA',
    badge: '6-IN-1',
    tagline: 'One Multicultural Marketplace Platform',
    motto: 'Built for international students & communities around RUDN & Moscow.',
  },
  nav: {
    home: 'Home',
    allListings: 'All listings',
    myList: 'My list',
    advertise: 'Advertise',
    marketplacesLabel: '6 MARKETPLACES',
    discoverByLabel: 'DISCOVER BY',
    portalsLabel: 'PORTALS',
    communitiesLabel: 'Communities (16)',
    intentionsLabel: 'What to do today (10)',
    sellerStudio: 'Seller Studio',
    adminConsole: 'Admin Console',
    newBadge: 'NEW',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
    collapseSidebar: 'Collapse sidebar',
    expandSidebar: 'Expand sidebar',
  },
  topbar: {
    searchPlaceholder: 'Search anything...',
    searchShortcut: 'Ctrl+K',
    locationLabel: 'Location hub',
    saved: 'Saved',
    switchLang: 'Switch language',
    lightMode: 'Light mode',
    darkMode: 'Dark mode',
    signIn: 'Sign in',
    signOut: 'Sign out',
    account: 'Account',
  },
  hero: {
    eyebrow: 'MOSA CAMPUS NETWORK',
    titlePrefix: 'One trusted',
    titleHighlight: 'multicultural ecosystem',
    titleSuffix: 'for campus & city life.',
    subtitle:
      'Find African braiders, home-cooked dishes, halal groceries, language tutors, cultural events, and arrival support around RUDN, Belyaevo, and Moscow.',
    primaryCta: 'Explore all 6 marketplaces',
    secondaryCta: 'What do you need today?',
    liveIndicator: 'Live campus directory',
    marketplacesCount: 'Marketplaces',
    categoriesCount: 'Subcategories',
    communitiesCount: 'Communities',
  },
  actions: {
    open: 'Open',
    save: 'Save',
    saved: 'Saved',
    book: 'Book',
    order: 'Order',
    buy: 'Buy',
    rent: 'Rent',
    custom: 'Custom request',
    hire: 'Hire',
    attend: 'Attend',
    connect: 'Connect',
    submit: 'Submit',
    cancel: 'Cancel',
    close: 'Close',
    apply: 'Apply',
    reset: 'Reset',
    edit: 'Edit',
    delete: 'Delete',
    approve: 'Approve',
    reject: 'Reject',
    pause: 'Pause',
    search: 'Search',
    filter: 'Filter',
    viewAll: 'View all',
    back: 'Back',
    backToHome: 'Back to home',
    learnMore: 'Learn more',
  },
  filters: {
    searchPlaceholder: 'Search listings, providers, tags...',
    allMarketplaces: 'All marketplaces',
    allLocations: 'All locations',
    allCommunities: 'All communities',
    allLanguages: 'Any language',
    allActions: 'Any action',
    featuredOnly: 'Featured only',
    clearFilters: 'Clear filters',
    resultsSingular: 'listing',
    resultsPlural: 'listings',
    noResultsTitle: 'No matching listings found',
    noResultsSubtitle: 'Try clearing a filter or searching across all 6 marketplaces.',
  },
  listing: {
    featured: 'Featured',
    verified: 'Verified',
    verifiedProvider: 'Verified provider',
    provider: 'Provider',
    reviews: 'Reviews',
    noReviewsYet: 'No reviews yet. Be the first student to leave feedback!',
    writeReview: 'Leave a review',
    rating: 'Rating',
    commentPlaceholder: 'Share your experience with punctuality, quality, or communication...',
    submitReview: 'Post review',
    reviewPosted: 'Thank you — your review is live!',
    priceFrom: 'From',
    languages: 'Languages',
    communities: 'Communities',
    intentions: 'Helpful when',
    location: 'Location',
    category: 'Category',
    bookOrContact: 'Request booking / contact',
    preferredDate: 'Preferred date or time',
    preferredDatePlaceholder: 'e.g. Saturday 15:00 or Tomorrow evening',
    contactChannel: 'Preferred contact channel',
    notes: 'Message to provider',
    notesPlaceholder: 'Describe what you need, dorm/metro pickup details, or questions...',
    sendRequest: 'Send request',
    requestSentTitle: 'Request sent!',
    requestSentBody: 'The provider will review your request and reply via your preferred channel.',
    signInToBook: 'Sign in to send a booking or order request',
    signInToReview: 'Sign in to leave a verified review',
    savedAdded: 'Saved to My list',
    savedRemoved: 'Removed from My list',
  },
  auth: {
    signInTab: 'Sign in',
    registerTab: 'Create account',
    signInTitle: 'Welcome back to MOSA',
    signInSubtitle: 'Save favorite providers, book services, and manage your listings.',
    registerTitle: 'Join the MOSA community',
    registerSubtitle: 'One account for all 6 marketplaces across RUDN, Belyaevo & Moscow.',
    email: 'Email address',
    emailPlaceholder: 'you@example.com',
    password: 'Password',
    passwordPlaceholder: 'At least 8 characters',
    fullName: 'Full name',
    fullNamePlaceholder: 'e.g. Amara Okafor',
    role: 'Account type',
    roleCustomer: 'Student / Customer',
    roleSeller: 'Provider / Seller',
    preferredLanguage: 'Preferred UI language',
    campusZone: 'Primary campus or city zone',
    submitLogin: 'Sign in',
    submitRegister: 'Create account',
    switchToRegister: "Don't have an account? Create one",
    switchToLogin: 'Already have an account? Sign in',
    demoAccountsTitle: 'One-click local demo accounts',
    demoAccountsNote: 'Testing only — fills seeded local sandbox credentials.',
    demoStudent: 'Student Demo',
    demoSeller: 'Seller Demo',
    demoAdmin: 'Admin Demo',
    localDemoBadge: 'LOCAL DEMO',
    welcomeBack: 'Signed in successfully',
    accountCreated: 'Account created — welcome to MOSA!',
    loggedOut: 'Signed out',
  },
  adsRail: {
    headerTitle: 'Sponsored',
    liveTag: 'LIVE',
    advertiseLink: 'Advertise →',
    poweredBy: 'FEATURED PARTNER',
    sponsoredBy: 'SPONSORED BY',
    campusPartners: 'CAMPUS PARTNERS',
    advertiseHere: 'Advertise here',
    yourBrandHere: 'Your brand here',
    weeklySuffix: '/wk',
    openSlotHint: 'Reach 10k+ students',
    footerNote: 'Support local multicultural creators & reach RUDN + Moscow students.',
    bookSlotCta: '+ Book an ad slot',
  },
  advertiseModal: {
    title: 'Sponsor a MOSA Placement',
    subtitle: 'Promote your salon, kitchen, grocery store, event, or student service across MOSA.',
    slotSelect: 'Select placement slot',
    businessName: 'Business or brand name',
    businessNamePlaceholder: 'e.g. Mama Africa Kitchen RUDN',
    contactName: 'Contact person',
    contactNamePlaceholder: 'Your name',
    contactEmail: 'Contact email',
    contactEmailPlaceholder: 'hello@brand.com',
    targetUrl: 'Destination link (URL or Telegram)',
    targetUrlPlaceholder: 'https://t.me/yourbrand',
    budgetTier: 'Campaign duration / tier',
    pitch: 'Short tagline & offer for students',
    pitchPlaceholder: 'Describe your offer, student discount, or location near RUDN...',
    submitInquiry: 'Submit sponsorship inquiry',
    successTitle: 'Inquiry received!',
    successBody: 'Our campus partnerships team will review your slot request and follow up shortly.',
    done: 'Done',
  },
  commandPalette: {
    placeholder: 'Search marketplaces, dishes, braiders, communities, or locations...',
    emptyText: 'No instant matches found. Try searching another keyword.',
    footerHint: '↑↓ to navigate · Enter to open · Esc to close',
    groupMarketplaces: 'Marketplaces',
    groupIntentions: 'What to do today',
    groupCommunities: 'Communities',
    groupLocations: 'Location Hubs',
    groupListings: 'Live Listings',
    groupQuickActions: 'Quick Navigation',
  },
  dashboards: {
    sellerTitle: 'Seller Studio',
    sellerSubtitle: 'Manage your storefronts, pricing, and student booking requests.',
    newListing: 'New listing',
    myListings: 'My listings',
    incomingBookings: 'Incoming requests',
    adminTitle: 'Admin Console',
    adminSubtitle: 'Moderate listings, approve ad placements, and inspect platform audit logs.',
    moderationQueue: 'Moderation queue',
    adSlotsManager: 'Ad slots',
    adInquiries: 'Ad inquiries',
    auditLogs: 'Audit logs',
  },
  status: {
    pending: 'Pending',
    accepted: 'Accepted',
    completed: 'Completed',
    cancelled: 'Cancelled',
    approved: 'Approved',
    rejected: 'Rejected',
    paused: 'Paused',
    occupied: 'Active',
    open: 'Open',
    new: 'New',
  },
  common: {
    loading: 'Loading...',
    errorGeneric: 'Something went wrong. Please try again.',
    retry: 'Retry',
    rubSymbol: '₽',
    perWeek: '/ week',
    yes: 'Yes',
    no: 'No',
    all: 'All',
  },
};
