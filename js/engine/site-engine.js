/*
 * Motor determinista del asistente. Sin DOM.
 *  - Reglas portadas de @idx/ai: defaultGoal, defaultTone, scoreLook/recommendLooks.
 *  - compose(): receta -> configuración JSON del sitio (páginas, secciones, header/footer, estilo).
 *  - Store: operaciones validadas sobre el JSON, historial con undo/redo y persistencia local.
 *  - parseIntent(): intenciones soportadas del chat -> operaciones.
 */
(function (NS) {
  var uid = 0;
  function id(p) { uid += 1; return p + '-' + uid; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ── Reglas de @idx/ai (schemas.ts, looks.ts) ─────────────────────────── */
  NS.defaultGoal = function (clients) {
    return clients.length === 1 && clients[0] === 'sellers' ? 'win-listings' : 'buyer-leads';
  };
  NS.defaultTone = function (focus) { return focus.indexOf('luxury') >= 0 ? 'luxury' : 'professional'; };
  NS.recommendLooks = function (tone, focus) {
    var ranked = Object.keys(NS.PRESET_META).map(function (k) {
      var tags = NS.PRESET_META[k].tags, tt = NS.TONE_TAGS[tone], score = 0;
      tags.forEach(function (tag) {
        var i = tt.indexOf(tag);
        if (i >= 0) score += 2 * (tt.length - i);
        focus.forEach(function (f) { if (NS.FOCUS_TAGS[f].indexOf(tag) >= 0) score += 1; });
      });
      return { key: k, score: score };
    });
    ranked.sort(function (a, b) { return b.score - a.score || (a.key < b.key ? -1 : 1); });
    return ranked.map(function (r) { return r.key; });
  };

  /* ── Esquemas validados (cms-elements) ──────────────────────────────── */
  var LISTINGS_LIMITS = { pageSize: [4, 24], columns: [1, 4] };
  NS.LISTINGS_LIMITS = LISTINGS_LIMITS;
  var SCHEMES = ['lightest', 'light', 'accent', 'dark', 'darkest'];
  NS.SCHEMES = SCHEMES;

  /* Estilo y tono fusionados en el onboarding: cada Style Preset aporta su tono (schemas.ts TONES). */
  NS.STYLE_TONE = { bahia: 'professional', nocturno: 'luxury', palma: 'warm', skyline: 'bold' };
  /* Filtros de muestra para la vista previa. Listings no tiene filtros en cms-elements: propuesta de producto. */
  NS.FOCUS_FILTER = { luxury: { minPrice: 1000000 }, condos: { type: 'Condominium' }, residential: { type: 'house' }, developments: { type: 'Condominium' } };
  NS.WATERFRONT_HOMES = [0, 1, 3, 4, 5, 7];
  NS.homesFor = function (filter) {
    var idx = NS.HOMES.map(function (h, i) { return i; });
    if (!filter) return idx;
    var out = idx.filter(function (i) {
      var h = NS.HOMES[i];
      if (filter.minPrice && h.price < filter.minPrice) return false;
      if (filter.type === 'Condominium' && h.type !== 'Condominium') return false;
      if (filter.type === 'house' && h.type === 'Condominium') return false;
      if (filter.waterfront && NS.WATERFRONT_HOMES.indexOf(i) < 0) return false;
      return true;
    });
    if (filter.minPrice) out.sort(function (a, b) { return NS.HOMES[b].price - NS.HOMES[a].price; });
    return out.length ? out : idx;
  };
  NS.KNOWN_NEIGHBORHOODS = function (market) { return NEIGHBORHOODS[market] || null; };

  var NEIGHBORHOODS = {
    'Miami Beach': ['South Beach', 'Mid-Beach', 'North Beach', 'Bay Harbor Islands'],
    Miami: ['Brickell', 'Coconut Grove', 'Edgewater', 'Coral Way']
  };

  function makeSection(role, page, answers, recipeKey) {
    var tone = answers.tone, s = { id: id('sec'), role: role, page: page, hidden: false, styles: { scheme: 'lightest', align: 'left' }, content: {} };
    var copy = function (r) { return NS.copyFor(r, answers, tone); };
    var goal = answers.goal;
    switch (role) {
      case 'hero': case 'hero-agent':
        s.section = role === 'hero-agent' ? 'hero-agent-intro' : 'hero-full-image';
        s.content = copy(role); s.content.image = { kind: 'sample', index: NS.SCENE_FOR[answers.focusKey] != null ? NS.SCENE_FOR[answers.focusKey] : (goal === 'win-listings' ? 2 : 4) };
        if (answers.focusKey === 'team') s.content.eyebrow = answers.fullName + ' & Team \u00b7 ' + answers.mainMarket;
        if (answers.clients.indexOf('international') >= 0) {
          s.content.subheadline = 'Buying from abroad? Explore ' + answers.mainMarket + ' homes, tour them virtually and close with a local guide on your side.';
          if (!s.content.search) s.content.ctaLabel = 'Schedule a virtual tour';
        }
        var lay = (NS.PRESET_META[answers.style] || {}).layout;
        s.styles.scheme = 'darkest'; s.styles.align = role === 'hero' && (lay === 'gallery' || lay === 'classic') ? 'center' : 'left';
        if (goal === 'buyer-leads') s.content.search = true;
        break;
      case 'listings':
      case 'listings:sold':
        var sold = role === 'listings:sold';
        s.role = 'listings'; s.section = 'listings-grid';
        s.content = { title: sold ? 'Recent sales' : 'Featured properties', source: sold ? 'sold' : 'exclusive', layout: 'grid', pageSize: sold ? 4 : 8, sort: 'newest', showCount: false, viewAll: { label: sold ? 'View all sold' : 'View all listings', style: 'secondary' } };
        s.styles = { scheme: 'lightest', columns: { desktop: 4, tablet: 2, mobile: 1 }, gap: 14 };
        if (!sold && NS.FOCUS_FILTER[answers.focusKey]) {
          s.content.filter = clone(NS.FOCUS_FILTER[answers.focusKey]);
          s.content.title = ({ luxury: 'Luxury properties', condos: 'Featured condos', residential: 'Homes for sale', developments: 'New condos' })[answers.focusKey];
        }
        break;
      case 'property-search':
        s.section = 'property-search-band'; s.content = copy(role);
        s.content.defaultMode = 'sale'; s.content.placeholder = 'Enter an address, city, zip code or MLS number'; s.content.advancedLabel = '+ Advanced search options';
        s.styles.scheme = 'light'; break;
      case 'neighborhoods':
        s.section = 'neighborhoods-cards'; s.content = copy(role);
        var names = answers.neighborhoods || NEIGHBORHOODS[answers.mainMarket];
        if (!names || !names.length) return null;
        s.content.items = names.slice(0, 4).map(function (n, i) { return { name: n, image: { kind: 'sample', index: [1, 3, 5, 7][i % 4] } }; });
        break;
      case 'about-teaser':
        s.section = 'about-card'; s.content = copy(role); s.styles.scheme = 'light'; break;
      case 'about':
        s.section = 'about-photo'; s.content = copy(role); break;
      case 'stats':
        s.section = 'stats'; s.content = copy(role);
        s.content.items = [
          { value: answers.mainMarket, label: 'Main market' },
          { value: (answers.focus.length ? answers.focus : ['residential']).slice(0, 2).map(function (f) { return (NS.FOCUS.filter(function (x) { return x[0] === f; })[0] || [0, 'Residential'])[1]; }).join(' \u00b7 '), label: 'Specialty' },
          { value: answers.clients.map(function (c) { return (NS.CLIENTS.filter(function (x) { return x[0] === c; })[0] || [0, c])[1]; }).join(' \u00b7 ') || 'Buyers \u00b7 Sellers', label: 'Clients' }
        ];
        s.styles.scheme = 'accent'; break;
      case 'testimonials':
        s.section = 'testimonial-quote-grid'; s.content = copy(role); s.content.sample = true;
        s.content.items = [
          { quote: 'Clear advice at every step and always a quick answer. We closed on time and stress-free.', author: 'Client name' },
          { quote: 'Knew the buildings, the HOAs and the right price. We felt in good hands from day one.', author: 'Client name' }
        ];
        break;
      case 'home-valuation':
        s.section = 'home-valuation'; s.content = copy(role); s.styles.scheme = 'light'; break;
      case 'cta':
        s.section = goal === 'win-listings' ? 'cta-market-report' : 'cta-banner'; s.content = copy(role); s.styles.scheme = 'dark'; break;
      case 'page-header':
        s.section = 'page-header'; s.content = copy('page-header:' + page); s.styles.scheme = 'light'; break;
      case 'contact-form':
        s.section = 'contact-form-details'; s.content = copy(role); break;
      case 'contact-info':
        s.section = 'contact-agent-card'; s.content = {}; s.styles.scheme = 'light'; break;
      case 'faqs':
        s.section = 'faqs'; s.content = copy(role);
        s.content.items = [
          { q: 'How do we start?', a: 'Send a message or call. We set a short call to understand your goals and timing.' },
          { q: 'Do you work with buyers and sellers?', a: 'Yes. Each plan is built around your situation.' }
        ];
        break;
      case 'developments':
        s.section = 'development-showcase'; s.styles.scheme = 'light';
        s.content = { eyebrow: 'New development', title: 'Pre-construction in ' + answers.mainMarket, body: 'Early access to floor plans, pricing and reservations, with guidance from contract to closing.', features: ['Floor plans and pricing on request', 'Reservation and deposit guidance', 'Updates through construction'], ctaLabel: 'Register your interest', image: { kind: 'sample', index: 9 } };
        break;
      case 'faqs-international':
        s.role = 'faqs'; s.section = 'faqs';
        s.content = { title: 'Buying from abroad', items: [
          { q: 'Can I buy without being in ' + answers.mainMarket + '?', a: 'Yes. Tours can be virtual, and documents can be reviewed and signed remotely with your attorney and title company.' },
          { q: 'Where do I start?', a: 'Tell me your budget, the areas you like and your timeline. I will send a short list and set up virtual tours.' },
          { q: 'Who else will I work with?', a: 'I coordinate with your lender or bank, attorney, title company and inspector so you have one point of contact.' }] };
        break;
      case 'featured':
        s.section = 'featured-property'; s.styles.scheme = 'darkest';
        s.content = { eyebrow: 'Featured listing', index: 4, ctaLabel: 'Schedule a showing' };
        break;
      case 'campaign':
        s.section = 'campaign-hero'; s.styles.scheme = 'darkest';
        s.content = { eyebrow: 'Open house', title: 'Open house this weekend', when: '', subtitle: 'Tour the home, meet ' + answers.fullName.split(' ')[0] + ' and get your questions answered.', ctaLabel: 'RSVP', index: 4 };
        break;
      case 'mortgage':
        s.section = 'mortgage-calculator'; s.content = { title: 'Mortgage Calculator', price: 500000, ratePct: 7, downPct: 20, termYears: 30, taxesMonthly: 0, hoaMonthly: 0 }; s.styles.scheme = 'light'; break;
      case 'map-search':
        s.section = 'map-search'; s.content = { defaultMode: 'sale', defaultView: 'map', showSold: false }; break;
      default:
        return null;
    }
    return s;
  }
  NS.makeSection = makeSection;

  NS.compose = function (answers, ctx) {
    ctx = ctx || {};
    var recipe = NS.RECIPES[answers.goal], omitted = [];
    var site = {
      meta: { recipe: answers.goal, recipeVersion: recipe.version, stylePreset: answers.style, tone: answers.tone, header: recipe.header, footer: recipe.footer, status: 'draft' },
      profile: clone(ctx.profile || NS.AGENT), answers: clone(answers),
      brokerage: ctx.brokerage ? clone(ctx.brokerage) : null,
      listingSource: ctx.listingSource ? clone(ctx.listingSource) : null,
      navigation: [
        { id: 'nav-home', label: 'Home', page: 'home', visible: true },
        { id: 'nav-search', label: 'Search', page: 'search', visible: true },
        { id: 'nav-exclusive', label: 'Exclusive Listings', page: 'exclusive', visible: true },
        { id: 'nav-sold', label: 'Sold Properties', page: 'sold', visible: true },
        { id: 'nav-about', label: 'About', page: 'about', visible: true },
        { id: 'nav-contact', label: 'Contact', page: 'contact', visible: true }
      ],
      pages: [],
      settings: { siteName: answers.fullName, subdomain: answers.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-'), seoTitle: answers.fullName + ' | ' + answers.mainMarket + ' Real Estate', seoDescription: '', gtmId: '' }
    };
    ['home', 'about', 'contact'].forEach(function (p) {
      var page = { kind: p, title: p.charAt(0).toUpperCase() + p.slice(1), system: false, sections: [] };
      var roles = recipe.pages[p].filter(function (r) { return r !== 'testimonials' && r !== 'press' && r !== 'video'; });
      if (p === 'home') {
        var at = function (role) { var i = roles.indexOf('cta'); roles.splice(i < 0 ? roles.length : i, 0, role); };
        if (answers.focusKey === 'developments') roles.splice(1, 0, 'developments');
        if ((answers.clients.indexOf('sellers') >= 0) && roles.indexOf('home-valuation') < 0) at('home-valuation');
        if (answers.clients.indexOf('international') >= 0) at('faqs-international');
      }
      recipe.pages[p].forEach(function (r) { if (r === 'testimonials' && p === 'home') omitted.push('client reviews'); });
      roles.forEach(function (role) {
        var s = makeSection(role, p, answers, answers.goal);
        if (s) page.sections.push(s); else omitted.push(role);
      });
      site.pages.push(page);
    });
    var sys = [['search', 'Search', 'map-search'], ['exclusive', 'Exclusive Listings', 'listings'], ['sold', 'Sold Properties', 'listings:sold']];
    sys.forEach(function (x) {
      var s = makeSection(x[2], x[0], answers);
      if (s.content.filter) { delete s.content.filter; s.content.title = x[1]; }
      if (x[0] !== 'search') { s.content.pageSize = 12; s.content.showCount = true; s.content.viewAll = null; s.content.title = x[1]; }
      site.pages.push({ kind: x[0], title: x[1], system: true, sections: [s] });
    });
    site.meta.omitted = omitted.filter(function (v, i, a) { return a.indexOf(v) === i; });
    return site;
  };

  /* ── Operaciones validadas ──────────────────────────────────────────── */
  function findSection(site, sid) {
    for (var i = 0; i < site.pages.length; i++) {
      var p = site.pages[i];
      for (var j = 0; j < p.sections.length; j++) if (p.sections[j].id === sid) return { page: p, index: j, section: p.sections[j] };
    }
    return null;
  }
  NS.findSection = findSection;

  var OPS = {
    setContent: function (site, op) {
      var f = findSection(site, op.section); if (!f) throw new Error('section not found');
      Object.keys(op.values).forEach(function (k) {
        var v = op.values[k];
        if (typeof v === 'string' && v.length > 600) throw new Error(k + ' too long');
        f.section.content[k] = v;
      });
    },
    setStyle: function (site, op) {
      var f = findSection(site, op.section); if (!f) throw new Error('section not found');
      if (op.values.scheme && SCHEMES.indexOf(op.values.scheme) < 0) throw new Error('unknown scheme');
      if (op.values.align && ['left', 'center'].indexOf(op.values.align) < 0) throw new Error('bad align');
      Object.keys(op.values).forEach(function (k) { f.section.styles[k] = op.values[k]; });
    },
    setListings: function (site, op) {
      var f = findSection(site, op.section); if (!f || f.section.role !== 'listings') throw new Error('not a listings section');
      var c = f.section.content, v = op.values;
      if (v.source != null) { if (['exclusive', 'sold'].indexOf(v.source) < 0) throw new Error('source'); c.source = v.source; }
      if (v.layout != null) { if (['grid', 'list', 'carousel'].indexOf(v.layout) < 0) throw new Error('layout'); c.layout = v.layout; }
      if (v.pageSize != null) { var n = Math.round(v.pageSize); if (n < LISTINGS_LIMITS.pageSize[0] || n > LISTINGS_LIMITS.pageSize[1]) throw new Error('Listings shows between 4 and 24 properties'); c.pageSize = n; }
      if (v.columns != null) { var col = Math.round(v.columns); if (col < 1 || col > 4) throw new Error('Columns go from 1 to 4'); f.section.styles.columns.desktop = col; }
      if (v.showCount != null) c.showCount = !!v.showCount;
      if (v.title != null) c.title = String(v.title).slice(0, 80);
      if (v.filter !== undefined) {
        if (v.filter !== null && (typeof v.filter !== 'object' || Object.keys(v.filter).some(function (k) { return ['minPrice', 'type', 'waterfront'].indexOf(k) < 0; }))) throw new Error('Unsupported listings filter');
        c.filter = v.filter;
      }
    },
    setHidden: function (site, op) { var f = findSection(site, op.section); if (!f) throw new Error('section not found'); f.section.hidden = !!op.hidden; },
    moveSection: function (site, op) {
      var f = findSection(site, op.section); if (!f) throw new Error('section not found');
      var to = f.index + op.delta, arr = f.page.sections;
      if (to < 0 || to >= arr.length) throw new Error('Cannot move further');
      if (f.page.kind === 'home' && (to === 0 || arr[to].role === 'hero' || arr[to].role === 'hero-agent')) throw new Error('The hero stays first');
      arr.splice(f.index, 1); arr.splice(to, 0, f.section);
    },
    addSection: function (site, op) {
      var page = site.pages.filter(function (p) { return p.kind === op.page; })[0]; if (!page) throw new Error('page');
      var role = op.role === 'listings:sold' ? 'listings' : op.role, src = op.role === 'listings:sold' ? 'sold' : 'exclusive';
      var exists = page.sections.some(function (s) { return s.role === role && (role !== 'listings' || s.content.source === src); });
      if (exists) throw new Error('That section is already on this page');
      var s = makeSection(op.role, op.page, site.answers); if (!s) throw new Error('Section not available in the catalog');
      Object.keys(op.content || {}).forEach(function (k) { s.content[k] = op.content[k]; });
      var at = op.at != null ? Math.min(Math.max(1, op.at), page.sections.length) : Math.max(1, page.sections.length - 1);
      page.sections.splice(at, 0, s); op.created = s.id;
    },
    setPreset: function (site, op) { if (!NS.PRESET_DATA[op.preset]) throw new Error('preset'); site.meta.stylePreset = op.preset; },
    setNavigation: function (site, op) {
      if (!Array.isArray(op.items) || !op.items.length) throw new Error('navigation');
      op.items.forEach(function (it) { if (!it.label || it.label.length > 32) throw new Error('Labels need 1 to 32 characters'); });
      site.navigation = op.items;
    },
    addPage: function (site, op) {
      var d = op.page;
      if (!d || !/^[a-z0-9-]{2,40}$/.test(d.kind)) throw new Error('Invalid page');
      if (site.pages.some(function (p) { return p.kind === d.kind; })) throw new Error('That page already exists');
      if (!d.title || d.title.length > 48) throw new Error('Page titles need 1 to 48 characters');
      var page = { kind: d.kind, title: d.title, system: false, purpose: d.purpose || null, sections: [] };
      d.sections.forEach(function (spec) {
        var sec = makeSection(spec.role, d.kind, site.answers);
        if (!sec) throw new Error('Section not available: ' + spec.role);
        Object.keys(spec.content || {}).forEach(function (k) { sec.content[k] = spec.content[k]; });
        Object.keys(spec.styles || {}).forEach(function (k) { sec.styles[k] = spec.styles[k]; });
        page.sections.push(sec);
      });
      var firstSystem = site.pages.findIndex(function (p) { return p.system; });
      site.pages.splice(firstSystem < 0 ? site.pages.length : firstSystem, 0, page);
      if (d.nav) {
        var after = site.navigation.findIndex(function (n) { return n.page === 'about'; });
        site.navigation.splice(after < 0 ? site.navigation.length : after, 0, { id: 'nav-' + d.kind, label: d.nav, page: d.kind, visible: true });
      }
      op.createdPage = d.kind; op.createdSections = page.sections.map(function (x) { return x.id; });
    },
    featureProperty: function (site, op) {
      var f = findSection(site, op.section); if (!f) throw new Error('section not found');
      if (!(op.index >= 0 && op.index < NS.HOMES.length)) throw new Error('Property not found');
      f.section.content.featured = op.index;
    },
    setAnswers: function (site, op) {
      if (op.values.mainMarket != null && (op.values.mainMarket.length < 2 || op.values.mainMarket.length > 60)) throw new Error('Market name needs 2 to 60 characters');
      Object.keys(op.values).forEach(function (k) { site.answers[k] = op.values[k]; });
    },
    setListingSource: function (site, op) {
      if (!op.source || !Array.isArray(op.source.homes) || !op.source.homes.length) throw new Error('Choose active listings.');
      site.listingSource = clone(op.source);
    },
    setProfile: function (site, op) { Object.keys(op.values).forEach(function (k) { site.profile[k] = op.values[k]; }); },
    setSettings: function (site, op) { Object.keys(op.values).forEach(function (k) { site.settings[k] = op.values[k]; }); },
    setMeta: function (site, op) { Object.keys(op.values).forEach(function (k) { site.meta[k] = op.values[k]; }); }
  };
  NS.OPS = OPS;

  /* ── Store: historial + persistencia ────────────────────────────────── */
  var KEY = 'idx-ai-builder:launch:v1';
  function Store() { this.site = null; this.past = []; this.future = []; this.listeners = []; }
  Store.prototype.on = function (fn) { this.listeners.push(fn); };
  Store.prototype.emit = function (info) { var self = this; this.listeners.forEach(function (fn) { fn(self.site, info || {}); }); this.save(); };
  Store.prototype.load = function (site) { this.site = site; this.past = []; this.future = []; this.emit({ type: 'load' }); };
  Store.prototype.apply = function (ops, label) {
    ops = Array.isArray(ops) ? ops : [ops];
    var draft = clone(this.site);
    ops.forEach(function (op) { if (!OPS[op.type]) throw new Error('Unsupported operation'); OPS[op.type](draft, op); });
    this.past.push({ site: this.site, label: label });
    if (this.past.length > 60) this.past.shift();
    this.future = [];
    this.site = draft;
    this.emit({ type: 'apply', label: label, ops: ops });
    return ops;
  };
  Store.prototype.undo = function () {
    if (!this.past.length) return null;
    var e = this.past.pop(); this.future.push({ site: this.site, label: e.label }); this.site = e.site;
    this.emit({ type: 'undo', label: e.label }); return e.label;
  };
  Store.prototype.redo = function () {
    if (!this.future.length) return null;
    var e = this.future.pop(); this.past.push({ site: this.site, label: e.label }); this.site = e.site;
    this.emit({ type: 'redo', label: e.label }); return e.label;
  };
  // The assistant keeps one resumable draft for this tab only.
  Store.prototype.save = function () {
    if (!this.site || !this.session || (!this.session.setup && this.session.mode !== 'template')) return true;
    var draft = {site:this.site, session:this.session, past:this.past.slice(-5), future:this.future.slice(-5)};
    try {
      sessionStorage.setItem(KEY, JSON.stringify(draft));
      return true;
    } catch (err) {
      // Uploaded photos can exceed browser quotas. Prefer the current state over history.
      try {
        sessionStorage.setItem(KEY, JSON.stringify({site:this.site, session:this.session}));
        return true;
      } catch (error) { return false; }
    }
  };
  Store.restore = function () {
    try {
      var d = JSON.parse(sessionStorage.getItem(KEY));
      if (d && d.site && d.site.profile && Array.isArray(d.site.pages) && d.session &&
          Array.isArray(d.session.msgs) && ((d.session.mode === 'template' && !d.session.setup) ||
          (d.session.setup && d.session.setup.done &&
          Array.isArray(d.session.setup.options) && d.session.setup.v === 1))) return d;
    } catch (err) { /* Storage is optional in private browsing. */ }
    return null;
  };
  Store.clear = function () { try { sessionStorage.removeItem(KEY); } catch (err) { /* unavailable */ } };
  NS.Store = Store;

  /* ── Intenciones del chat (deterministas) ───────────────────────────── */
  var PRESET_WORDS = { bahia: /bah[ií]a/, nocturno: /nocturno|dark(er)? look|night/, palma: /palma|green|classic look/, skyline: /skyline|modern|blue look/ };
  var TONE_WORDS = { luxury: /luxur|elegant|upscale|premium/, warm: /warm|friendl|approachable/, bold: /bold|punch|energetic|confident/, professional: /professional|formal|serious/ };

  /* Quita teléfonos, emails y URLs, como la API real con `instruction` (docs/dev/1210-api-generaciones-ai.md). */
  NS.redactContact = function (txt) {
    return txt.replace(/\S+@\S+\.\S+/g, '').replace(/https?:\/\/\S+|www\.\S+/gi, '').replace(/\+?\d[\d\s().-]{7,}\d/g, '').replace(/\b(?:call|text|email|reach|contact)\s+me(?:\s+(?:at|on))?(?:\s+or)?\s*[.,]?/gi, '').replace(/\s{2,}/g, ' ').replace(/\s+([.,;])/g, '$1').trim();
  };

  /* Palabras del agente -> roles reales del catálogo. */
  var ROLE_WORDS = [
    ['property-search', /property search|quick search|search bar|search box|home search/],
    ['listings:sold', /recent sales|sold (properties|homes|listings)|my sales/],
    ['listings', /exclusive listings|exclusive properties|featured (properties|listings)|my listings|listings|properties/],
    ['about-teaser', /agent intro(duction)?|introduction|about (me|section|teaser)|my bio|bio(graphy)?|meet|about/],
    ['neighborhoods', /neighbo(u)?rhoods?|communities|areas/],
    ['testimonials', /testimonials?|reviews?/],
    ['stats', /stats|statistics|numbers|at a glance/],
    ['home-valuation', /home valuation|valuation|home value/],
    ['mortgage', /mortgage|calculator/],
    ['faqs', /faqs?|questions/],
    ['cta', /call to action|cta|contact banner/],
    ['hero', /hero|header image|top section|banner/]
  ];
  function roleFrom(txt) {
    for (var i = 0; i < ROLE_WORDS.length; i++) if (ROLE_WORDS[i][1].test(txt)) return ROLE_WORDS[i][0];
    return null;
  }
  NS.roleFrom = roleFrom;
  function pageFrom(txt) { var m = txt.match(/\b(home ?page|homepage|home|about|contact)\b/); return m ? (m[1].indexOf('home') === 0 ? 'home' : m[1]) : null; }

  /* Objetivos comerciales: frases libres -> escenario + parámetros. Sin comandos exactos. */
  function titleCase(x) { return x.replace(/\s+/g, ' ').trim().replace(/\b([a-z])/g, function (c) { return c.toUpperCase(); }); }
  NS.slug = function (x) { return x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); };
  NS.findHome = function (text) {
    var t = text.toLowerCase();
    for (var i = 0; i < NS.HOMES.length; i++) {
      var st = NS.HOMES[i].street.toLowerCase(), num = st.split(' ')[0], name = st.replace(/^\d+\s+/, '').replace(/\s+#.*$/, '').split(' ').slice(0, 2).join(' ');
      if (t.indexOf(name) >= 0 || (t.indexOf(num + ' ') >= 0 && t.indexOf(name.split(' ')[0]) >= 0)) return i;
    }
    return -1;
  };
  function place(text) {
    var m = text.match(/\b(?:on|to|in|toward|towards|for|around|at)\s+((?:[A-Z][\w'.-]*)(?:\s+(?:[A-Z][\w'.-]*|de|del|la|las|los))*)/);
    return m ? m[1].replace(/[.,!?]+$/, '') : null;
  }
  NS.parseGoal = function (text) {
    var t = text.toLowerCase();
    if (/\b(undo|redo)\b/.test(t)) return null;
    if (/\b(rewrite|write|update)\b.*\b(bio|biography|about me)\b/.test(t)) return null;
    if (/\b(add|include|post)\b.*\b(review|testimonial)s?\b/.test(t)) {
      var q = text.match(/[:"“]\s*([^"”]+?)["”]?\s*(?:[—–-]\s*([^—–-]+))?$/);
      return { goal: 'review', quote: q ? q[1].trim() : '', author: q && q[2] ? q[2].trim() : '' };
    }
    if (/international|abroad|overseas|foreign|out[- ]of[- ](state|country)|from other countries/.test(t)) return { goal: 'international' };
    if (/water ?front|ocean ?front|beach ?front|bay ?front|on the water|waterfront|by the water/.test(t)) return { goal: 'waterfront' };
    if (/pre-?construction|new development|a development|the development|new project|new tower|launching a building/.test(t)) {
      var n = text.match(/(?:called|named)\s+["“]?([^"”,.]+)["”]?/i) || text.match(/["“]([^"”]+)["”]/);
      return { goal: 'development', name: n ? titleCase(n[1]) : '' };
    }
    if (/open house|campaign|event\b/.test(t) || (/landing page/.test(t) && !/for\s+\w/.test(t))) {
      return { goal: 'campaign', type: /open house/.test(t) ? 'open-house' : '', when: (text.match(/\b(this|next)\s+(saturday|sunday|weekend|friday)[^.,]*/i) || [''])[0] };
    }
    if (/\b(sellers?|homeowners?|owners)\b|win (more )?listings|listing leads|sell their|home valuation leads/.test(t)) return { goal: 'sellers' };
    if (/(feature|highlight|spotlight|promote|showcase)\b.*\b(listing|property|home|house|condo)\b|new listing|just listed/.test(t) && !/listings to|my listings|exclusive/.test(t)) {
      return { goal: 'feature', index: NS.findHome(text) };
    }
    if (/\b(focus|reorient|re-orient|switch|target|retarget|refocus|move)\b.*\b(market|area|city|site|website|everything)\b/.test(t) || /\bnew market\b/.test(t)) {
      return { goal: 'market', place: place(text) };
    }
    if (/\b(create|make|build|add)\b.*\bpage\b/.test(t) && !/home ?page|homepage/.test(t)) {
      var topic = (text.match(/\bpage\s+(?:for|about|on)\s+(.+)$/i) || [])[1];
      return { goal: 'landing', topic: topic ? topic.replace(/[.!?]+$/, '') : '' };
    }
    return null;
  };

  NS.parseIntent = function (text, ctx) {
    var t = text.toLowerCase().trim(), sel = ctx.selected;
    var m;
    if (!t) return null;
    if ((m = text.match(/^(?:please\s+)?(?:re)?write\s+(?:my\s+)?(?:bio|biography|about(?: me| text)?)\b[^:]*?(?::|using this information:?|with:?)\s*([\s\S]+)$/i))) return { kind: 'bio', text: m[1].trim() };
    if (/^(?:please\s+)?(?:re)?write\s+(?:my\s+)?(?:bio|biography|about)/.test(t) || /^(?:update|personali[sz]e)\s+my\s+(?:bio|biography|about)/.test(t)) return { kind: 'bio', text: '' };
    if ((/\b(create|make|build)\b.*\bpage\b/.test(t) || /\badd\s+(?:a\s+|an\s+)?(?:new\s+|landing\s+)+page\b/.test(t)) && !/home ?page|homepage/.test(t)) return { kind: 'page', text: text };
    if ((m = t.match(/^move\s+(?:the\s+|my\s+)?(.+?)\s+(above|below|before|after|under|over)\s+(?:the\s+|my\s+)?(.+)$/))) {
      var a = roleFrom(m[1]), b = roleFrom(m[3]);
      if (a && b && a !== b) return { kind: 'move', role: a, where: /above|before|over/.test(m[2]) ? 'above' : 'below', ref: b };
    }
    if ((m = t.match(/^move\s+(?:the\s+|my\s+)?(.+?)\s+(?:to\s+)?(?:the\s+)?(top|bottom|up|down)\b/))) { var r = roleFrom(m[1]); if (r) return { kind: 'move', role: r, where: m[2] }; }
    if ((m = t.match(/^(?:show|unhide|bring back|restore)\s+(?:the\s+|my\s+)?(.+)$/)) && !/\d/.test(t) && !/as a|carousel|grid|list/.test(t)) { var sr = roleFrom(m[1]); if (sr) return { kind: 'show', role: sr }; }
    if ((m = t.match(/^(?:add|include|put)\s+(?:a\s+|an\s+|my\s+|the\s+)?(.+?)(?:\s+(?:to|on|in)\s+(?:the\s+|my\s+)?(home ?page|homepage|home|about|contact)(?:\s+page)?)?$/))) {
      var ar = roleFrom(m[1]);
      if (ar && ar !== 'hero') return { kind: 'add', role: ar, page: m[2] ? pageFrom(m[2]) : null };
    }
    if (/^undo$|undo (that|the last)/.test(t)) return { kind: 'undo' };
    if (/^redo$/.test(t)) return { kind: 'redo' };
    for (var p in PRESET_WORDS) if (PRESET_WORDS[p].test(t) && /style|look|use|switch|try|change|make/.test(t)) return { kind: 'preset', preset: p };
    if ((m = t.match(/(?:show|display|set)\s+(\d+)\s+(?:listings|properties|homes)/))) return { kind: 'listings', values: { pageSize: +m[1] } };
    if (/carousel/.test(t)) return { kind: 'listings', values: { layout: 'carousel' } };
    if (/\blist (view|layout)\b|as a list/.test(t)) return { kind: 'listings', values: { layout: 'list' } };
    if (/\bgrid\b/.test(t)) return { kind: 'listings', values: { layout: 'grid' } };
    if (/recent sales|sold (properties|homes)/.test(t) && /use|switch/.test(t)) return { kind: 'listings', values: { source: 'sold' }, add: 'listings:sold' };
    if ((m = t.match(/(\d)\s+columns?/))) return { kind: 'listings', values: { columns: +m[1] } };
    if (/mortgage|calculator/.test(t)) return { kind: 'add', role: 'mortgage', page: null };
    if ((m = t.match(/(?:hide|remove)\s+(?:the\s+)?(testimonials|stats|neighborhoods|faqs?|property search|listings|about)/))) return { kind: 'hide', role: m[1].replace('property search', 'property-search').replace(/^about$/, 'about-teaser').replace(/^faq$/, 'faqs') };
    if ((m = text.match(/(?:headline|title)\s*(?:to|:)\s*["“]?(.+?)["”]?$/i))) return { kind: 'content', field: 'headline', value: m[1].slice(0, 90) };
    if ((m = text.match(/rename\s+["“]?(.+?)["”]?\s+to\s+["“]?(.+?)["”]?$/i))) return { kind: 'nav-rename', from: m[1], to: m[2].slice(0, 32) };
    for (var tn in TONE_WORDS) if (TONE_WORDS[tn].test(t)) return { kind: 'rewrite', tone: tn, instruction: text };
    if (/short|concise|brief|tighten/.test(t)) return { kind: 'rewrite', instruction: 'shorter' };
    if (/dark(er)? (background|section)|make (it|this) dark/.test(t)) return { kind: 'style', values: { scheme: 'darkest' } };
    if (/light(er)? (background|section)|make (it|this) light/.test(t)) return { kind: 'style', values: { scheme: 'lightest' } };
    if (/cent(er|re)/.test(t)) return { kind: 'style', values: { align: 'center' } };
    if (/image|photo|picture/.test(t)) return { kind: 'image' };
    return { kind: 'unknown', hasSelection: !!sel };
  };
})(window.IDXAI = window.IDXAI || {});
