(function (NS) {
  var L = NS.LAB = NS.LAB || {};

  L.PALETTES = {
    bayfront: ['Bayfront', ['#0F1E2E', '#2F4A63', '#C08A3E', '#E3E9EE', '#FAFBFC']],
    midnight: ['Midnight', ['#0C0C10', '#2B2B34', '#C9A96E', '#DEDBD4', '#F6F5F2']],
    coastline: ['Coastline', ['#0E3B43', '#1F6F78', '#B84A2C', '#DCEBEA', '#F7FBFA']],
    'palm-grove': ['Palm Grove', ['#14281D', '#355E3B', '#C9A227', '#E4EBDD', '#FAFAF5']],
    terracotta: ['Terracotta', ['#2B1D16', '#6B3E2E', '#AA522B', '#EFE3D6', '#FBF7F2']],
    skyline: ['Skyline', ['#111827', '#374151', '#2563EB', '#E5E7EB', '#F9FAFB']],
    'gallery-white': ['Gallery White', ['#111111', '#444444', '#B08D57', '#ECECEA', '#FFFFFF']],
    'sage-clay': ['Sage & Clay', ['#1F2A24', '#4A5D52', '#A6553A', '#E6EAE3', '#FAFBF8']],
    harbor: ['Harbor', ['#0B2545', '#13315C', '#F2B705', '#DCE6F2', '#F8FAFD']],
    blush: ['Blush', ['#2E2A2B', '#5E5355', '#C9897A', '#F3E7E3', '#FCF8F6']],
    desert: ['Desert', ['#2F2A24', '#6E6253', '#B88A4A', '#ECE5DA', '#FAF7F2']],
    evergreen: ['Evergreen', ['#0F2A23', '#1E4D40', '#D4AF6A', '#E3ECE7', '#F7FAF8']]
  };

  L.FONT_PACKS = {
    editorial: ['Editorial', ['DM Serif Display', 400], ['Figtree', 400], ['Figtree', 700, 0.12]],
    classic: ['Classic', ['Playfair Display', 500], ['Lora', 400], ['Montserrat', 600, 0.12]],
    modern: ['Modern', ['Montserrat', 600], ['Figtree', 400], ['Montserrat', 600, 0.12]],
    clean: ['Clean', ['Figtree', 600], ['Figtree', 400], ['Figtree', 600, 0.12]],
    gallery: ['Gallery', ['Cormorant Garamond', 500], ['Jost', 400], ['Jost', 500, 0.2]],
    studio: ['Studio', ['Manrope', 700], ['Inter', 400], ['Inter', 600, 0.12]]
  };

  L.BUTTON_PACKS = {
    'soft-rounded': ['Soft rounded', 'fill', 8],
    sharp: ['Sharp', 'fill', 0],
    pill: ['Pill', 'fill', 999],
    minimal: ['Minimal', 'fill', 4],
    editorial: ['Editorial', 'fill', 0],
    gallery: ['Gallery', 'outline', 0],
    bold: ['Bold', 'fill', 6],
    coastal: ['Coastal', 'fill', 12],
    estate: ['Estate', 'fill', 2],
    studio: ['Studio', 'fill', 6]
  };

  L.STYLES = [
    { key: 'bayfront', name: 'Bayfront', palette: 'bayfront', font: 'editorial', button: 'soft-rounded', tags: ['luxury', 'classic'], from: 'bahia' },
    { key: 'midnight', name: 'Midnight', palette: 'midnight', font: 'gallery', button: 'gallery', tags: ['luxury'], from: 'nocturno', dark: true },
    { key: 'palm-grove', name: 'Palm Grove', palette: 'palm-grove', font: 'classic', button: 'estate', tags: ['classic', 'friendly'], from: 'palma' },
    { key: 'skyline', name: 'Skyline', palette: 'skyline', font: 'studio', button: 'bold', tags: ['modern'], from: 'skyline' },
    { key: 'coastline', name: 'Coastline', palette: 'coastline', font: 'clean', button: 'coastal', tags: ['friendly'] },
    { key: 'terracotta', name: 'Terracotta', palette: 'terracotta', font: 'modern', button: 'pill', tags: ['friendly'] },
    { key: 'gallery-white', name: 'Gallery White', palette: 'gallery-white', font: 'gallery', button: 'minimal', tags: ['minimal', 'luxury'] },
    { key: 'sage-clay', name: 'Sage & Clay', palette: 'sage-clay', font: 'clean', button: 'soft-rounded', tags: ['friendly', 'minimal'] }
  ];

  L.TEMPLATES = [
    { key: 'bahia', name: 'Bahía', profile: 'Individual agent', filter: 'agent', layout: 'editorial', style: 'bayfront', goal: 'build-brand', tags: ['luxury', 'classic'],
      description: 'For individual agents: you first, then your listings and your neighborhoods.' },
    { key: 'nocturno', name: 'Nocturno', profile: 'Luxury', filter: 'luxury', layout: 'gallery', style: 'midnight', goal: 'buyer-leads', tags: ['luxury'],
      description: 'For luxury agents: big photography and a short list of exclusive listings.' },
    { key: 'palma', name: 'Palma', profile: 'Team', filter: 'team', layout: 'classic', style: 'palm-grove', goal: 'win-listings', tags: ['classic', 'friendly'],
      description: 'For teams: who you are up front, listings, and answers to the questions clients ask.' },
    { key: 'skyline', name: 'Skyline', profile: 'Pre-construction & condos', filter: 'condos', layout: 'studio', style: 'skyline', goal: 'buyer-leads', tags: ['modern'],
      description: 'For pre-construction and condos: search first, then new listings and the market.' }
  ];
  L.TEMPLATE_HOME = {
    bahia: ['hero-agent', 'listings', 'about-teaser', 'neighborhoods', 'cta'],
    nocturno: ['hero', 'listings', 'about-teaser', 'cta'],
    palma: ['hero-agent', 'listings', 'about-teaser', 'faqs', 'cta'],
    skyline: ['hero', 'listings', 'neighborhoods', 'faqs', 'cta']
  };
  L.TEMPLATE_FILTERS = [['all', 'All'], ['agent', 'Individual agent'], ['luxury', 'Luxury'], ['team', 'Team'], ['condos', 'Pre-construction & condos']];

  L.PERSONALITIES = [
    { key: 'luxury', name: 'Luxury', line: 'Refined, quiet confidence. Large photography and few words.', tone: 'luxury', photo: 'Dusk light, water and architecture' },
    { key: 'classic', name: 'Classic', line: 'Trusted and established. Serif headlines and a measured voice.', tone: 'professional', photo: 'Daylight homes and streets' },
    { key: 'friendly', name: 'Friendly', line: 'Warm and close to the neighborhood. Plain, welcoming language.', tone: 'warm', photo: 'Homes, gardens and community' },
    { key: 'modern', name: 'Modern', line: 'Direct and energetic. Clean type, strong contrast, clear calls to action.', tone: 'bold', photo: 'Towers, glass and skyline' },
    { key: 'minimal', name: 'Minimal', line: 'Calm and essential. White space, few colors, short texts.', tone: 'professional', photo: 'Interiors and clean architecture' }
  ];

  L.PAGES = [
    { key: 'home', name: 'Home', note: 'Always included', required: true, group: 'template' },
    { key: 'about', name: 'About', note: 'Your story and how you work', group: 'template' },
    { key: 'contact', name: 'Contact', note: 'Form, phone and office', group: 'template' },
    { key: 'search', name: 'Search', note: 'IDX search with your cPanel filters', group: 'idx' },
    { key: 'exclusive', name: 'Exclusive Listings', note: 'Your own listings from IDX', group: 'idx' },
    { key: 'sold', name: 'Sold Properties', note: 'Your recent sales from IDX', group: 'idx' },
    { key: 'neighborhoods', name: 'Neighborhoods', note: 'One page per market', soon: true },
    { key: 'blog', name: 'Blog', note: 'Market updates', soon: true },
    { key: 'valuation', name: 'Home Valuation', note: 'Seller lead form', soon: true }
  ];

  L.BUSINESS_TYPES = [['agent', 'Individual agent'], ['team', 'Team']];
  L.SPECIALTIES = [['luxury', 'Luxury homes'], ['waterfront', 'Waterfront'], ['condos', 'Condos'], ['pre-construction', 'New developments']];
  L.AUDIENCES = [['buyers', 'Buyers'], ['sellers', 'Sellers'], ['international', 'International buyers'], ['investors', 'Investors'], ['first-time-buyers', 'First-time buyers'], ['families', 'Families']];
  L.GOALS = [
    ['buyer-leads', 'Get buyer leads', 'Search and listings lead the home page'],
    ['win-listings', 'Win listings', 'Recent sales and a seller offer lead the home page'],
    ['build-brand', 'Build my brand', 'Your story and profile lead the home page']
  ];

  L.CPANEL = {
    name: 'Jane Rivera', firstName: 'Jane', lastName: 'Rivera', email: 'jane@example.com', phone: '+1 (305) 555-0142',
    office: '1500 Bay Rd, Miami Beach, FL 33139', city: 'Miami Beach', broker: 'Demo Broker LLC', license: '',
    social: { instagram: 'instagram.com/janerivera.realtor', facebook: 'facebook.com/janerivera.realtor', linkedin: '', youtube: '' },
    idx: { filter: 'Miami Beach, FL · For sale · Residential and condos', leadEmail: 'jane@example.com' },
    subdomain: 'jane-rivera'
  };

  L.IMAGE_GROUPS = [
    { key: 'hero', name: 'Hero and backgrounds', items: [8, 4, 0, 2, 10, 3] },
    { key: 'property', name: 'Homes and buildings', items: [0, 1, 4, 3, 10, 5, 6, 7] },
    { key: 'community', name: 'Communities and streets', items: [1, 3, 5, 7, 2] },
    { key: 'concept', name: 'Conceptual', items: [9, 6, 2] }
  ];
  L.PERSONALITY_IMAGES = { luxury: [8, 4, 10], classic: [2, 1, 3], friendly: [2, 5, 1], modern: [0, 9, 6], minimal: [10, 3, 6] };
})(window.IDXAI = window.IDXAI || {});
