(function (NS) {
  var L = NS.LAB, D = NS.DIR, I = NS.icon, esc = L.esc, $ = function (s, r) { return (r || document).querySelector(s); };
  var KEY = 'idx-setup:v1';
  var STEPS = [['brokerage', 'Brokerage'], ['agent', 'Agent profile'], ['listings', 'Listings'], ['website', 'Website'], ['launch', 'Preview & launch']];
  var ACCOUNT = { name: 'Jane Rivera', email: 'jane@example.com' };
  var ui = { device: 'desktop', page: 'home', preview: false, chatOpen: true, busy: null, publishing: null };

  function fresh() {
    return {
      v: 1, mode: null, step: 'brokerage', done: {},
      brokerage: { query: '', results: null, id: null, manual: null, editing: false, branding: true },
      agent: { query: ACCOUNT.name, results: null, id: null, manual: null, photo: null, phone: '', email: '', title: '', bio: '', editing: false },
      listings: { source: null, search: { city: '', type: 'any', minPrice: '', maxPrice: '', beds: '' }, layout: 'grid', sort: 'newest' },
      website: { template: null, pages: { about: true, contact: true, listings: true, search: true, sold: false }, edits: {}, alt: {} },
      launch: { domain: { mode: 'free', name: '', status: 'done', attempts: 0, error: null }, published: null, dirty: false, count: 0 },
      chat: []
    };
  }
  var st;
  try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) { st = null; }
  if (!st || st.v !== 1) st = fresh();
  if (st.mode && st.mode !== 'assistant') st.mode = 'assistant';
  if (st.lastMode && st.lastMode !== 'assistant') st.lastMode = 'assistant';
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { toast('Your browser storage is full. Try a smaller photo.'); } }
  function change(fn) { fn(st); if (st.launch.published) st.launch.dirty = true; save(); }

  /* ── Datos derivados ── */
  function B() { var b = st.brokerage; return b.manual || (b.id ? D.brokerage(b.id) : null); }
  function Araw() { var a = st.agent; return a.manual || (a.id ? D.AGENTS.filter(function (x) { return x.id === a.id; })[0] : null); }
  function A() {
    var a = Araw(); if (!a) return null; var o = st.agent;
    return { name: a.name, mlsId: a.mlsId || '', title: o.title || a.title || '', phone: o.phone || a.phone || '', email: o.email || a.email || '', license: a.license || '', languages: a.languages || '', listings: a.listings || [], photo: o.photo, bio: o.bio || '' };
  }
  function listingIds() {
    var l = st.listings, a = A(), b = B();
    if (l.source === 'own') return a ? a.listings.slice() : [];
    if (l.source === 'brokerage') return b && b.listings ? b.listings.slice() : [];
    if (l.source === 'search') return D.searchListings({ city: l.search.city, type: l.search.type, minPrice: +l.search.minPrice || 0, maxPrice: +l.search.maxPrice || 0, beds: +l.search.beds || 0 });
    return [];
  }
  function market() { var l = st.listings, b = B(); return (l.source === 'search' && l.search.city) || (b && b.city) || 'Miami Beach'; }
  function recTemplate() {
    var ids = listingIds(), b = B(), l = st.listings;
    var avg = ids.length ? ids.reduce(function (s, i) { return s + NS.HOMES[i].price; }, 0) / ids.length : 0;
    if (b && /luxury/i.test(b.name) || avg >= 2000000) return ['nocturno', 'Your listings are high-end, and Nocturno gives photography the most space.'];
    if (l.source === 'search' && l.search.type === 'Condominium' || ids.length && ids.every(function (i) { return NS.HOMES[i].type === 'Condominium'; })) return ['skyline', 'Your listings are condos, so Skyline puts search and new listings first.'];
    if (l.source === 'brokerage') return ['palma', 'You show your brokerage\u2019s listings, and Palma presents the office and its team first.'];
    return ['bahia', 'As an individual agent, Bahía introduces you first, then your listings.'];
  }
  function toLab() {
    var a = A() || { name: ACCOUNT.name, email: ACCOUNT.email, phone: '', listings: [] }, b = B(), w = st.website, l = st.listings, ids = listingIds();
    var s = L.fresh('setup'), n = a.name.split(' ');
    s.template = w.template || recTemplate()[0];
    s.profile = { name: a.name, firstName: n[0], lastName: n.slice(1).join(' '), email: a.email || ACCOUNT.email, phone: a.phone || (b ? b.phone : ''), office: b ? b.address : '', photo: a.photo, logo: b && st.brokerage.branding ? b.logo : null, logoLight: b && st.brokerage.branding ? (b.logoLight || null) : null, logoText: a.name, bio: a.bio };
    var spec = [];
    if (ids.some(function (i) { return NS.HOMES[i].price >= 2000000; })) spec.push('luxury');
    if (ids.length && ids.every(function (i) { return NS.HOMES[i].type === 'Condominium'; })) spec.push('condos');
    s.business = { type: 'agent', market: market(), specialties: spec, audiences: ['buyers', 'sellers'], words: a.bio || '' };
    s.goal = l.source === 'own' ? 'build-brand' : 'buyer-leads';
    s.accent = b && st.brokerage.branding && b.brand ? b.brand.accent : null;
    s.brandDark = b && st.brokerage.branding && b.brand ? b.brand.dark : null;
    s.pages = { home: true, about: w.pages.about, contact: w.pages.contact, search: w.pages.search, exclusive: w.pages.listings && ids.length > 0, sold: w.pages.sold && l.source !== 'search' };
    s.edits = Object.assign({}, w.edits);
    return s;
  }
  var LISTING_TITLE = { own: 'My listings', brokerage: 'Our listings', search: 'Homes for sale' };
  function buildSite() {
    var ls = toLab(), site = L.buildSite(ls), ids = listingIds(), l = st.listings, b = B();
    site.pages.forEach(function (p) {
      p.sections.forEach(function (s) {
        if (s.role !== 'listings' || s.content.source === 'sold') return;
        if (!l.source) return;
        s.content.filter = { ids: ids.slice() };
        s.content.layout = l.layout; s.content.sort = l.sort;
        if (p.kind === 'home') s.content.title = l.source === 'search' ? 'Homes for sale in ' + market() : l.source === 'brokerage' && b ? b.name + ' listings' : LISTING_TITLE[l.source];
        if (p.kind === 'exclusive') { s.content.title = l.source === 'search' ? 'Homes for sale in ' + market() : l.source === 'brokerage' && b ? b.name + ' listings' : LISTING_TITLE[l.source]; s.content.showCount = false; s.content.pageSize = Math.max(4, ids.length); }
        if (!ids.length) s.hidden = true;
      });
    });
    site.navigation.forEach(function (n) { if (n.page === 'exclusive' && l.source) n.label = l.source === 'search' ? 'Listings' : LISTING_TITLE[l.source]; });
    site.pages.forEach(function (p) { if (p.kind === 'exclusive' && l.source) p.title = l.source === 'search' ? 'Listings' : LISTING_TITLE[l.source]; });
    site.settings.seoTitle = (A() ? A().name : ACCOUNT.name) + ' | ' + market() + ' Real Estate';
    return { site: site, lab: ls };
  }
  function decorate(root, lab) {
    L.decorate(root, lab);
    var b = B();
    if (b) root.querySelectorAll('.s-logo small').forEach(function (s) { if (!st.brokerage.branding || !b.logo) s.textContent = b.name; });
    if (b) root.querySelectorAll('.s-legal').forEach(function (s) { s.insertAdjacentHTML('afterbegin', esc(b.name) + ' \u00b7 ' + esc(b.address) + '<br>'); });
  }

  /* ── Validación ── */
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v || ''); }
  function phoneOk(v) { return (v || '').replace(/\D/g, '').length >= 10; }
  function agentErrors() { var a = A(), e = {}; if (!a) return { name: 'Find or enter your profile.' }; if (a.name.trim().split(/\s+/).length < 2) e.name = 'Enter first and last name.'; if (!emailOk(a.email)) e.email = 'Enter a valid email.'; if (!phoneOk(a.phone)) e.phone = 'Enter a phone number with area code.'; if (!/^\w{4,12}$/.test(a.mlsId)) e.mls = 'Enter your MLS ID (4 to 12 letters or numbers).'; return e; }
  function idx(k) { for (var i = 0; i < STEPS.length; i++) if (STEPS[i][0] === k) return i; return 0; }
  function firstOpen() { for (var i = 0; i < STEPS.length; i++) if (!st.done[STEPS[i][0]]) return STEPS[i][0]; return 'launch'; }

  /* ── Componentes por paso (los mismos en conversación y en recorrido directo) ── */
  var W = {};
  W.brokerage = function () {
    var b = st.brokerage, sel = B();
    if (b.editing) {
      var m = b.manual || { name: b.query || '', address: '', phone: '', web: '', brand: { dark: '#13315C', accent: '#B08D57' }, logo: null, listings: [] };
      return '<div class="pf"><h3>Your brokerage</h3><div class="fld"><label for="bkName">Office name</label><input class="in" id="bkName" data-f="name" value="' + esc(m.name) + '"></div>' +
        '<div class="fld"><label for="bkAddr">Office address</label><input class="in" id="bkAddr" data-f="address" value="' + esc(m.address) + '" autocomplete="street-address"></div>' +
        '<div class="row2"><div class="fld"><label for="bkPhone">Office phone</label><input class="in" id="bkPhone" data-f="phone" type="tel" value="' + esc(m.phone) + '"></div><div class="fld"><label for="bkWeb">Website <small>Optional</small></label><input class="in" id="bkWeb" data-f="web" value="' + esc(m.web) + '"></div></div>' +
        '<div class="row2"><div class="fld"><label for="bkDark">Main color</label><input type="color" id="bkDark" data-f="dark" value="' + m.brand.dark + '" class="color"></div><div class="fld"><label for="bkAcc">Accent color</label><input type="color" id="bkAcc" data-f="accent" value="' + m.brand.accent + '" class="color"></div></div>' +
        '<div class="fld"><div class="fld__l">Logo <small>Optional</small></div><div class="upl"><span class="upl__img">' + (m.logo ? '<img src="' + m.logo + '" alt="">' : 'Logo') + '</span><label class="btn btn--sm">' + I('upload') + 'Upload logo<input type="file" accept="image/*" class="sr" data-act="bk-logo"></label></div></div>' +
        '<p class="err" id="bkErr" role="alert" hidden></p><div class="acts"><button type="button" class="btn btn--primary" data-act="bk-save">Save brokerage</button>' + (D.BROKERAGES.length ? '<button type="button" class="btn btn--ghost" data-act="bk-search-again">Search the directory instead</button>' : '') + '</div></div>';
    }
    if (sel) {
      return '<div class="pf"><div class="ident"><img class="ident__logo" src="' + (sel.logo || '') + '" alt="' + esc(sel.name) + ' logo"' + (sel.logo ? '' : ' hidden') + '><div><b>' + esc(sel.name) + '</b><span>' + esc(sel.address) + '</span><span>' + esc(sel.phone) + (sel.officeId ? ' \u00b7 Office ID ' + esc(sel.officeId) : ' \u00b7 Entered manually') + '</span></div></div>' +
        '<div class="brandrow"><span class="sw sw--lg"><i style="background:' + sel.brand.dark + '"></i><i style="background:' + sel.brand.accent + '"></i></span><span>Brokerage colors' + (sel.brand.font ? ' \u00b7 ' + esc(sel.brand.font) + ' type' : '') + '</span></div>' +
        '<label class="check"><input type="checkbox" data-act="bk-branding"' + (b.branding ? ' checked' : '') + '><span>Use the brokerage logo and colors on my site</span></label>' +
        '<div class="acts"><button type="button" class="btn btn--primary" data-act="bk-confirm">' + (st.done.brokerage ? 'Save changes' : 'Yes, this is my office') + '</button><button type="button" class="btn btn--ghost" data-act="bk-change">Choose another office</button></div></div>';
    }
    var h = '<div class="pf"><div class="fld"><label for="bkQ">Office name</label><div class="searchrow"><input class="in" id="bkQ" data-act="bk-q" value="' + esc(b.query) + '" placeholder="e.g. Coastal Realty" autocomplete="organization"><button type="button" class="btn btn--primary" data-act="bk-search">' + I('search') + 'Search</button></div><small class="hint">Searches the IDXBoost brokerage directory (simulated in this prototype).</small></div>';
    if (b.results) {
      if (!b.results.length) h += '<div class="msgbox msgbox--info" role="status">' + I('search') + '<span>No office found for \u201c' + esc(b.lastQuery) + '\u201d.</span></div>';
      else h += '<div class="results" role="list" aria-label="Brokerage results">' + b.results.map(function (id) { var r = D.brokerage(id); return '<div class="res" role="listitem"><img src="' + r.logo + '" alt="" class="res__logo"><div class="res__t"><b>' + esc(r.name) + '</b><span>' + esc(r.city + ', ' + r.state) + ' \u00b7 ' + r.agents + ' agents \u00b7 Office ID ' + esc(r.officeId) + '</span></div><button type="button" class="btn btn--sm" data-act="bk-pick" data-v="' + r.id + '">Select</button></div>'; }).join('') + '</div>';
    }
    return h + '<button type="button" class="link" data-act="bk-manual">My office isn\u2019t listed \u2014 enter it manually</button></div>';
  };
  W.agent = function () {
    var a = st.agent, sel = A(), b = B();
    if (sel && !a.editing && st.done.agent) return W.agentCard(sel);
    if (sel && !a.editingSearch) {
      var e = a.tried ? agentErrors() : {};
      var man = !!a.manual;
      var fld = function (k, lbl, v, type, ro, ac) { return '<div class="fld"><label for="ag-' + k + '">' + lbl + '</label><input class="in" id="ag-' + k + '" data-ag="' + k + '" type="' + (type || 'text') + '" value="' + esc(v) + '"' + (ro ? ' readonly' : '') + (e[k] ? ' aria-invalid="true"' : '') + (ac ? ' autocomplete="' + ac + '"' : '') + '>' + (e[k] ? '<span class="err">' + e[k] + '</span>' : '') + '</div>'; };
      return '<div class="pf"><div class="upl"><span class="upl__img upl__img--round"' + (sel.photo ? ' style="background-image:url(' + sel.photo + ')"' : '') + '>' + (sel.photo ? '' : esc(initials(sel.name))) + '</span><div><b>' + esc(sel.name) + '</b><div class="hint">' + (man ? 'Entered manually' : 'MLS ID ' + esc(sel.mlsId) + ' \u00b7 ' + esc(b ? b.name : '')) + '</div><div class="acts" style="margin-top:6px"><label class="btn btn--sm">' + I('upload') + (sel.photo ? 'Replace photo' : 'Upload photo') + '<input type="file" accept="image/*" class="sr" data-act="ag-photo"></label>' + (sel.photo ? '<button type="button" class="btn btn--sm btn--ghost" data-act="ag-photo-rm">Remove</button>' : '') + '</div></div></div>' +
        (man ? fld('name', 'Full name', sel.name, 'text', false, 'name') + fld('mls', 'MLS ID', sel.mlsId) : '') +
        '<div class="row2">' + fld('phone', 'Phone', sel.phone, 'tel', false, 'tel') + fld('email', 'Email', sel.email, 'email', false, 'email') + '</div>' + fld('title', 'Title', sel.title) +
        '<div class="fld"><label for="ag-bio">A few words about you <small>Optional \u00b7 used on your About page</small></label><textarea class="in" id="ag-bio" data-ag="bio" rows="3" maxlength="300" placeholder="Languages, areas you know, how you work">' + esc(sel.bio) + '</textarea></div>' +
        '<div class="acts"><button type="button" class="btn btn--primary" data-act="ag-confirm">' + (st.done.agent ? 'Save changes' : 'Confirm my profile') + '</button>' + (man ? '' : '<button type="button" class="btn btn--ghost" data-act="ag-change">That\u2019s not me</button>') + '</div></div>';
    }
    var h = '<div class="pf"><div class="fld"><label for="agQ">Your full name</label><div class="searchrow"><input class="in" id="agQ" data-act="ag-q" value="' + esc(a.query) + '" autocomplete="name"><button type="button" class="btn btn--primary" data-act="ag-search">' + I('search') + 'Find me</button></div><small class="hint">Searches the agent directory and MLS roster (simulated).</small></div>';
    if (a.results) {
      if (!a.results.length) h += '<div class="msgbox msgbox--info" role="status">' + I('search') + '<span>No agent found for \u201c' + esc(a.lastQuery) + '\u201d.</span></div>';
      else h += '<div class="results" role="list" aria-label="Agent results">' + a.results.map(function (id) { var r = D.AGENTS.filter(function (x) { return x.id === id; })[0], rb = D.brokerage(r.brokerage); return '<div class="res" role="listitem"><span class="res__av">' + esc(initials(r.name)) + '</span><div class="res__t"><b>' + esc(r.name) + '</b><span>' + esc(r.title + ' \u00b7 ' + rb.name) + '</span><span>MLS ID ' + esc(r.mlsId) + (b && r.brokerage === b.id ? ' \u00b7 <span class="tag tag--blue">Your office</span>' : '') + '</span></div><button type="button" class="btn btn--sm" data-act="ag-pick" data-v="' + r.id + '">This is me</button></div>'; }).join('') + '</div>';
    }
    return h + '<button type="button" class="link" data-act="ag-manual">I\u2019m not listed \u2014 enter my details</button></div>';
  };
  W.agentCard = function (a) {
    return '<div class="pf"><div class="ident"><span class="upl__img upl__img--round"' + (a.photo ? ' style="background-image:url(' + a.photo + ')"' : '') + '>' + (a.photo ? '' : esc(initials(a.name))) + '</span><div><b>' + esc(a.name) + '</b><span>' + esc(a.title) + ' \u00b7 MLS ID ' + esc(a.mlsId) + '</span><span>' + esc(a.phone + ' \u00b7 ' + a.email) + '</span></div></div><div class="acts"><button type="button" class="btn btn--sm" data-act="ag-edit">Edit profile</button></div></div>';
  };
  function initials(n) { return n.split(/\s+/).map(function (x) { return x.charAt(0); }).slice(0, 2).join('').toUpperCase(); }
  W.listings = function () {
    var l = st.listings, a = A(), b = B(), ids = listingIds();
    var own = a ? a.listings.length : 0, br = b && b.listings ? b.listings.length : 0;
    function opt(v, t, d) { return '<label class="opt-row"><input type="radio" name="lsrc" data-act="ls-src" value="' + v + '"' + (l.source === v ? ' checked' : '') + '><span><b>' + t + '</b><small>' + d + '</small></span></label>'; }
    var h = '<div class="pf"><div class="opt-rows" role="radiogroup" aria-label="Listings to display">' +
      opt('own', 'My own listings', a ? own + ' active listing' + (own === 1 ? '' : 's') + ' for MLS ID ' + esc(a.mlsId) : 'Needs your MLS ID') +
      opt('brokerage', 'My brokerage\u2019s listings', b ? br + ' active listings' + (b.officeId ? ' for office ' + esc(b.officeId) : '') : 'Needs your brokerage') +
      opt('search', 'Properties from a specific search', 'Pick a city, type and price range') + '</div>';
    if (l.source === 'search') {
      var s = l.search;
      h += '<div class="row2"><div class="fld"><label for="lsCity">City</label><input class="in" id="lsCity" list="lsCities" data-ls="city" value="' + esc(s.city) + '" placeholder="Miami Beach"><datalist id="lsCities">' + D.CITIES.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div>' +
        '<div class="fld"><label for="lsType">Property type</label><select class="in" id="lsType" data-ls="type">' + D.TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (s.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="row2"><div class="fld"><label for="lsMin">Min price</label><input class="in" id="lsMin" data-ls="minPrice" inputmode="numeric" value="' + esc(s.minPrice) + '" placeholder="No min"></div><div class="fld"><label for="lsMax">Max price</label><input class="in" id="lsMax" data-ls="maxPrice" inputmode="numeric" value="' + esc(s.maxPrice) + '" placeholder="No max"></div></div>' +
        '<div class="fld"><label for="lsBeds">Bedrooms</label><select class="in" id="lsBeds" data-ls="beds">' + [['', 'Any'], ['1', '1+'], ['2', '2+'], ['3', '3+'], ['4', '4+']].map(function (t) { return '<option value="' + t[0] + '"' + (String(s.beds) === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>';
    }
    if (l.source) {
      h += '<div class="lsres" aria-live="polite"><div class="lsres__head"><b>' + ids.length + ' listing' + (ids.length === 1 ? '' : 's') + ' found</b><span class="tag">Simulated MLS feed \u00b7 sample data</span></div>' +
        (ids.length ? '<ul class="lslist">' + ids.slice(0, 4).map(function (i) { var hm = NS.HOMES[i]; return '<li><img alt="" src="' + NS.samplePhoto(NS.HOME_SCENE[i % 8]) + '"><span><b>' + NS.money(hm.price) + '</b>' + esc(hm.street + ', ' + hm.city) + '</span></li>'; }).join('') + '</ul>' + (ids.length > 4 ? '<small class="hint">and ' + (ids.length - 4) + ' more</small>' : '') :
          '<p class="hint" style="margin:0">' + (l.source === 'search' ? 'No sample listings match. Widen the price range or try another city.' : 'The feed has no active listings for this ID. Your site will still include the IDX Search page.') + '</p>') + '</div>';
      h += '<div class="row2"><div class="fld"><label for="lsLay">Show them as</label><select class="in" id="lsLay" data-ls-pref="layout">' + [['grid', 'Grid'], ['list', 'List'], ['carousel', 'Carousel']].map(function (t) { return '<option value="' + t[0] + '"' + (l.layout === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>' +
        '<div class="fld"><label for="lsSort">Order</label><select class="in" id="lsSort" data-ls-pref="sort">' + [['newest', 'Newest first'], ['price-desc', 'Highest price'], ['price-asc', 'Lowest price']].map(function (t) { return '<option value="' + t[0] + '"' + (l.sort === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div></div>';
      h += '<div class="acts"><button type="button" class="btn btn--primary" data-act="ls-confirm">' + (st.done.listings ? 'Save changes' : 'Use these listings') + '</button></div>';
    }
    return h + '</div>';
  };
  W.website = function () {
    var w = st.website, rec = recTemplate(), cur = w.template || rec[0], lab = toLab(), b = B();
    var h = '<div class="pf"><div class="group"><h3>Template</h3><div class="tplrow" role="radiogroup" aria-label="Template">' + L.TEMPLATES.map(function (t) {
      return '<button type="button" class="tplc" role="radio" aria-checked="' + (cur === t.key) + '" data-act="ws-tpl" data-v="' + t.key + '"><span class="tplc__shot"><span class="mini" data-mini="' + t.key + '"></span></span><b>' + esc(t.name) + (rec[0] === t.key ? ' <span class="rec">Recommended</span>' : '') + '</b><small>' + esc(t.profile) + '</small></button>';
    }).join('') + '</div><p class="hint" style="margin:0">' + esc(rec[1]) + ' <button type="button" class="link" data-act="full-preview">Preview the whole site</button></p></div>';
    h += '<div class="group"><h3>Branding</h3>' + (b && b.brand ? '<label class="check"><input type="checkbox" data-act="bk-branding"' + (st.brokerage.branding ? ' checked' : '') + '><span>' + esc(b.name) + ' logo and colors <span class="sw"><i style="background:' + b.brand.dark + '"></i><i style="background:' + b.brand.accent + '"></i></span></span></label>' : '') + '<small class="hint">Typography comes from the template. Colors and logo come from your brokerage.</small></div>';
    var pg = w.pages, src = st.listings.source;
    function pr(k, t, d, dis) { return '<label class="check"><input type="checkbox" data-act="ws-page" data-v="' + k + '"' + (pg[k] && !dis ? ' checked' : '') + (dis ? ' disabled' : '') + '><span><b>' + t + '</b> <small class="hint">' + d + '</small></span></label>'; }
    h += '<div class="group"><h3>Pages</h3><label class="check"><input type="checkbox" checked disabled><span><b>Home</b> <small class="hint">Always included</small></span></label>' + pr('about', 'About', 'Your profile and story') + pr('contact', 'Contact', 'Form, phone and office') + pr('listings', src === 'search' ? 'Listings' : LISTING_TITLE[src || 'own'], 'From your listings setup', !listingIds().length) + pr('search', 'Search', 'IDX search for ' + esc(market())) + pr('sold', 'Sold Properties', src === 'search' ? 'Needs your own or brokerage listings' : 'Recent sales from the MLS', src === 'search') +
      '<p class="hint" style="margin:0">Neighborhoods, Blog and Home Valuation pages are coming soon.</p></div>';
    var site = buildSite().site, home = site.pages[0], hero = home.sections.filter(function (s) { return /hero/.test(s.role); })[0], about = (site.pages.filter(function (p) { return p.kind === 'about'; })[0] || { sections: [] }).sections.filter(function (s) { return s.role === 'about'; })[0];
    h += '<div class="group"><h3>Content <small class="hint">Written from your profile. Nothing is invented.</small></h3>' +
      '<div class="fld"><label for="wsHead">Home headline</label><div class="searchrow"><input class="in" id="wsHead" data-ws="home:hero:headline" maxlength="90" value="' + esc(hero ? hero.content.headline : '') + '"><button type="button" class="btn btn--sm btn--ai" data-act="ws-alt" data-v="home:hero:headline" title="Suggest another">' + I('refresh') + '<span class="sr">Suggest another headline</span></button></div></div>' +
      (about ? '<div class="fld"><label for="wsAbout">About text</label><textarea class="in" id="wsAbout" rows="4" data-ws="about:about:body" maxlength="600">' + esc(about.content.body) + '</textarea><button type="button" class="link" data-act="ws-alt" data-v="about:about:body" style="align-self:flex-start">Suggest another version</button></div>' : '') + '</div>';
    return h + '<div class="acts"><button type="button" class="btn btn--primary" data-act="ws-confirm">' + (st.done.website ? 'Save changes' : 'Build my preview') + '</button></div></div>';
  };
  W.launch = function () {
    var d = st.launch.domain, pub = st.launch.published, ids = listingIds(), a = A(), b = B();
    var checks = [['Brokerage', !!st.done.brokerage, b ? b.name : ''], ['Agent profile', !!st.done.agent, a ? a.name + ' \u00b7 MLS ' + a.mlsId : ''], ['Listings', !!st.done.listings, ids.length + ' listings \u00b7 ' + (st.listings.source || '')], ['Website', !!st.done.website, L.byKey(L.TEMPLATES, st.website.template || recTemplate()[0]).name], ['Domain', d.mode === 'free' || d.status === 'done', d.mode === 'free' ? freeAddr() : d.name]];
    var blockers = checks.filter(function (c) { return !c[1]; });
    var h = '<div class="pf"><div class="acts"><button type="button" class="btn" data-act="full-preview">' + I('eye') + 'Open full preview</button><span class="hint">Check pages, listings and mobile before you launch.</span></div>' +
      '<ul class="checks">' + checks.map(function (c) { return '<li><span class="' + (c[1] ? 'ok' : 'no') + '">' + I(c[1] ? 'check' : 'x') + '</span><span><b>' + c[0] + '</b>' + (c[2] ? ' \u00b7 ' + esc(c[2]) : '') + (c[1] ? '' : ' \u00b7 <button type="button" class="link" data-act="goto" data-v="' + (c[0] === 'Domain' ? 'launch' : STEPS.filter(function (s) { return s[1] === c[0]; })[0][0]) + '">Complete</button>') + '</span></li>'; }).join('') + '</ul>' +
      '<div class="group"><h3>Web address</h3><div class="opt-rows" role="radiogroup" aria-label="Web address"><label class="opt-row"><input type="radio" name="dm" data-act="dm" value="free"' + (d.mode === 'free' ? ' checked' : '') + '><span><b>Free address</b><small>' + esc(freeAddr()) + ' \u00b7 connect a domain later</small></span></label><label class="opt-row"><input type="radio" name="dm" data-act="dm" value="own"' + (d.mode === 'own' ? ' checked' : '') + '><span><b>A domain I own</b><small>Point it to your site with two DNS records</small></span></label></div>' +
      (d.mode === 'own' ? '<div class="searchrow"><input class="in" id="domIn" aria-label="Your domain" placeholder="janeriverahomes.com" value="' + esc(d.name) + '" autocapitalize="off" spellcheck="false"><button type="button" class="btn" data-act="dom-check"' + (d.status === 'progress' ? ' disabled' : '') + '>' + (d.status === 'progress' ? 'Checking\u2026' : d.attempts ? 'Check again' : 'Check') + '</button></div>' + (d.error ? '<div class="msgbox msgbox--err" role="alert">' + I('alert') + '<span>' + esc(d.error) + '</span></div>' : '') + (d.attempts && d.status !== 'done' ? '<div class="dns">A&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;@&nbsp;&nbsp;&nbsp;&nbsp;76.76.21.21<br>CNAME&nbsp;www&nbsp;&nbsp;sites.idxboost.site</div>' : '') + (d.status === 'done' ? '<div class="msgbox msgbox--ok">' + I('check') + '<span>' + esc(d.name) + ' points to your site.</span></div>' : '') : '') + '<small class="hint">HTTPS is issued automatically at launch. Hosting by IDXBoost. Checks are simulated.</small></div>';
    if (ui.publishing) h += '<p class="thinking" role="status">' + esc(ui.publishing) + '</p>';
    else if (pub && !st.launch.dirty) h += '<div class="msgbox msgbox--ok">' + I('check') + '<span>Live at ' + esc(pub.url) + ' (simulated) since ' + esc(new Date(pub.at).toLocaleString()) + '. <a href="view/?m=setup" target="_blank" rel="noopener">View live site</a></span></div>';
    else h += '<div class="acts"><button type="button" class="btn btn--blue" data-act="publish"' + (blockers.length ? ' disabled' : '') + '>' + (pub ? 'Publish changes' : 'Launch my site') + '</button><span class="hint">' + (blockers.length ? 'Complete: ' + blockers.map(function (c) { return c[0]; }).join(', ') : 'Goes live at ' + esc(siteUrl()) + ' (simulated)') + '</span></div>' + (pub ? '<p class="hint" style="margin:0">Visitors still see the version launched ' + esc(new Date(pub.at).toLocaleString()) + '. <a href="view/?m=setup" target="_blank" rel="noopener">View live site</a></p>' : '');
    return h + '</div>';
  };
  function freeAddr() { var a = A(); return (a ? a.name : ACCOUNT.name).toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.idxboost.site'; }
  function siteUrl() { var d = st.launch.domain; return 'https://' + (d.mode === 'own' && d.status === 'done' ? d.name : freeAddr()); }

  /* ── Conversación ── */
  var ASK = {
    brokerage: function () { return 'Hi ' + ACCOUNT.name.split(' ')[0] + ', I\u2019m your IDXBoost setup assistant. I\u2019ll find your office and profile, set up your listings and prepare your site. First, which brokerage do you work with?'; },
    agent: function () { var b = B(); return 'Thanks. Now let\u2019s find your agent profile' + (b ? ' at ' + b.name : '') + '. Is your name ' + ACCOUNT.name + '?'; },
    listings: function () { return 'Would you like to display your own listings, your brokerage\u2019s listings, or properties from a specific search?'; },
    website: function () { var r = recTemplate(); return 'Here\u2019s how I\u2019d set up your site. I recommend ' + L.byKey(L.TEMPLATES, r[0]).name + ': ' + r[1].charAt(0).toLowerCase() + r[1].slice(1) + ' Check the pages and texts, then I\u2019ll build your preview.'; },
    launch: function () { return 'Your site is ready to review. Open the full preview to check every page on desktop and mobile. When you\u2019re happy, pick a web address and launch.'; }
  };
  function say(t, w) { st.chat.push({ r: 'a', t: t, w: w || null }); if (st.chat.length > 80) st.chat.splice(0, st.chat.length - 80); save(); }
  function you(t, step) { st.chat.push({ r: 'u', t: t, step: step || null }); save(); }
  function chatChoices() {
    var s = st.step, out = [];
    function add(label, act, value, primary) {
      out.push('<button type="button" class="chat-choice' + (primary ? ' chat-choice--primary' : '') + '" data-act="' + act + '"' + (value != null ? ' data-v="' + esc(String(value)) + '"' : '') + '>' + esc(label) + '</button>');
    }
    if (s === 'brokerage') {
      if (st.brokerage.manualDraft) return '';
      if (B()) {
        add('Yes, this is my brokerage', 'bk-confirm', null, true);
        add('Choose another brokerage', 'bk-change');
      } else if (st.brokerage.results && st.brokerage.results.length) {
        st.brokerage.results.forEach(function (id) {
          var b = D.brokerage(id);
          add(b.name + ' · ' + b.city + ', ' + b.state, 'bk-pick', id, false);
        });
      } else {
        add('My brokerage is not listed', 'bk-manual');
      }
    } else if (s === 'agent') {
      if (st.agent.manualPending) return '';
      if (A()) {
        add('Yes, that’s me', 'ag-confirm', null, true);
        add('That’s not me', 'ag-change');
      } else if (st.agent.results && st.agent.results.length) {
        st.agent.results.forEach(function (id) {
          var a = D.AGENTS.filter(function (x) { return x.id === id; })[0], b = a && D.brokerage(a.brokerage);
          if (a) add(a.name + ' · ' + (b ? b.name : 'MLS ' + a.mlsId), 'ag-pick', id);
        });
      } else {
        add('I can’t find my profile', 'ag-manual');
      }
    } else if (s === 'listings') {
      if (!st.listings.source) {
        add('My own listings', 'ls-src', 'own');
        add('My brokerage’s listings', 'ls-src', 'brokerage');
        add('Listings from a search', 'ls-src', 'search');
      } else {
        if (listingIds().length) add('Confirm these listings', 'ls-confirm', null, true);
        add('Change listing selection', 'ls-reset');
      }
    } else if (s === 'website') {
      add('Use the recommended setup', 'ws-confirm', null, true);
    } else if (s === 'launch') {
      add('Use my free IDXBoost domain', 'dm', 'free');
      add('I have my own domain', 'dm', 'own');
      if (st.launch.domain.mode === 'free' || st.launch.domain.status === 'done') add('Launch my website', 'publish', null, true);
    }
    return out.length ? '<div class="m__w chat-choices" aria-label="Suggested responses">' + out.join('') + '</div>' : '';
  }
  function chatHtml() {
    return st.chat.map(function (m, i) {
      if (m.r === 'u') return '<div class="m m--u">' + (m.step ? '<button type="button" data-act="goto" data-v="' + m.step + '" aria-label="Change: ' + esc(m.t) + '" title="Change this">' + esc(m.t) + '</button>' : esc(m.t)) + '</div>';
      var isLast = i === st.chat.length - 1;
      return '<div class="m m--a"><p>' + esc(m.t) + '</p>' + (isLast && !ui.busy && m.w === st.step ? chatChoices() : '') + '</div>';
    }).join('') + (ui.busy ? '<div class="m m--a"><p class="thinking" role="status">' + esc(ui.busy) + '</p></div>' : '');
  }
  function placeholder() {
    if (st.step === 'brokerage' && st.brokerage.manualDraft) return 'Office name | address | phone…';
    if (st.step === 'agent' && st.agent.manualPending) return 'MLS ID | phone | email…';
    return ({ brokerage: 'Enter your brokerage name…', agent: 'Enter your full name…', listings: 'Describe the listings you want…', website: 'Ask me to update your profile or content…', launch: 'Enter your domain or ask me to launch…' })[st.step];
  }

  function interpret(t) {
    var low = t.toLowerCase().trim(), yes = /^(yes|yep|yeah|ok|okay|sure|correct|that'?s (me|it|right)|looks good|go ahead|confirm|use (it|this|these))\b/.test(low);
    you(t);
    if (st.step === 'brokerage' && st.brokerage.manualDraft) {
      var officeParts = t.split('|').map(function (x) { return x.trim(); });
      if (officeParts.length < 3 || officeParts[0].length < 2 || officeParts[1].length < 8 || !phoneOk(officeParts[2])) {
        say('I need all three details to continue: office name | street address | phone number. Please send them separated by |.', 'brokerage');
        return render();
      }
      change(function (s) {
        s.brokerage.manual = { id: 'manual', name: officeParts[0], address: officeParts[1], phone: officeParts[2], web: '', city: (officeParts[1].split(',')[1] || '').trim(), brand: { dark: '#2B3547', accent: '#157EDC' }, logo: null, listings: [] };
        s.brokerage.manualDraft = false;
      });
      say('Thanks. I’ve added ' + officeParts[0] + ' as your brokerage. Is this correct?', 'brokerage');
      return render();
    }
    if (st.step === 'agent' && st.agent.manualPending) {
      var agentParts = t.split('|').map(function (x) { return x.trim(); });
      var fullName = st.agent.query || '';
      if (agentParts.length < 3 || !/^\w{4,12}$/.test(agentParts[0]) || !phoneOk(agentParts[1]) || !emailOk(agentParts[2])) {
        say('Please send your MLS ID | phone number | email address. I need all three to connect your listings.', 'agent');
        return render();
      }
      change(function (s) {
        s.agent.manual = { name: fullName, mlsId: agentParts[0], title: agentParts[3] || 'Real Estate Agent', phone: agentParts[1], email: agentParts[2], listings: [] };
        s.agent.manualPending = false;
      });
      say('I’ve prepared your profile for ' + fullName + '. Please confirm these details.', 'agent');
      return render();
    }
    if (st.step === 'brokerage') {
      var b = st.brokerage;
      if (B() && yes) return act('bk-confirm');
      if (/not (listed|there|here)|manual|isn.?t listed/.test(low)) return act('bk-manual');
      var q = t.replace(/^(i (work|am) (at|with)|my (office|brokerage) is|it'?s|we are)\s+/i, '').replace(/[.!]$/, '');
      b.query = q; return act('bk-search', q);
    }
    if (st.step === 'agent') {
      if (A() && !st.done.agent && (yes || /that'?s me/.test(low))) return act('ag-confirm');
      var em = t.match(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i), ph = t.match(/\+?\d[\d\s().-]{8,}\d/);
      if (A() && (em || ph)) { change(function (s) { if (em) s.agent.email = em[0]; if (ph) s.agent.phone = ph[0]; }); say('Updated your ' + [em && 'email', ph && 'phone'].filter(Boolean).join(' and ') + '. Confirm your profile when it looks right.', 'agent'); return render(); }
      if (/^(yes|yep|that'?s me|correct)/.test(low)) { st.agent.query = ACCOUNT.name; return act('ag-search', ACCOUNT.name); }
      if (/not (listed|me)|manual/.test(low)) return act('ag-manual');
      st.agent.query = t.replace(/^(my name is|i'?m|it'?s|no,?)\s+/i, '').replace(/[.!]$/, ''); return act('ag-search', st.agent.query);
    }
    if (st.step === 'listings') {
      var l = st.listings;
      if (l.source && yes) return act('ls-confirm');
      if (/\b(my own|mine|my listings|own)\b/.test(low)) return act('ls-src', 'own');
      if (/brokerage|office|company|our listings/.test(low)) return act('ls-src', 'brokerage');
      var city = D.CITIES.filter(function (c) { return low.indexOf(c.toLowerCase()) >= 0; }).sort(function (a, b) { return b.length - a.length; })[0];
      var other = t.match(/\bin ([A-Z][\w'.-]*(?:\s+[A-Z][\w'.-]*){0,2})/);
      var type = /condo/.test(low) ? 'Condominium' : /townho/.test(low) ? 'Townhouse' : /house|single[- ]family|home(s)? with yard/.test(low) ? 'Single Family Residence' : null;
      var money = function (m) { var v = parseFloat(m[1].replace(/,/g, '')); if (/m|million/i.test(m[2] || '')) v *= 1e6; else if (/k|thousand/i.test(m[2] || '')) v *= 1e3; return Math.round(v); };
      var under = low.match(/(?:under|below|less than|max(?:imum)?|up to)\s*\$?([\d.,]+)\s*(m|million|k|thousand)?/), over = low.match(/(?:over|above|more than|min(?:imum)?|from)\s*\$?([\d.,]+)\s*(m|million|k|thousand)?/), beds = low.match(/(\d)\+?\s*(?:bed|br|bedroom)/);
      if (city || other || type || under || over || beds || /search/.test(low)) {
        l.source = 'search';
        if (city) l.search.city = city; else if (other) l.search.city = other[1];
        if (type) l.search.type = type;
        if (under) l.search.maxPrice = String(money(under));
        if (over) l.search.minPrice = String(money(over));
        if (beds) l.search.beds = beds[1];
        save(); var n = listingIds().length;
        say(n ? 'I found ' + n + ' matching listing' + (n === 1 ? '' : 's') + ' in the feed. Adjust the filters if you like, then confirm.' : 'The simulated feed has no sample listings for that search' + (l.search.city && D.CITIES.indexOf(l.search.city) < 0 ? ' in ' + l.search.city + ' (it only covers ' + D.CITIES.join(' and ') + ')' : '') + '. Try widening the filters.', 'listings');
        return render();
      }
    }
    if (st.step === 'website') {
      var tk = L.TEMPLATES.filter(function (x) { return low.indexOf(x.key) >= 0 || low.indexOf(x.name.toLowerCase()) >= 0; })[0];
      if (tk) { change(function (s) { s.website.template = tk.key; }); say(tk.name + ' applied. Have a look at the preview.', 'website'); return render(); }
      if (/without|no |remove|don.?t/.test(low) && /sold|about|contact|search/.test(low)) { var k = (low.match(/sold|about|contact|search/) || [])[0]; change(function (s) { s.website.pages[k] = false; }); say('Removed the ' + k + ' page.', 'website'); return render(); }
      if (yes || /build|preview/.test(low)) return act('ws-confirm');
    }
    if (st.step === 'launch') {
      var dm = t.match(/[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/i);
      if (dm && !/idxboost\.site/.test(dm[0])) { change(function (s) { s.launch.domain = { mode: 'own', name: dm[0].toLowerCase(), status: 'pending', attempts: 0, error: null }; }); render(); return act('dom-check'); }
      if (/free/.test(low)) return act('dm', 'free');
      if (/launch|publish|go live|yes/.test(low)) return act('publish');
      if (/preview/.test(low)) { render(); return openPreview(); }
    }
    say('I can help with ' + STEPS[idx(st.step)][1].toLowerCase() + ' here. Use the options above, or type something like \u201c' + placeholder().replace(/^e\.g\. /, '') + '\u201d.', st.step);
    render();
  }

  /* ── Acciones (compartidas por las dos entradas) ── */
  function advance(from, summary) {
    st.done[from] = true; if (st.launch.published) st.launch.dirty = true;
    var n = firstOpen();
    if (st.mode === 'assistant') you(summary, from);
    st.step = n; save();
    if (st.mode === 'assistant') {
      if (n === 'launch' && from === 'website') { ui.busy = 'Preparing your preview'; render(); setTimeout(function () { ui.busy = null; say(ASK.launch(), 'launch'); render(); }, 900); return; }
      say(ASK[n](), n);
    }
    render();
  }
  function act(a, v, el) {
    var b = st.brokerage, ag = st.agent, l = st.listings;
    switch (a) {
      case 'start': st.mode = 'assistant'; ui.chatOpen = true; if (!st.chat.length) say(ASK.brokerage(), 'brokerage'); save(); return render();
      case 'mode': st.mode = 'assistant'; ui.chatOpen = true; if (!st.chat.length) say(ASK.brokerage(), 'brokerage'); save(); return render();
      case 'exit': save(); st.mode = null; ui.preview = false; ui.chatOpen = true; return render();
      case 'buddy-toggle': ui.chatOpen = !ui.chatOpen; return render();
      case 'reset': localStorage.removeItem(KEY); st = fresh(); ui.preview = false; return render();
      case 'goto':
        if (v !== st.step && !st.done[v] && idx(v) > idx(firstOpen())) return;
        st.step = v; save();
        if (st.mode === 'assistant') say(st.done[v] ? 'Sure, let\u2019s review your ' + STEPS[idx(v)][1].toLowerCase() + '. Everything else stays as it is.' : ASK[v](), v);
        return render();
      case 'bk-search': {
        var q = (v || ($('#bkQ') || {}).value || b.query || '').trim(); b.query = q;
        if (q.length < 2) { toast('Type at least two letters of your office name.'); return; }
        ui.busy = 'Searching the brokerage directory'; render();
        return setTimeout(function () {
          ui.busy = null; b.results = D.searchBrokerages(q).map(function (x) { return x.id; }); b.lastQuery = q; save();
          if (st.mode === 'assistant') {
            if (!b.results.length) say('I couldn\u2019t find \u201c' + q + '\u201d in the directory. Try another spelling, or enter your office manually.', 'brokerage');
            else say(b.results.length === 1 ? 'I found one office. Is this yours?' : 'I found ' + b.results.length + ' offices with a similar name. Which one is yours?', 'brokerage');
          }
          render();
        }, 600);
      }
      case 'bk-pick': change(function (s) { s.brokerage.id = v; s.brokerage.manual = null; s.brokerage.editing = false; }); if (st.mode === 'assistant') { var pb = D.brokerage(v); you(pb.name); say('Got it: ' + pb.name + ', ' + pb.address + '. I can use its logo and colors on your site. Is this your office?', 'brokerage'); } return render();
      case 'bk-change': change(function (s) { s.brokerage.id = null; s.brokerage.manual = null; s.brokerage.editing = false; }); return render();
      case 'bk-manual': change(function (s) { s.brokerage.editing = false; s.brokerage.manualDraft = true; s.brokerage.manual = null; s.brokerage.id = null; }); if (st.mode === 'assistant') say('No problem. Send your office details in one message using this format: office name | street address | phone number. I’ll use those details to identify your brokerage.', 'brokerage'); return render();
      case 'bk-search-again': change(function (s) { s.brokerage.editing = false; s.brokerage.manual = null; }); return render();
      case 'bk-save': {
        var f = {}; document.querySelectorAll('[data-f]').forEach(function (i) { f[i.getAttribute('data-f')] = i.value.trim(); });
        var cur = b.manual || {}, err = !f.name || f.name.length < 2 ? 'Enter the office name.' : f.address.length < 8 ? 'Enter the office address.' : !phoneOk(f.phone) ? 'Enter the office phone with area code.' : '';
        if (err) { var e = $('#bkErr'); e.textContent = err; e.hidden = false; return; }
        change(function (s) { s.brokerage.manual = { id: 'manual', name: f.name, address: f.address, phone: f.phone, web: f.web, city: (f.address.split(',')[1] || '').trim(), brand: { dark: f.dark, accent: f.accent }, logo: cur.logo || null, listings: [] }; s.brokerage.editing = false; });
        if (st.mode === 'assistant') say('Saved. Use these details for your site?', 'brokerage');
        return render();
      }
      case 'bk-branding': change(function (s) { s.brokerage.branding = el.checked; }); return render();
      case 'bk-confirm': { var cb = B(); return advance('brokerage', cb.name + (st.brokerage.branding ? ' \u00b7 brokerage branding' : '')); }
      case 'ag-search': {
        var aq = (v || ($('#agQ') || {}).value || ag.query || '').trim(); ag.query = aq;
        if (aq.split(/\s+/).length < 2) { toast('Enter first and last name.'); if (st.mode === 'assistant') { say('What\u2019s your first and last name?', 'agent'); render(); } return; }
        ui.busy = 'Searching the agent directory'; render();
        return setTimeout(function () {
          ui.busy = null; ag.results = D.searchAgents(aq, st.brokerage.id).map(function (x) { return x.id; }); ag.lastQuery = aq; save();
          if (st.mode === 'assistant') {
            var r = ag.results;
            if (!r.length) say('I couldn\u2019t find \u201c' + aq + '\u201d in the directory. You can enter your details and MLS ID yourself.', 'agent');
            else if (r.length === 1) say('I found one profile. Is this you?', 'agent');
            else say('I found ' + r.length + ' agents with a similar name. Which one is you? Check the office and MLS ID.', 'agent');
          }
          render();
        }, 600);
      }
      case 'ag-pick': change(function (s) { s.agent.id = v; s.agent.manual = null; s.agent.phone = ''; s.agent.email = ''; s.agent.title = ''; s.agent.editingSearch = false; s.agent.tried = false; });
        if (st.mode === 'assistant') { var pa = A(); you(pa.name + ' \u00b7 MLS ' + pa.mlsId); say('Here\u2019s your profile from the directory. Check your contact details and add a photo if you have one.', 'agent'); }
        return render();
      case 'ag-change': change(function (s) { s.agent.id = null; s.agent.manual = null; s.agent.editingSearch = false; }); if (st.mode === 'assistant') say('Okay. Search with a different name, or enter your details.', 'agent'); return render();
      case 'ag-manual': change(function (s) { s.agent.manualPending = true; s.agent.manual = null; s.agent.id = null; s.agent.editingSearch = false; }); if (st.mode === 'assistant') say('I couldn’t find a matching profile. Send your MLS ID, phone and email in one message, separated by |. I’ll keep your name as ' + (ag.query || 'the name you provided') + '.', 'agent'); return render();
      case 'ag-edit': change(function (s) { s.agent.editing = true; }); return render();
      case 'ag-confirm': {
        readAgentFields(); ag.tried = true; var errs = agentErrors();
        if (Object.keys(errs).length) { save(); render(); var bad = $('[aria-invalid=true]'); if (bad) bad.focus(); return; }
        ag.editing = false; var ca = A(); return advance('agent', ca.name + ' \u00b7 MLS ' + ca.mlsId);
      }
      case 'ag-photo-rm': change(function (s) { s.agent.photo = null; }); return render();
      case 'ls-src': change(function (s) { s.listings.source = v; }); if (st.mode === 'assistant') { var n = listingIds().length; say(v === 'search' ? 'Tell me the city, property type and any price or bedroom filters you want. For example: condos in Miami under $1.5M.' : 'I found ' + n + ' active listing' + (n === 1 ? '' : 's') + ' in the feed. Review the selection and confirm when you’re ready.', 'listings'); } return render();
      case 'ls-confirm': return advance('listings', ({ own: 'My own listings', brokerage: 'Brokerage listings', search: 'Search' + (l.search.city ? ' in ' + l.search.city : '') })[l.source] + ' \u00b7 ' + listingIds().length + ' listings');
      case 'ws-tpl': change(function (s) { s.website.template = v; }); return render();
      case 'ws-page': change(function (s) { s.website.pages[v] = el.checked; }); return render();
      case 'ws-alt': {
        var k = v.split(':'), lab = toLab(), opts = L.suggest(lab, k[1], k[2]), curv = (buildSite().site.pages.filter(function (p) { return p.kind === k[0]; })[0].sections.filter(function (s) { return s.role.replace('-agent', '') === k[1]; })[0] || { content: {} }).content[k[2]];
        var i = opts.indexOf(curv); change(function (s) { s.website.edits[v] = opts[(i + 1) % opts.length] || curv; }); return render();
      }
      case 'ws-confirm': if (!st.website.template) st.website.template = recTemplate()[0]; return advance('website', L.byKey(L.TEMPLATES, st.website.template).name + ' template');
      case 'dm': change(function (s) { s.launch.domain.mode = v; s.launch.domain.error = null; if (v === 'free') s.launch.domain.status = 'done'; else if (s.launch.domain.status !== 'done' || !s.launch.domain.name) s.launch.domain.status = 'pending'; }); return render();
      case 'dom-check': {
        var d = st.launch.domain, dv = ((($('#domIn') || {}).value || d.name) || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
        if (!/^(?!-)[a-z0-9-]{1,63}(\.[a-z0-9-]{1,63})*\.[a-z]{2,}$/.test(dv)) { d.name = dv; d.error = 'Enter a domain like janeriverahomes.com.'; d.status = 'error'; save(); return render(); }
        d.name = dv; d.status = 'progress'; d.error = null; save(); render();
        return setTimeout(function () {
          d.attempts = (d.attempts || 0) + 1;
          if (d.attempts < 2) { d.status = 'error'; d.error = 'The DNS records for ' + dv + ' aren\u2019t there yet. Add the two records below where you bought the domain, then check again.'; }
          else { d.status = 'done'; d.error = null; }
          save(); if (st.mode === 'assistant') say(d.status === 'done' ? dv + ' is connected. You can launch now.' : d.error, 'launch'); render();
        }, 800);
      }
      case 'publish': {
        var phases = ['Checking your pages and listings', 'Issuing your HTTPS certificate', 'Publishing to ' + siteUrl().replace('https://', '')], i2 = 0;
        (function stepP() {
          ui.publishing = phases[i2]; render(); i2++;
          if (i2 < phases.length) return setTimeout(stepP, 550);
          setTimeout(function () {
            ui.publishing = null; var bs = buildSite(), bb = B();
            var pk = bs.site.meta.stylePreset; st.launch.published = { at: Date.now(), url: siteUrl(), site: bs.site, preset: { key: pk, data: NS.PRESET_DATA[pk], meta: NS.PRESET_META[pk] }, logo: bs.lab.profile.logo, logoLight: bs.lab.profile.logoLight, photo: bs.lab.profile.photo, brokerage: bb ? { name: bb.name, address: bb.address } : null, logoBranding: st.brokerage.branding };
            st.launch.dirty = false; st.launch.count = (st.launch.count || 0) + 1; st.done.launch = true; save();
            if (st.mode === 'assistant') say('Your site is live at ' + siteUrl() + ' (simulated). You can open it, and come back here any time to change your details or listings and publish again.', 'launch');
            render(); toast('Your site is live (simulated).');
          }, 600);
        })();
        return;
      }
    }
  }
  function readAgentFields() {
    var ag = st.agent, m = ag.manual;
    document.querySelectorAll('[data-ag]').forEach(function (i) {
      var k = i.getAttribute('data-ag'), val = i.value;
      if (m && (k === 'name' || k === 'mls')) m[k === 'mls' ? 'mlsId' : 'name'] = val.trim();
      else if (k === 'phone' || k === 'email' || k === 'title' || k === 'bio') ag[k] = val;
    });
    save();
  }

  /* ── Render ── */
  function topHtml(inApp) {
    return '<header class="top"><div class="top__brand"><img src="assets/logo.svg" alt="IDXBoost"><span class="top__title">AI Website Setup</span></div><div class="top__right">' +
      (inApp ? '<button type="button" class="btn btn--sm" data-act="full-preview">' + I('eye') + 'Preview</button><button type="button" class="btn btn--sm btn--ghost" data-act="exit">Save & exit</button>' : '') + '</div></header>';
  }
    function startHtml() {
    var resume = st.mode === null && (st.done.brokerage || st.chat.length || st.brokerage.id);
    return topHtml(false) + '<main class="start2"><div class="start2__in"><p class="eyebrow">IDXBoost Website</p><h1>Your real estate website, ready in minutes.</h1><p class="lead">We use your brokerage, your profile, your MLS and the listings you choose. You confirm, we set it up.</p>' +
      (resume ? '<div class="resume"><div><b>Continue where you left off</b><span>' + (st.launch.published ? 'Launched \u00b7 ' : '') + STEPS[idx(st.step)][1] + ' \u00b7 ' + Object.keys(st.done).length + ' setup sections completed</span></div><div class="acts"><button type="button" class="btn" data-act="reset">Start over</button><button type="button" class="btn btn--primary" data-act="start" data-v="assistant">Continue</button></div></div>' : '') +
      '<div class="entry"><button type="button" class="entry__card" data-act="start" data-v="assistant"><span class="entry__ico">' + I('arrow') + '</span><b>Launch your site</b><span>You have your brokerage, MLS ID and listings ready. Answer a few quick questions and we’ll prepare your site.</span><small>About 5 minutes</small></button>' +
      '<button type="button" class="entry__card entry__card--ai" data-act="start" data-v="assistant"><span class="entry__ico">' + I('sparkles') + '</span><b>Build by AI</b><span>Help me create my site with your brokerage’s AI assistant. It will find your profile and listings, then prepare your website.</span><small>Guided conversation</small></button></div>' +
      '<p class="fine">Brokerage, agent and MLS lookups are simulated in this prototype. Sample listings are not real properties.</p></div></main>';
  }
  function stageHtml() {
    var r = buildSite(), pages = r.site.pages.map(function (p) { return [p.kind, p.title]; });
    if (!pages.some(function (p) { return p[0] === ui.page; })) ui.page = 'home';
    return '<section class="stage" aria-label="Site preview"><div class="stage__bar"><select class="in" id="pvPage" data-act="pv-page" aria-label="Page" style="width:auto;height:32px">' + pages.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === ui.page ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select><span class="hint grow">' + (st.done.website ? 'Your site' : 'Preview updates as you go') + '</span><div class="seg" role="group" aria-label="Preview device">' + ['desktop', 'mobile'].map(function (d) { return '<button type="button" data-act="device" data-v="' + d + '" aria-pressed="' + (ui.device === d) + '" aria-label="' + d + ' preview">' + I(d) + '</button>'; }).join('') + '</div><button type="button" class="btn btn--sm" data-act="full-preview">' + I('external') + '<span class="lbl">Full preview</span></button></div><div class="stage__scroll" id="pvScroll"><div class="frame" id="frame" data-device="' + ui.device + '"></div></div></section>';
  }
  function paintPreview() {
    var f = $('#frame'); if (!f) return;
    var r = buildSite(); f.innerHTML = NS.renderSite(r.site, ui.page, {}); decorate(f, r.lab);
  }
  function paintMinis(root) {
    (root || document).querySelectorAll('[data-mini]').forEach(function (m) {
      var k = m.getAttribute('data-mini'), saved = st.website.template; st.website.template = k;
      var r = buildSite(); st.website.template = saved;
      m.innerHTML = NS.renderSite(r.site, 'home', {}); decorate(m, r.lab);
      m.style.transform = 'scale(' + ((m.parentNode.clientWidth || 160) / 1200) + ')';
    });
  }
  function panelHtml() {
    var s = st.step, i = idx(s);
    var intro = { brokerage: 'Find your office in the IDXBoost directory. Its logo, colors and contact details can be used on your site.', agent: 'Find your profile and confirm your contact details and MLS ID.', listings: 'Choose which properties your site shows. They come from the MLS feed.', website: 'Confirm the template, pages and texts. Everything uses your brokerage branding and profile.', launch: 'Review your site, pick a web address and launch.' }[s];
    return '<section class="flow" aria-labelledby="flowT"><div class="flow__body"><p class="eyebrow">Step ' + (i + 1) + ' of 5</p><h1 id="flowT" tabindex="-1">' + STEPS[i][1] + '</h1><p class="lead">' + intro + '</p>' + W[s]() + '</div><div class="flow__foot">' + (i > 0 ? '<button type="button" class="btn" data-act="goto" data-v="' + STEPS[i - 1][0] + '">' + I('back') + 'Back</button>' : '<span></span>') + '<button type="button" class="link" data-act="mode" data-v="assistant">' + I('sparkles').replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px;color:#ef3d4e"') + ' Ask the assistant</button>' + (st.done[s] && s !== 'launch' ? '<button type="button" class="btn btn--primary" data-act="goto" data-v="' + firstOpen() + '">Continue' + I('arrow') + '</button>' : '<span></span>') + '</div></section>';
  }
  function buddySvg() {
    return '<svg class="buddy-mark" viewBox="0 0 52 56" aria-hidden="true"><path class="buddy-flame" d="M30 3C33 13 44 17 44 30c0 13-8 22-19 22C13 52 5 43 5 32c0-9 5-16 13-23-1 9 3 12 7 14 2-7 4-13 5-20Z"/><ellipse cx="19" cy="34" rx="3.1" ry="4" fill="#fff"/><ellipse cx="31" cy="34" rx="3.1" ry="4" fill="#fff"/><circle class="buddy-pupil" cx="20" cy="35" r="1.5" fill="#2B3547"/><circle class="buddy-pupil" cx="32" cy="35" r="1.5" fill="#2B3547"/></svg>';
  }
  function buddyLauncherHtml() {
    return '<button type="button" class="buddy-launcher buddy-launcher--panel" data-act="buddy-toggle" aria-label="Open IDXBoost Buddy">' + buddySvg() + '<span>Ask IDXBoost Buddy</span></button>';
  }
  function convoHtml() {
    var photoAttach = st.step === 'agent' && A() ? '<label class="chat-attach" title="Upload profile photo" aria-label="Upload profile photo">' + I('image') + '<input type="file" accept="image/*" class="sr" data-act="ag-photo"></label>' : '';
    return '<section class="chat" aria-label="IDXBoost Buddy setup assistant"><div class="buddy-head"><div class="buddy-head__identity">' + buddySvg() + '<span><b>IDXBoost Buddy</b><small>Your website setup assistant</small></span></div><button type="button" class="buddy-close" data-act="buddy-toggle" aria-label="Minimize assistant">−</button></div><div class="chat__log" id="chatLog" role="log" aria-live="polite">' + chatHtml() + '</div><div class="chat__comp"><div class="composer" id="chatComp">' + photoAttach + '<label class="sr" for="chatIn">Message</label><textarea id="chatIn" rows="1" maxlength="400" placeholder="' + esc(placeholder()) + '"></textarea><button type="button" class="send" id="chatSend" aria-label="Send" disabled>' + I('send') + '</button></div></div></section>';
  }
  function render() {
    clearTimeout(soonT);
    var app = document.getElementById('app'), focusId = document.activeElement && document.activeElement.id, val = focusId && document.activeElement.value;
    if (!st.mode) { app.innerHTML = startHtml(); document.title = 'IDXBoost — Website setup'; return; }
    st.lastMode = st.mode;
    var inVal = ($('#chatIn') || {}).value || '';
    app.innerHTML = topHtml(true) + '<main class="setup2' + (ui.preview ? ' show-preview' : '') + '" id="main">' + (st.mode === 'assistant' ? (ui.chatOpen ? convoHtml() : buddyLauncherHtml()) : panelHtml()) + stageHtml() + '</main>';
    paintPreview(); paintMinis();
    var log = $('#chatLog'); if (log) log.scrollTop = log.scrollHeight;
    var ci = $('#chatIn'); if (ci) { ci.value = inVal; syncSend(); }
    if (focusId) { var f = document.getElementById(focusId); if (f && f.tagName !== 'BUTTON') { f.focus({ preventScroll: true }); if (val != null && 'value' in f && f.type !== 'file' && f.type !== 'checkbox' && f.type !== 'radio') { try { f.value = val; } catch (e) {} } } }
  }
  var soonT = null;
  function soon() { clearTimeout(soonT); soonT = setTimeout(function () { soonT = null; render(); }, 220); }
  function syncSend() { var ta = $('#chatIn'), b = $('#chatSend'), c = $('#chatComp'); if (!ta) return; var ok = !ui.busy && ta.value.trim().length > 0; b.disabled = !ok; c.classList.toggle('has-text', ok); }
  function toast(t) { var o = $('.toast'); if (o) o.remove(); var d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 4000); }
  function openPreview() {
    var page = 'home', dev = 'desktop', o = document.createElement('div');
    o.className = 'ovl'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Full site preview');
    function paint() {
      var r = buildSite();
      o.innerHTML = '<div class="ovl__box"><div class="ovl__head"><h2>Preview</h2><div class="chips">' + r.site.pages.map(function (p) { return '<button type="button" class="chip" data-pv="' + p.kind + '" aria-pressed="' + (p.kind === page) + '">' + esc(p.title) + '</button>'; }).join('') + '</div><span style="flex:1"></span><div class="seg" role="group" aria-label="Device">' + ['desktop', 'tablet', 'mobile'].map(function (d) { return '<button type="button" data-dv="' + d + '" aria-pressed="' + (dev === d) + '" aria-label="' + d + '">' + I(d) + '</button>'; }).join('') + '</div><button type="button" class="btn btn--sm btn--primary" data-x>Close preview</button></div><div class="ovl__body"><div class="stage__scroll" style="background:#e9edf1"><div class="frame" data-device="' + dev + '">' + NS.renderSite(r.site, page, {}) + '</div></div></div></div>';
      decorate(o, r.lab);
    }
    o.addEventListener('click', function (e) {
      var b;
      if (e.target === o || e.target.closest('[data-x]')) { o.remove(); return; }
      if ((b = e.target.closest('[data-pv]'))) { page = b.getAttribute('data-pv'); paint(); }
      else if ((b = e.target.closest('[data-dv]'))) { dev = b.getAttribute('data-dv'); paint(); }
      else if ((b = e.target.closest('.ovl [data-nav]'))) { e.preventDefault(); page = b.getAttribute('data-nav'); paint(); }
    });
    paint(); document.body.appendChild(o); o.querySelector('[data-x]').focus();
  }
  function readImage(file, max, cb) {
    if (!file || !/^image\//.test(file.type)) { toast('Choose an image file.'); return; }
    var r = new FileReader(); r.onload = function () { var img = new Image(); img.onload = function () { var k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); cb(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.85)); }; img.src = r.result; }; r.readAsDataURL(file);
  }

  /* ── Eventos ── */
  document.addEventListener('click', function (e) {
    var nav = e.target.closest('#frame [data-nav]'); if (nav) { e.preventDefault(); ui.page = nav.getAttribute('data-nav'); var s = $('#pvPage'); if (s) s.value = ui.page; paintPreview(); return; }
    var t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
    var a = t.getAttribute('data-act'), v = t.getAttribute('data-v');
    if (t.tagName === 'INPUT' && (t.type === 'checkbox' || t.type === 'radio' || t.type === 'file')) return;
    if (a === 'toggle-preview') { ui.preview = !ui.preview; return render(); }
    if (a === 'hide-preview') { ui.preview = false; return render(); }
    if (a === 'device') { ui.device = v; document.querySelectorAll('[data-act=device]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === t)); }); var f = $('#frame'); if (f) f.setAttribute('data-device', v); return; }
    if (a === 'full-preview') return openPreview();
    if (/^(bk-q|ag-q)$/.test(a)) return;
    e.preventDefault(); act(a, v, t);
  });
  document.addEventListener('change', function (e) {
    var t = e.target, a = t.getAttribute('data-act');
    if (a === 'bk-branding' || a === 'ws-page') return act(a, t.getAttribute('data-v'), t);
    if (a === 'ls-src') return act('ls-src', t.value, t);
    if (a === 'dm') return act('dm', t.value, t);
    if (a === 'pv-page') { ui.page = t.value; return paintPreview(); }
    if (a === 'bk-logo') return readImage(t.files[0], 500, function (d) { var m = st.brokerage.manual || {}; document.querySelectorAll('[data-f]').forEach(function (i) { m[i.getAttribute('data-f')] = i.value; }); st.brokerage.manual = { name: m.name || '', address: m.address || '', phone: m.phone || '', web: m.web || '', brand: { dark: m.dark || '#13315C', accent: m.accent || '#B08D57' }, logo: d, listings: [] }; save(); render(); });
    if (a === 'ag-photo') return readImage(t.files[0], 600, function (d) { readAgentFields(); change(function (s) { s.agent.photo = d; }); render(); });
    if (t.hasAttribute('data-ls')) { change(function (s) { s.listings.search[t.getAttribute('data-ls')] = t.value.replace(/[^\d.a-zA-Z ,'-]/g, '').trim(); }); return soon(); }
    if (t.hasAttribute('data-ls-pref')) { change(function (s) { s.listings[t.getAttribute('data-ls-pref')] = t.value; }); return soon(); }
    if (t.hasAttribute('data-ws')) { change(function (s) { s.website.edits[t.getAttribute('data-ws')] = t.value; }); return paintPreview(); }
    if (t.hasAttribute('data-ag')) { readAgentFields(); paintPreview(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'chatIn') { syncSend(); t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight) + 'px'; return; }
    if (t.getAttribute('data-act') === 'bk-q') st.brokerage.query = t.value;
    if (t.getAttribute('data-act') === 'ag-q') st.agent.query = t.value;
    if (t.hasAttribute('data-ws')) { st.website.edits[t.getAttribute('data-ws')] = t.value; if (st.launch.published) st.launch.dirty = true; save(); paintPreview(); }
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t.id === 'chatIn' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); var v = t.value.trim(); if (!v || ui.busy) return; t.value = ''; syncSend(); interpret(v); return; }
    if (e.key === 'Enter' && t.id === 'bkQ') { e.preventDefault(); act('bk-search'); }
    if (e.key === 'Enter' && t.id === 'agQ') { e.preventDefault(); act('ag-search'); }
    if (e.key === 'Escape' && $('.ovl')) $('.ovl').remove();
  });
  document.addEventListener('click', function (e) { if (e.target.closest('#chatSend')) { var ta = $('#chatIn'), v = ta.value.trim(); if (!v || ui.busy) return; ta.value = ''; syncSend(); interpret(v); } });
  window.addEventListener('resize', function () { paintMinis(); });
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    document.querySelectorAll('.buddy-mark .buddy-pupil').forEach(function (p) {
      var r = p.ownerSVGElement.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / Math.max(1, r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / Math.max(1, r.height / 2);
      p.style.transform = 'translate(' + Math.max(-1, Math.min(1, dx)) * 1.1 + 'px,' + Math.max(-1, Math.min(1, dy)) * 1.1 + 'px)';
    });
  });

  NS.SETUP = { st: function () { return st; }, buildSite: buildSite, listingIds: listingIds, render: render };
  render();
})(window.IDXAI = window.IDXAI || {});
