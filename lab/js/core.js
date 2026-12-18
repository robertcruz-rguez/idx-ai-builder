(function (NS) {
  var L = NS.LAB;
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  L.clone = clone;
  L.esc = NS.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  L.byKey = function (list, k) { return list.filter(function (x) { return (x.key || x[0]) === k; })[0]; };
  L.label = function (list, k) { var x = L.byKey(list, k); return x ? (x.name || x[1]) : k; };

  L.fresh = function (model) {
    var c = L.CPANEL;
    return {
      v: 1, model: model, step: model === 'wizard' ? 'template' : 'business', visited: {},
      profile: { name: c.name, firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone, office: c.office, broker: c.broker, photo: null, logo: null, logoText: c.name, bio: '' },
      business: { type: null, market: c.city, specialties: [], audiences: [], words: '', confirmed: false },
      goal: null, template: null, personality: null,
      style: null, mix: null, accent: null,
      pages: { home: true, about: true, contact: true, search: true, exclusive: true, sold: false },
      edits: {}, images: {}, aiDrafts: {},
      setup: {
        business: 'pending',
        domain: { status: 'pending', mode: null, name: '', attempts: 0, error: null },
        ssl: { status: 'pending' },
        idx: { status: 'pending' },
        seo: { status: 'pending', title: '', description: '' },
        analytics: { status: 'optional', gtm: '' }
      },
      publish: { status: 'draft', at: null, url: null, snapshot: null, dirty: false, count: 0 },
      chat: [], chatStep: null, ui: {}
    };
  };

  function Store(model) { this.model = model; this.key = 'idx-lab:' + model + ':v1'; this.state = null; this.listeners = []; }
  Store.prototype.load = function () {
    var raw = null;
    try { raw = localStorage.getItem(this.key); } catch (e) {}
    try { this.state = raw ? JSON.parse(raw) : null; } catch (e) { this.state = null; }
    if (!this.state || this.state.v !== 1) this.state = L.fresh(this.model);
    return this.state;
  };
  Store.prototype.save = function () {
    try { localStorage.setItem(this.key, JSON.stringify(this.state)); return true; }
    catch (e) { return false; }
  };
  Store.prototype.set = function (fn, opts) {
    fn(this.state);
    if (this.state.publish.status === 'published' && !(opts && opts.quiet)) this.state.publish.dirty = true;
    this.save();
    this.listeners.forEach(function (l) { l(); });
  };
  Store.prototype.on = function (fn) { this.listeners.push(fn); };
  L.Store = Store;

  /* Estilo efectivo: template + estilo (paleta, fuentes, botones) + mezcla manual + color de marca. */
  L.effectiveStyle = function (st) {
    var t = L.byKey(L.TEMPLATES, st.template || 'bahia');
    var base = L.byKey(L.STYLES, st.style || t.style);
    var s = { palette: base.palette, font: base.font, button: base.button, dark: !!base.dark, name: base.name };
    if (st.mix) Object.keys(st.mix).forEach(function (k) { if (st.mix[k]) s[k] = st.mix[k]; });
    if (st.mix && st.mix.palette && st.mix.palette !== base.palette) s.name = 'Custom';
    return s;
  };

  function contrast(a, b) {
    function lum(h) { var c = [1, 3, 5].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
    var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  L.contrast = contrast;

  L.registerPreset = function (st, key) {
    key = key || 'lab-' + st.model;
    var t = L.byKey(L.TEMPLATES, st.template || 'bahia'), s = L.effectiveStyle(st);
    var tplPreset = NS.PRESET_DATA[t.key], p = clone(tplPreset);
    var pal = L.PALETTES[s.palette][1];
    p.palette = { darkest: pal[0], dark: pal[1], accent: pal[2], light: pal[3], lightest: pal[4] };
    if (st.accent && /^#[0-9a-f]{6}$/i.test(st.accent)) p.palette.accent = st.accent;
    if (st.brandDark && /^#[0-9a-f]{6}$/i.test(st.brandDark)) { p.palette.darkest = st.brandDark; }
    var fp = L.FONT_PACKS[s.font];
    p.heading = { font: fp[1][0], weight: fp[1][1], lineHeight: 1.15 };
    p.paragraph = { font: fp[2][0], weight: fp[2][1], lineHeight: 1.6 };
    p.label = { font: fp[3][0], weight: fp[3][1], ls: fp[3][2], upper: true };
    var bp = L.BUTTON_PACKS[s.button];
    p.button = { fill: bp[1], radius: Math.min(bp[2], 999), size: 'm' };
    p.page = { colorScheme: s.dark ? 'darkest' : 'lightest' };
    p.colorSchemes = clone(NS.PRESET_DATA[s.dark ? 'nocturno' : 'bahia'].colorSchemes);
    if (!s.dark && contrast(p.palette.accent, p.palette.lightest) < 3) { p.colorSchemes.lightest.button = 'darkest'; p.colorSchemes.light.button = 'darkest'; p.colorSchemes.lightest.link = 'dark'; }
    NS.PRESET_DATA[key] = p;
    NS.PRESET_META[key] = { name: t.name, tags: t.tags, colors: s.palette, layout: t.layout, buttons: s.button };
    return key;
  };

  var TYPE_FOCUS = { agent: [], team: ['team'] };
  L.answers = function (st) {
    var b = st.business, t = L.byKey(L.TEMPLATES, st.template || 'bahia');
    var focus = (TYPE_FOCUS[b.type] || []).concat(b.specialties || []);
    var aud = b.audiences || [];
    focus = focus.concat(aud.filter(function (a) { return a === 'investors' || a === 'first-time-buyers'; }));
    var clients = aud.filter(function (a) { return ['buyers', 'sellers', 'international', 'families'].indexOf(a) >= 0; });
    var pers = L.byKey(L.PERSONALITIES, st.personality || (t.tags[0]));
    var mainSpec = (b.specialties || [])[0];
    var focusKey = b.type === 'team' && !mainSpec ? 'team' : ({ luxury: 'luxury', waterfront: 'waterfront', condos: 'condos', 'pre-construction': 'condos' })[mainSpec] || 'residential';
    return {
      fullName: st.profile.name, mainMarket: b.market || L.CPANEL.city, focus: focus, clients: clients,
      goal: st.goal || t.goal, tone: pers ? pers.tone : 'professional', style: L.registerPreset(st), why: b.words || '',
      focusKey: focusKey, clientsKey: clients.indexOf('international') >= 0 ? 'international' : clients[0] || 'buyers'
    };
  };

  L.SYSTEM = { search: 'search', exclusive: 'exclusive', sold: 'sold' };
  L.buildSite = function (st) {
    var a = L.answers(st), site = NS.compose(a);
    site.profile = Object.assign(site.profile, { name: st.profile.name, firstName: st.profile.firstName, lastName: st.profile.lastName, email: st.profile.email, phone: st.profile.phone, office: st.profile.office });
    var keep = st.pages, roles = L.TEMPLATE_HOME[st.template || 'bahia'].slice(), goal = a.goal;
    if (goal === 'win-listings') roles.splice(roles.indexOf('listings') + 1, 0, 'listings:sold');
    if (goal === 'build-brand') { if (roles.indexOf('about-teaser') >= 0) roles.splice(roles.indexOf('about-teaser'), 1); roles.splice(1, 0, 'about-teaser'); }
    if (goal === 'buyer-leads' && roles.indexOf('neighborhoods') < 0 && roles[0] !== 'hero') roles.splice(2, 0, 'property-search');
    if (a.clients.indexOf('international') >= 0) roles.splice(roles.indexOf('cta'), 0, 'faqs-international');
    if (roles.indexOf('faqs') >= 0 && roles.indexOf('faqs-international') >= 0) roles.splice(roles.indexOf('faqs'), 1);
    site.pages[0].sections = roles.map(function (r) { return NS.makeSection(r, 'home', a, goal); }).filter(Boolean);
    if (goal === 'win-listings') site.pages[0].sections.forEach(function (s) { if (s.role === 'cta') { s.content.title = 'What could your home sell for?'; s.content.body = 'Ask for a pricing review of your ' + a.mainMarket + ' home. No obligation.'; s.content.ctaLabel = 'Request a pricing review'; } });
    site.pages = site.pages.filter(function (p) { return p.kind === 'home' || keep[p.kind]; });
    site.navigation = site.navigation.filter(function (n) { return n.page === 'home' || keep[n.page]; });
    site.pages.forEach(function (p) {
      p.sections = p.sections.filter(function (s) {
        if (s.role === 'testimonials' || s.role === 'stats') return false;
        if (s.role === 'listings' && s.content.source === 'sold' && p.kind === 'home' && !keep.sold) return true;
        return true;
      });
      p.sections.forEach(function (s, i) {
        s.id = p.kind + '-' + s.role + (s.role === 'listings' ? '-' + s.content.source : '') + (i ? '' : '');
        if (s.content.viewAll && !keep[s.content.source === 'sold' ? 'sold' : 'exclusive']) s.content.viewAll = null;
        var rk = s.role === 'hero-agent' ? 'hero' : s.role, prefix = p.kind + ':' + rk + ':';
        Object.keys(st.edits).forEach(function (k) { if (k.indexOf(prefix) === 0) s.content[k.slice(prefix.length)] = st.edits[k]; });
        var img = st.images[p.kind + ':' + rk];
        if (img && s.content.image) s.content.image = clone(img);
      });
      var seen = {};
      p.sections.forEach(function (s) { if (seen[s.id]) s.id += '-' + seen[s.id]; seen[s.id] = (seen[s.id] || 0) + 1; });
    });
    var nav = site.navigation, pagesByKind = {};
    site.pages.forEach(function (p) { pagesByKind[p.kind] = p; });
    site.navigation = nav.filter(function (n) { return pagesByKind[n.page]; });
    site.settings.seoTitle = st.setup.seo.title || site.settings.seoTitle;
    site.meta.template = st.template;
    return site;
  };

  L.decorate = function (root, st) {
    if (!root) return;
    var lg = root.querySelectorAll('.s-logo');
    lg.forEach(function (el) {
      var src = st.profile.logo;
      if (src && st.profile.logoLight) { var bg = getComputedStyle(el.closest('.s-hdr,.s-ftr') || el).backgroundColor.match(/\d+/g); if (bg && (0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]) < 140) src = st.profile.logoLight; }
      if (src) el.innerHTML = '<img src="' + src + '" alt="' + L.esc(st.profile.name) + '" style="max-height:40px;width:auto;display:block">';
      else if (st.profile.logoText && st.profile.logoText !== st.profile.name) el.firstChild && (el.firstChild.nodeValue = st.profile.logoText);
    });
    if (st.profile.photo) root.querySelectorAll('.s-portrait').forEach(function (el) { el.style.backgroundImage = 'url(' + st.profile.photo + ')'; el.style.backgroundSize = 'cover'; el.style.backgroundPosition = 'center'; el.innerHTML = ''; });
  };

  L.renderPage = function (st, pageKind, opts) {
    var site = L.buildSite(st), html = NS.renderSite(site, pageKind, opts || {});
    return { site: site, html: html };
  };

  /* ── Contenido: generación simulada, determinista y dependiente del contexto ── */
  var SPEC = { luxury: 'luxury homes', waterfront: 'waterfront homes', condos: 'condos', 'pre-construction': 'new developments' };
  var AUD = { buyers: 'buyers', sellers: 'sellers', international: 'buyers from abroad', investors: 'investors', 'first-time-buyers': 'first-time buyers', families: 'families' };
  function join(a) { return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  L.context = function (st) {
    var b = st.business, t = L.byKey(L.TEMPLATES, st.template || 'bahia');
    var pers = st.personality || t.tags[0];
    return {
      name: st.profile.name, first: st.profile.firstName, market: b.market || L.CPANEL.city,
      team: b.type === 'team', spec: join((b.specialties || []).map(function (s) { return SPEC[s]; })) || 'homes',
      aud: join((b.audiences || []).map(function (a) { return AUD[a]; })) || 'buyers and sellers',
      intl: (b.audiences || []).indexOf('international') >= 0, sellers: (b.audiences || []).indexOf('sellers') >= 0,
      goal: st.goal || t.goal, pers: pers, words: (b.words || '').trim()
    };
  };
  var V = {
    'hero:headline': {
      luxury: ['Exceptional {spec} in {market}', '{market}, privately represented', 'The finest of {market}, found for you'],
      classic: ['Your trusted guide to {market} real estate', 'Buying and selling in {market}, done right', 'Real estate in {market}, handled with care'],
      friendly: ['Let\u2019s find your place in {market}', 'Your neighbor in {market} real estate', 'Home in {market} starts with a conversation'],
      modern: ['Move first in {market}', '{market} real estate, without the guesswork', 'Find it. Tour it. Own it in {market}.'],
      minimal: ['{market} homes, simply', 'Less noise. Better homes in {market}.', 'Real estate in {market}']
    },
    'hero:subheadline': {
      'buyer-leads': ['Search every home for sale and work with {who} who knows {spec} street by street.', 'See what\u2019s new in {market} today, then tour it with {who} on your side.', 'From the first search to closing day, {who} who answers fast and knows {market}.'],
      'win-listings': ['Find out what your home is worth and sell it with a plan built for {market}.', 'Pricing, preparation and marketing for {market} homes, from {who} who knows the street.', 'Thinking of selling? Start with an honest number for your {market} home.'],
      'build-brand': ['{name} helps {aud} with {spec} across {market}.', '{whoCap} for {aud} in {market}: clear advice and fast answers.', 'Local knowledge of {spec} in {market}, and a plan for every client.']
    },
    'about:body': [
      'Based in {market}, {we} work with {aud} and focus on {spec}. Every client gets a clear plan, honest numbers and fast answers.',
      '{we_cap} help {aud} buy and sell {spec} in {market}. {our_cap} job is to make each step clear, from the first call to closing day.',
      'Real estate in {market} moves fast. {we_cap} keep {aud} informed, prepared and ready to act on {spec}.'
    ],
    'about-teaser:body': [
      '{we_cap} help {aud} make confident moves in {market}, with clear advice from the first call to closing day.',
      'Focused on {spec} in {market}. Ask {us} anything about buying or selling.',
      'Local, responsive and focused on {spec}. {we_cap} work with {aud} across {market}.'
    ],
    'cta:title': { luxury: ['A private conversation about {market}', 'When you are ready, {we} are here'], classic: ['Thinking about your next move?', 'Let\u2019s talk about your plans'], friendly: ['Let\u2019s grab a coffee and talk', 'Questions? Just ask'], modern: ['Ready when you are.', 'Start today'], minimal: ['Talk to {us}', 'Next step'] }
  };
  function fill(tpl, c) {
    var who = c.team ? 'a local team' : 'an agent';
    return tpl.replace(/\{(\w+)\}/g, function (m, k) {
      return ({ market: c.market, spec: c.spec, aud: c.aud, name: c.team ? c.name + ' & Team' : c.name, who: who, whoCap: who.charAt(0).toUpperCase() + who.slice(1),
        we: c.team ? 'we' : 'I', we_cap: c.team ? 'We' : 'I', us: c.team ? 'us' : 'me', our_cap: c.team ? 'Our' : 'My' })[k] || m;
    });
  }
  L.FIELD_KEYS = { 'hero:headline': 1, 'hero:subheadline': 1, 'about:body': 1, 'about-teaser:body': 1, 'cta:title': 1 };
  L.suggest = function (st, role, field) {
    var c = L.context(st), r = role === 'hero-agent' ? 'hero' : role, key = r + ':' + field, bank = V[key], list;
    if (!bank) return [];
    if (Array.isArray(bank)) list = bank;
    else list = bank[c.pers] || bank[c.goal] || bank[Object.keys(bank)[0]];
    var out = list.map(function (x) { return fill(x, c); });
    if (key === 'about:body' && c.words) out.unshift(c.words + (/[.!?]$/.test(c.words) ? '' : '.') + ' ' + out[0]);
    if (key === 'hero:subheadline' && c.intl) out.push(fill('Buying from abroad? Explore {market} homes, tour them virtually and close with {who} on your side.', c));
    return out.filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 3);
  };
  L.missing = function (st) {
    var m = [];
    if (!st.profile.photo) m.push({ key: 'photo', label: 'Your photo', where: 'About and Home', step: 'details' });
    if (!st.profile.bio && !st.edits['about:about:body']) m.push({ key: 'bio', label: 'Your own words for the About page', where: 'About', step: 'content' });
    var imgs = Object.keys(st.images).filter(function (k) { return st.images[k].kind === 'upload'; }).length;
    if (!imgs) m.push({ key: 'images', label: 'Your own photos (sample images are shown)', where: 'Home', step: 'content' });
    return m;
  };

  /* ── Setup ── */
  L.SETUP_ORDER = ['business', 'domain', 'ssl', 'idx', 'seo', 'analytics'];
  L.SETUP_LABEL = { business: 'Business information', domain: 'Domain', ssl: 'Hosting and SSL', idx: 'IDX / MLS search', seo: 'Search engine basics', analytics: 'Analytics' };
  L.setupStatus = function (st, k) { var v = st.setup[k]; return typeof v === 'string' ? v : v.status; };
  L.required = function (st) {
    var r = ['business', 'ssl', 'seo'];
    if (st.pages.search || st.pages.exclusive || st.pages.sold) r.push('idx');
    return r;
  };
  L.blockers = function (st) {
    return L.required(st).filter(function (k) { return L.setupStatus(st, k) !== 'done'; });
  };
  L.nextTask = function (st) {
    var order = L.SETUP_ORDER.filter(function (k) { return k !== 'analytics'; });
    var req = L.required(st);
    for (var i = 0; i < order.length; i++) { var s = L.setupStatus(st, order[i]); if (order[i] === 'idx' && req.indexOf('idx') < 0) continue; if (s !== 'done' && !(order[i] === 'domain' && s === 'skipped')) return order[i]; }
    return null;
  };
  L.siteUrl = function (st) {
    var d = st.setup.domain;
    if (d.status === 'done' && d.name) return 'https://' + d.name;
    return 'https://' + L.CPANEL.subdomain + '.idxboost.site';
  };
  L.domainValid = function (v) { return /^(?!-)[a-z0-9-]{1,63}(\.[a-z0-9-]{1,63})*\.[a-z]{2,}$/i.test(v || ''); };
  L.TAKEN = ['janerivera.com', 'miamibeachhomes.com', 'miamirealestate.com'];
})(window.IDXAI = window.IDXAI || {});
