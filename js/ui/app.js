/* Capa de UI: pantallas, conversación guiada, Preparing, espacio de trabajo Review, Setup y confirmación. */
(function (NS) {
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var esc = NS.esc, I = NS.icon;
  var app = $('#app'), bar = $('#bar'), live = $('#live');
  var store = new NS.Store(), provider = new NS.MockProvider();
  NS.reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mobile = function () { return window.matchMedia('(max-width:760px)').matches; };

  var S = {
    screen: 'start',
    answers: { fullName: NS.AGENT.name, mainMarket: null, focus: [], clients: [], goal: null, tone: null, style: null, why: '' },
    answered: {}, q: 0, draft: NS.Store.restore(),
    rv: { page: 'home', device: 'desktop', selected: null, pop: null, collapsed: false, chatOpen: false, refining: null, prop: 0, gen: false },
    msgs: [], busy: false, changed: null
  };
  function autoGrow(t) { t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight) + 'px'; }
  function announce(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }

  /* ── Barra superior ───────────────────────────────────────────────── */
  var STEPS = [['start', 'Get started'], ['personalize', 'Personalize'], ['review', 'Your website']];
  function stepIndex() { return { start: 0, personalize: 1, preparing: 1, review: 2, setup: 2 }[S.screen]; }
  function renderBar() {
    var si = stepIndex();
    var steps = '<ol class="steps" aria-label="Progress">' + STEPS.map(function (s, i) {
      var st = i < si || (S.screen === 'preparing' && i === 1) ? 'is-done' : i === si ? 'is-current' : '';
      return '<li class="' + st + '"' + (i === si && S.screen !== 'preparing' ? ' aria-current="step"' : '') + '><span class="n">' + (st === 'is-done' ? I('check') : i + 1) + '</span>' + s[1] + '</li>';
    }).join('') + '</ol>';
    var acts = '';
    if (S.screen === 'review') {
      acts = '<button type="button" class="btn btn--ghost btn--icon" data-bar="undo" aria-label="Undo"' + (store.past.length ? '' : ' disabled') + '>' + I('undo') + '</button>' +
        '<button type="button" class="btn btn--ghost btn--icon" data-bar="redo" aria-label="Redo"' + (store.future.length ? '' : ' disabled') + '>' + I('redo') + '</button>' +
        '<button type="button" class="btn only-desk" data-bar="setup">' + I('settings') + 'Website setup</button>' +
        '<button type="button" class="btn btn--ghost btn--icon" data-bar="theme" aria-label="Edit theme" title="Edit theme">' + I('palette') + '</button>' +
        '<button type="button" class="btn cms-preview" data-bar="preview">Preview</button>' +
        '<button type="button" class="btn btn--primary" data-bar="create">Save draft</button>';
    } else if (S.screen === 'setup') {
      acts = '<button type="button" class="btn" data-bar="back">' + I('back') + 'Back to preview</button>';
    }
    bar.className = 'bar' + (S.screen === 'review' ? ' cms-extension' : '') + (S.screen === 'review' || S.screen === 'setup' ? ' is-review' : '');
    bar.innerHTML = '<div class="bar__brand"><img src="assets/logo.svg" alt="IDXBoost">' + '<span class="bar__product">Website Builder</span>' + '</div>' + steps + '<div class="bar__actions">' + acts + '</div>';
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bar]'); if (!b || b.disabled) return;
    var k = b.getAttribute('data-bar');
    if (k === 'undo') doUndo(); else if (k === 'redo') doRedo();
    else if (k === 'setup') go('setup'); else if (k === 'back') go('review');
    else if (k === 'create') openConfirm();
    else if (k === 'theme') openTheme();
    else if (k === 'preview') openPreview();
    else if (k === 'ai') { if (S.rv.collapsed) focusAI(); else { S.rv.collapsed = true; S.rv.chatOpen = false; $('#rv').classList.add('is-collapsed'); $('#rv').classList.remove('is-chat-open'); syncAIButton(); placeOverlay(); } }
  });

  function go(screen) {
    var previous = S.screen; S.screen = screen; renderBar();
    ({ start: renderStart, personalize: renderPersonalize, preparing: renderPreparing, review: renderReview, setup: renderSetup })[screen]();
    var view = app.firstElementChild; if (view) { view.classList.add("view-arrival"); if (screen === "review" && previous === "preparing") view.classList.add("workspace-welcome"); }
    window.scrollTo(0, 0);
  }

  /* ── Get started (pantalla original, refinada) ────────────────────── */
  function renderStart() {
    var d = S.draft && S.draft.site;
    app.innerHTML = '<main class="screen start"><div class="start__in">' +
      '<div><p class="muted" style="margin:0">Welcome, ' + esc(NS.AGENT.firstName) + '</p><h1>Let\u2019s create your website</h1><p class="muted" style="margin:8px 0 0">Your name, photo, contact and IDX filters come from your cPanel profile. You can change everything later.</p></div>' +
      (d ? '<div class="pick" style="width:100%;flex-direction:row;align-items:center;justify-content:space-between;border-color:var(--idx-blue);background:var(--accent)"><div><strong>Continue where you left off</strong><small style="display:block">With AI \u00b7 ' + esc(NS.GOALS.filter(function (g) { return g[0] === d.meta.recipe; })[0][1]) + ' \u00b7 ' + esc(NS.PRESET_META[d.meta.stylePreset].name) + '</small></div><div style="display:flex;gap:8px"><button type="button" class="btn" data-start="discard">Start over</button><button type="button" class="btn btn--primary" data-start="resume">Continue</button></div></div>' : '') +
      '<div class="start__cards">' +
      '<button type="button" class="pick pick--ai ai-lightning" data-start="ai"><span class="pick__ico"><span class="pick__glyph pick__glyph--ai" aria-hidden="true">\u2726</span></span><strong>Build it with AI</strong><span class="muted">Answer a few quick questions. AI builds your site, then you refine it by chatting.</span><small>6 quick answers + about a minute to generate.</small></button>' +
      '<button type="button" class="pick" data-start="template"><span class="pick__ico"><span class="pick__glyph" aria-hidden="true">\u25a6</span></span><strong>Start with a template</strong><span class="muted">Browse the templates your broker offers. Sample texts and photos included.</span><small>3 steps \u00b7 4 templates \u00b7 change styles any time.</small></button>' +
      '</div><p class="muted" style="font-size:13px;margin:0">Your site stays a draft until you publish it.</p></div></main>';
  }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-start]'); if (!b) return;
    var k = b.getAttribute('data-start');
    if (k === 'ai') { S.q = 0; go('personalize'); }
    else if (k === 'template') toast('The template path keeps the current production flow. It is not part of this prototype.');
    else if (k === 'resume') { store.site = S.draft.site; store.past = S.draft.past || []; store.future = S.draft.future || []; S.answers = store.site.answers; S.msgs = [{ r: 'a', t: 'Welcome back. Your draft is as you left it.' }]; go('review'); }
    else if (k === 'discard') { NS.Store.clear(); S.draft = null; renderStart(); }
  });

  /* ── Personalize: guiado, sin chat; cada clic avanza ─────────────── */
  function labelOf(list, k) { var x = list.filter(function (i) { return i[0] === k; })[0]; return x ? x[1] : k; }
  /* Opciones de negocio traducidas a los valores reales de schemas.ts (FOCUS, CLIENTS). */
  var FOCUS_OPTS = [
    { k: 'luxury', icon: 'gem', t: 'Luxury real estate', d: 'High-end and waterfront homes', v: ['luxury', 'waterfront'] },
    { k: 'residential', icon: 'home', t: 'Residential homes', d: 'Families and first-time buyers', v: ['first-time-buyers'] },
    { k: 'condos', icon: 'building', t: 'Condos & investment', d: 'Condos, rentals and investors', v: ['condos', 'investors'] },
    { k: 'developments', icon: 'crane', t: 'New developments', d: 'Pre-construction projects', v: ['pre-construction'] },
    { k: 'team', icon: 'users', t: 'Real estate team', d: 'A team site with several agents', v: ['team'] }
  ];
  var CLIENT_OPTS = [
    { k: 'buyers', icon: 'key', t: 'Buyers', d: 'People looking for a home', v: ['buyers'] },
    { k: 'sellers', icon: 'tag', t: 'Sellers', d: 'Owners ready to sell', v: ['sellers'] },
    { k: 'both', icon: 'swap', t: 'Both', d: 'Buyers and sellers alike', v: ['buyers', 'sellers'] },
    { k: 'international', icon: 'globe', t: 'International clients', d: 'Buyers from abroad', v: ['international', 'buyers'] }
  ];
  var QS = [
    { id: 'market', type: 'market', title: function () { return 'Where do you mainly work?'; }, hint: 'Your name, contact and IDX filters already come from cPanel.', chip: function (a) { return a.mainMarket; } },
    { id: 'focus', type: 'choice', opts: FOCUS_OPTS, key: 'focus', title: function () { return 'What\u2019s your primary focus?'; }, hint: 'Pick the one that best describes your business.', chip: function () { return pickTitle(FOCUS_OPTS, S.pick.focus); } },
    { id: 'clients', type: 'choice', opts: CLIENT_OPTS, key: 'clients', title: function () { return 'Who do you mostly work with?'; }, chip: function () { return pickTitle(CLIENT_OPTS, S.pick.clients); } },
    { id: 'goal', type: 'goal', title: function () { return 'What should your website do first?'; }, hint: 'This decides which sections lead your home page.', chip: function (a) { return labelOf(NS.GOALS, a.goal); } },
    { id: 'tone', type: 'tone', title: function () { return 'How should your texts sound?'; }, chip: function (a) { return labelOf(NS.TONES, a.tone) + ' tone'; } },
    { id: 'style', type: 'style', title: function () { return 'How should your brand feel?'; }, hint: 'Choose a visual direction for your business. We’ll bring your personalized real estate website to life.', chip: function (a) { return NS.PRESET_META[a.style].name + ' style'; } }
  ];
  S.pick = {};
  function pickTitle(opts, k) { var o = opts.filter(function (x) { return x.k === k; })[0]; return o ? o.t : ''; }

  function renderPersonalize() {
    app.innerHTML = '<main class="screen pz" aria-labelledby="qTitle">' +
      '<div class="pz__answers"><div class="pz__chips" id="chips" role="list" aria-label="Your answers"></div><button type="button" class="linkbtn" id="histBtn" aria-expanded="false" aria-controls="history">History</button></div>' +
      '<div class="pz__stage"><div class="q" id="q"></div></div>' +
      '<div class="pz__foot"><span id="pzProg"></span><button type="button" class="linkbtn" id="pzBack">Back</button></div>' +
      '<div class="history" id="history" hidden></div></main>';
    $('#pzBack').addEventListener('click', function () { if (S.q > 0) showQ(S.q - 1); else go('start'); });
    $('#histBtn').addEventListener('click', toggleHistory);
    $('#chips').addEventListener('click', function (e) { var c = e.target.closest('[data-q]'); if (c) showQ(+c.getAttribute('data-q')); });
    var q = $('#q');
    q.addEventListener('click', onQClick);
    q.addEventListener('keydown', onQKey);
    renderChips();
    showQ(S.q, true);
  }
  function renderChips(newId) {
    $('#chips').innerHTML = QS.map(function (q, i) {
      if (!S.answered[q.id]) return '';
      return '<button type="button" role="listitem" class="achip' + (q.id === newId ? ' is-new' : '') + '" data-q="' + i + '" aria-label="Change answer: ' + esc(q.chip(S.answers)) + '">' + esc(q.chip(S.answers)) + '</button>';
    }).join('');
    $('#history').innerHTML = '<h2>Your answers</h2><dl>' + QS.filter(function (q) { return S.answered[q.id]; }).map(function (q) { return '<dt>' + esc(q.title()) + '</dt><dd>' + esc(q.chip(S.answers)) + '</dd>'; }).join('') + '</dl>' + (Object.keys(S.answered).length ? '' : '<p class="muted">No answers yet.</p>');
  }
  function toggleHistory() {
    var h = $('#history'), b = $('#histBtn'), open = h.hidden;
    h.hidden = !open; b.setAttribute('aria-expanded', String(open));
  }
  function radio(attrs, checked, inner, cls) {
    return '<button type="button" class="' + cls + '" role="radio" aria-checked="' + checked + '" tabindex="-1" ' + attrs + '>' + inner + '</button>';
  }
  function showQ(i, first) {
    S.q = i;
    var q = QS[i], a = S.answers, html = '';
    html += '<h1 class="q__title" id="qTitle" tabindex="-1">' + esc(q.title()) + '</h1>' + (q.hint ? '<p class="q__hint">' + esc(q.hint) + '</p>' : '');
    if (q.type === 'market') {
      var other = a.mainMarket && [NS.AGENT.city, 'Miami'].indexOf(a.mainMarket) < 0;
      html += '<div class="opts" role="radiogroup" aria-labelledby="qTitle">' +
        radio('data-val="' + esc(NS.AGENT.city) + '"', a.mainMarket === NS.AGENT.city, esc(NS.AGENT.city) + '<span class="opt__tag">From cPanel</span>', 'opt') +
        radio('data-val="Miami"', a.mainMarket === 'Miami', 'Miami', 'opt') +
        radio('data-other', other, 'Other area\u2026', 'opt') + '</div>' +
        '<div class="other" id="otherBox"' + (other ? '' : ' hidden') + '><label class="sr-only" for="otherInput">Your main area</label><input id="otherInput" type="text" maxlength="60" placeholder="City or area, e.g. Coral Gables" value="' + (other ? esc(a.mainMarket) : '') + '"><button type="button" class="btn btn--primary" data-other-ok>Use this area</button></div>';
    } else if (q.type === 'choice') {
      html += '<div class="choices' + (q.opts.length === 4 ? ' choices--4' : '') + '" role="radiogroup" aria-labelledby="qTitle">' + q.opts.map(function (o) {
        return radio('data-pick="' + o.k + '"', S.pick[q.id] === o.k, '<span class="choice__ico">' + I(o.icon) + '</span><strong>' + esc(o.t) + '</strong><span>' + esc(o.d) + '</span>', 'choice');
      }).join('') + '</div>';
    } else if (q.type === 'tone') {
      var rt = NS.defaultTone(a.focus);
      html += '<div class="opts" role="radiogroup" aria-labelledby="qTitle">' + NS.TONES.map(function (o) {
        return radio('data-val="' + o[0] + '"', a.tone === o[0], esc(o[1]) + (rt === o[0] ? '<span class="opt__tag">Suggested</span>' : ''), 'opt');
      }).join('') + '</div>';
    } else if (q.type === 'goal') {
      var rg = NS.defaultGoal(a.clients);
      html += '<div class="cards" role="radiogroup" aria-labelledby="qTitle">' + NS.GOALS.map(function (g) {
        var visual = {'buyer-leads':['Attract more buyers','Help buyers find their next home.','Search · Featured listings',0], 'win-listings':['Win more listings','Show owners why they should sell with you.','Valuation · Recent sales',3], 'build-brand':['Build your personal brand','Make your expertise the reason clients choose you.','Agent profile · Reviews',5]}[g[0]];
        return radio('data-val="' + g[0] + '"', a.goal === g[0], '<span class="gcard__photo"><img alt="" src="' + NS.samplePhoto(visual[3]) + '"></span>' + (rg === g[0] ? '<span class="opt__tag">Suggested</span>' : '') + '<strong>' + visual[0] + '</strong><span>' + visual[1] + '</span><span class="gcard__benefit">' + visual[2] + '</span>', 'gcard');
      }).join('') + '</div>';
    } else if (q.type === 'style') {
      var order = NS.recommendLooks(a.tone || 'professional', a.focus);
      html += '<p class="brand-context">' + esc('Selected for your ' + (pickTitle(FOCUS_OPTS, S.pick.focus) || 'real estate').toLowerCase() + ' business in ' + a.mainMarket + '.') + '</p>';
      html += '<div class="styles" role="radiogroup" aria-labelledby="qTitle">' + order.map(function (k, idx) {
        var p = NS.PRESET_DATA[k], m = NS.PRESET_META[k], pl = p.palette, dark = p.page.colorScheme === 'darkest';
        var bg = dark ? pl.darkest : pl.lightest, fg = dark ? pl.lightest : pl.darkest;
        return radio('data-val="' + k + '" aria-label="' + esc(m.name) + ' style"', a.style === k, (idx === 0 ? '<span class="opt__tag">Recommended for you</span>' : '') +
          '<span class="scard__pv" style="background:' + bg + ';color:' + fg + '"><span class="scard__aa" style="font-family:\'' + p.heading.font + '\';font-weight:' + p.heading.weight + '">Find your next home.</span><span class="scard__line" style="font-family:\'' + p.label.font + '\'">' + esc(m.name) + ' homes</span>' +
          '<span class="scard__btn" style="font-family:\'' + p.label.font + '\';border-radius:' + p.button.radius + 'px;' + (p.button.fill === 'outline' ? 'border:1px solid ' + pl.accent + ';color:' + pl.accent : 'background:' + pl.accent + ';color:' + pl.lightest) + '">Contact</span></span>' +
          '<span class="scard__photo"><img alt="" src="' + NS.samplePhoto(0) + '"></span>' + '<span class="scard__sw" aria-hidden="true">' + ['darkest', 'dark', 'accent', 'light', 'lightest'].map(function (c) { return '<i style="background:' + pl[c] + '"></i>'; }).join('') + '</span>' +
          '<span class="scard__meta"><strong>' + esc(m.name) + '</strong><span>' + ({bahia:'Refined &amp; welcoming',nocturno:'Distinctive &amp; exclusive',palma:'Natural &amp; sophisticated',skyline:'Modern &amp; confident'})[k] + '</span></span>', 'scard');
      }).join('') + '</div><p class="brand-context brand-context--foot">Your website can evolve with you. Change its look anytime with Ask AI.</p>';
    }
    var box = $('#q'); box.innerHTML = html;
    box.classList.remove('is-entering'); void box.offsetWidth; box.classList.add('is-entering');
    var group = box.querySelector('[role=radiogroup]');
    if (group) { var r = group.querySelector('[aria-checked=true]') || group.querySelector('[role=radio]'); r.tabIndex = 0; }
    $('#pzProg').textContent = 'Question ' + (i + 1) + ' of ' + QS.length;
    $('#pzBack').textContent = i === 0 ? 'Back to start' : 'Back';
    if (!first || !mobile()) $('#qTitle').focus({ preventScroll: true });
  }
  function onQKey(e) {
    var r = e.target.closest('[role=radio]');
    if (r && ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(e.key) >= 0) {
      e.preventDefault();
      var all = [].slice.call(r.parentNode.querySelectorAll('[role=radio]')), i = all.indexOf(r);
      var n = all[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length];
      all.forEach(function (x) { x.tabIndex = x === n ? 0 : -1; }); n.focus();
    }
    if (e.target.id === 'otherInput' && e.key === 'Enter') { e.preventDefault(); useOther(); }
  }
  function useOther() {
    var v = $('#otherInput').value.trim();
    if (v.length < 2) { $('#otherInput').focus(); announce('Type a city or area.'); return; }
    commit(QS[S.q], v.replace(/\b\w/g, function (c) { return c.toUpperCase(); }).slice(0, 60));
  }
  function onQClick(e) {
    var q = QS[S.q], t;
    if (e.target.closest('[data-other]')) {
      $('#otherBox').hidden = false;
      $('#q').querySelectorAll('[role=radio]').forEach(function (b) { b.setAttribute('aria-checked', String(b.hasAttribute('data-other'))); });
      $('#otherInput').focus(); return;
    }
    if (e.target.closest('[data-other-ok]')) return useOther();
    if ((t = e.target.closest('[data-pick]'))) { var k = t.getAttribute('data-pick'); S.pick[q.id] = k; return commit(q, q.opts.filter(function (o) { return o.k === k; })[0].v); }
    if ((t = e.target.closest('[data-val]'))) return commit(q, t.getAttribute('data-val'));
  }
  var KEY = { market: 'mainMarket', focus: 'focus', clients: 'clients', goal: 'goal', tone: 'tone', style: 'style' };
  function commit(q, val) {
    S.answers[KEY[q.id]] = Array.isArray(val) ? val.slice() : val;
    S.answered[q.id] = true;
    if (q.id === 'style') { S.answers.why = ''; go('preparing'); return; }
    renderChips(q.id);
    var next = -1;
    for (var i = 0; i < QS.length; i++) if (!S.answered[QS[i].id]) { next = i; break; }
    if (next < 0) next = QS.length - 1;
    showQ(next);
    announce(QS[next].title());
  }

  /* ── Preparing (pantalla independiente) ───────────────────────────── */
  var PHASES = [
    ['Building your pages', 'Home, About and Contact \u00b7 header and footer', 1300],
    ['Filling your details from cPanel', 'Name, contact, office and social links', 1000],
    ['Writing your texts', '', 1700],
    ['Adding system pages', 'Search, Exclusive Listings and Sold Properties', 900],
    ['Connecting your IDX search', 'Main filter from cPanel', 900]
  ];
  function ck() { return '<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><circle class="ring" cx="12" cy="12" r="10.5"/><circle class="arc" cx="12" cy="12" r="10.5"/><circle class="fill" cx="12" cy="12" r="12"/><path d="M7.5 12.3l3 3 6-6.3"/></svg>'; }
  function renderPreparing() {
    var site = NS.compose(S.answers);
    store.load(site);
    S.rv = { page: 'home', device: 'desktop', selected: null, pop: null, collapsed: false, chatOpen: false, refining: null, prop: 0 };
    var pagesTxt = 'Home, About and Contact \u00b7 header and footer';
    app.innerHTML = '<main class="screen prep"><div class="prep__in" role="status" aria-live="polite">' +
      '<h1 id="prepTitle">Bringing your real estate business online</h1><p class="muted" style="margin:0">' + esc(NS.AGENT.firstName) + ', we’re preparing your first version. ' + esc(labelOf(NS.GOALS, S.answers.goal)) + ' \u00b7 ' + esc(NS.PRESET_META[S.answers.style].name) + ' style.</p>' +
      '<ol class="phases">' + PHASES.map(function (p, i) { return '<li class="phase" id="ph' + i + '">' + ck() + '<div><strong>' + p[0] + '</strong>' + (i === 0 ? '<small>' + pagesTxt + '</small>' : p[1] ? '<small>' + p[1] + '</small>' : '') + '</div></li>'; }).join('') + '</ol>' +
      '<span class="simtag">Simulated timing \u00b7 phases mirror the generation pipeline (composing \u2192 writing \u2192 done)</span></div></main>';
    var total = PHASES.reduce(function (s, p) { return s + p[2]; }, 0), acc = 0, i = 0;
    var writing = '';
    function stepPhase() {
      if (S.screen !== 'preparing') return;
      if (i > 0) $('#ph' + (i - 1)).className = 'phase is-done';
      if (i === PHASES.length) {
        $('#prepTitle').textContent = 'Your website is ready to make your own'; announce('Your website is ready to make your own');
        setTimeout(function () { if (S.screen === 'preparing') { seedChat(); go('review'); } }, 900);
        return;
      }
      var el = $('#ph' + i); el.className = 'phase is-active';
      if (i === 2) { writing = 'Home, About, Contact'; el.querySelector('div').insertAdjacentHTML('beforeend', '<small>' + writing + '</small>'); }
      acc += PHASES[i][2];
      setTimeout(stepPhase, PHASES[i][2]); i++;
    }
    setTimeout(stepPhase, 300);
  }

  /* ── Review ───────────────────────────────────────────────────────── */
  function seedChat() {
    var site = store.site, om = site.meta.omitted.filter(function (v, k, a) { return a.indexOf(v) === k; });
    S.msgs = [{ r: 'a', t: 'Here\u2019s your first version: Home, About and Contact, plus your Search, Exclusive Listings and Sold Properties pages, with the \u201c' + labelOf(NS.GOALS, site.meta.recipe) + '\u201d layout and the ' + NS.PRESET_META[site.meta.stylePreset].name + ' style.' }];
    if (om.length) S.msgs.push({ r: 'a', t: 'I left out ' + om.join(' and ') + ' because there is nothing to show yet.' });
    S.msgs.push({ r: 'a', t: 'What would you like to build next? Showcase your listings, add a mortgage calculator or refine your introduction.' });
  }
  function MI(k) { return window.CMSIcons[k] || ""; }
  function pageList() {
    return store.site.pages.map(function (p) { return [p.kind, p.title, p.system]; }).concat(S.rv.page === 'property' ? [['property', 'Property detail', true]] : []);
  }
  function renderReview() {
    app.innerHTML = '<main class="screen rv' + (S.rv.collapsed ? ' is-collapsed' : '') + '" id="rv">' +
      '<aside class="as" id="aiPanel" aria-label="Ask AI"><div class="as__head"><span class="idx-ai-mark" id="aiDot" aria-hidden="true">' + I('idxai') + '</span><h2>Ask AI</h2><button type="button" class="btn btn--ghost btn--icon" id="asToggle" aria-controls="msgs ctx rvComposer" aria-expanded="true" aria-label="Collapse Ask AI">' + I('panel') + '</button></div>' +
      '<div class="as__msgs" id="msgs" role="log" aria-live="polite" tabindex="0" aria-label="Conversation"></div><div class="as__ctx" id="ctx"></div>' +
      '<div class="as__composer"><div class="composer" id="rvComposer"><label class="sr-only" for="rvInput">Tell the assistant what to change</label><textarea id="rvInput" rows="1" maxlength="500" placeholder="Tell me what to change"></textarea><button type="button" class="btn btn--primary btn--icon" id="rvSend" aria-label="Send" data-ai-control>' + I('send') + '</button></div></div></aside>' +
      '<section class="pv" aria-label="Site preview"><div class="pv__bar"><div class="page-nav"><button type="button" id="pageToggle" class="page-toggle" aria-expanded="false" aria-controls="pagePicker"><span class="page-toggle__icon" aria-hidden="true">' + MI("layers") + '</span><strong id="pageCurrent"></strong><span aria-hidden="true">' + MI("expand_more") + '</span></button><div id="pagePicker" class="page-picker" role="dialog" aria-label="Your website pages" hidden></div></div>' +
      '<div class="seg dev-seg" role="group" aria-label="Preview device">' + ['desktop', 'tablet', 'mobile'].map(function (d) { return '<button type="button" data-dev="' + d + '" aria-pressed="' + (S.rv.device === d) + '" aria-label="' + d + ' preview">' + I(d) + '</button>'; }).join('') + '</div></div>' +
      '<div class="pv__scroll" id="pvScroll"><div class="frame" id="frame" data-device="' + S.rv.device + '"><div id="siteHost"></div><div id="ov"></div></div></div></section></main>';
    var inp = $('#rvInput');
    inp.addEventListener('input', function () { autoGrow(inp); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(inp.value); } });
    $('#rvSend').addEventListener('click', function () { sendChat(inp.value); });
    if (mobile() && !S.rv.collapsed) { S.rv.chatOpen = true; $('#rv').classList.add('is-chat-open'); }
    $('#asToggle').addEventListener('click', function () { if (S.rv.collapsed) focusAI(); else { S.rv.collapsed=true; S.rv.chatOpen=false; $('#rv').classList.add('is-collapsed'); $('#rv').classList.remove('is-chat-open'); syncAIButton(); placeOverlay(); } });
    syncAIButton();
    $('#pageToggle').addEventListener('click', function () { togglePicker($('#pagePicker').hidden); });
    $('#pagePicker').addEventListener('click', function (e) {
      var t = e.target.closest('[data-page]'), section = e.target.closest('[data-nav-section]');
      var action=e.target.closest('[data-nav-action]');
      if(action){ var id=action.dataset.navId, a=action.dataset.navAction; if(a==='hide'){ if(!window.confirm('Hide this section? You can undo this change.'))return; if(S.rv.selected===id)select(null); apply({type:'setHidden',section:id,hidden:true},'Hide section'); } else apply({type:'moveSection',section:id,delta:a==='up'?-1:1},'Move section'); renderPicker(); return; }
      if (t) { setPage(t.dataset.page); pickerLevel = 'sections'; renderPicker(); }
      else if (e.target.closest('[data-picker-back]')) { pickerLevel = 'pages'; renderPicker(); }
      else if (section) {
        var sid = section.dataset.navSection, edit = section.dataset.navEdit;
        togglePicker(false); select(sid, null, true);
        if (edit === 'ai') focusAI();
        else if (edit) { var tool = $('#ov [data-tool="'+edit+'"]'); if (tool) tool.click(); }
        else $('#pageToggle').focus({preventScroll:true});
      } else if (e.target.closest('[data-picker-close]')) togglePicker(false, true);
    });
    $('#pagePicker').addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); togglePicker(false, true); } });
    document.querySelector('.dev-seg').addEventListener('click', function (e) {
      var b = e.target.closest('[data-dev]'); if (!b) return;
      S.rv.device = b.getAttribute('data-dev');
      this.querySelectorAll('[data-dev]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('#frame').setAttribute('data-device', S.rv.device);
      setTimeout(placeOverlay, 380);
    });
    $('#siteHost').addEventListener('click', onSiteClick);
    $('#ov').addEventListener('click', onOverlayClick);
    $('#ov').addEventListener('change', onOverlayChange);
    $('#ov').addEventListener('keydown', function (e) { if (e.key === 'Escape') { closePop(true); } });
    renderMsgs(); renderTabs(); renderPreview(); renderCtx();
  }
  function setPage(p) {
    if (S.rv.page === p) return;
    S.rv.page = p; S.rv.selected = null; S.rv.pop = null;
    renderTabs(); renderPreview(); renderCtx();
    $('#siteHost').classList.remove('page-arrival'); void $('#siteHost').offsetWidth; $('#siteHost').classList.add('page-arrival');
    $('#pvScroll').scrollTop = 0; if (mobile()) window.scrollTo(0, 0);
  }
  var pickerLevel = 'sections';
  function renderPicker() {
    var picker = $('#pagePicker'), page = store.site.pages.find(function(p){return p.kind===S.rv.page;});
    var title = page ? page.title : 'Property detail';
    var close = '<button type="button" class="nav-close" data-picker-close aria-label="Close navigator">'+MI('close')+'</button>';
    var html = '<div class="customize-header native-nav-head">'+(pickerLevel==='sections'?'<button type="button" data-picker-back class="button-outline nav-back">'+MI('arrow_back')+'<span>Back to all pages</span></button>':'<strong>All Pages</strong>')+close+'</div>';
    if (pickerLevel==='pages') {
      html += '<div class="native-nav-list native-pages">'+pageList().map(function(p){return '<div class="native-page-tile"><div class="native-page-preview" aria-hidden="true" inert><div class="native-page-canvas">'+NS.renderSite(store.site,p[0],{})+'</div></div><button type="button" class="native-page" data-page="'+esc(p[0])+'" aria-current="'+(p[0]===S.rv.page?'page':'false')+'"><span>'+esc(p[1])+'</span>'+MI(p[0]===S.rv.page?'check':'chevron_right')+'</button></div>';}).join('')+'</div>';
    } else {
      html += '<div class="customize-info native-nav-title"><span class="customize-info-title"><small>Page Name</small><div class="customize-info-header"><strong>'+esc(title)+'</strong></div></span></div><div class="native-nav-list">';
      var sections = [{id:'__header',role:'navigation'}].concat(page?page.sections.filter(function(s){return !s.hidden;}):[]);
      html += sections.map(function(sec,i){
        var label=sec.id==='__header'?'Header':NS.roleLabel(sec.role), selected=sec.id===S.rv.selected;
        var node=$('#siteHost [data-sid="'+sec.id+'"]'), bg=node?node.querySelector('img'):null;
        var tools=NS.toolbarFor(sec), match=tools.match(/data-tool="([^"]+)"/), edit=match?match[1]:'';
        var visual=bg&&bg.getAttribute('src')&&!selected, movable=i>1&&page&&!page.system, hideable=movable&&['page-header','contact-form'].indexOf(sec.role)<0;
        var id=esc(sec.id), pos=page?page.sections.indexOf(sec):-1, canUp=pos>0&&!(page.kind==='home'&&(pos===1||/^(hero|hero-agent)$/.test(page.sections[pos-1].role))), canDown=pos>=0&&pos<page.sections.length-1;
        return '<div class="native-section'+(selected?' selected':'')+(visual?' visual':'')+'" data-card-id="'+id+'">'+(visual?'<div class="ln-sec-background"><img alt="" src="'+esc(bg.getAttribute('src'))+'"><div class="ln-sec-background-overlay"></div></div>':'')+'<div class="imgContainer"><div class="actions">'+'<button type="button" class="native-section-main label" data-nav-section="'+id+'" aria-pressed="'+selected+'">'+esc(label)+'</button><div class="buttons">'+(edit?'<button type="button" class="native-section-edit" data-nav-section="'+id+'" data-nav-edit="'+edit+'" aria-label="Edit '+esc(label)+'">'+MI('edit')+'</button>':'')+(sec.id!=='__prop'?'<button type="button" class="native-section-ai" data-nav-section="'+id+'" data-nav-edit="ai" aria-label="Ask AI about '+esc(label)+'" title="Ask AI">'+I('idxai')+'</button>':'')+'<button type="button" data-nav-action="hide" data-nav-id="'+id+'" aria-label="Hide '+esc(label)+'" '+(hideable?'':'disabled')+'>'+MI('delete')+'</button></div></div></div>'+(movable?'<div class="moveSection"><button type="button" data-nav-action="up" data-nav-id="'+id+'" aria-label="Move up" '+(!canUp?'disabled':'')+'>'+MI('expand_less')+'</button><button type="button" data-nav-action="down" data-nav-id="'+id+'" aria-label="Move down" '+(!canDown?'disabled':'')+'>'+MI('expand_more')+'</button></div>':'')+'</div>';
      }).join('')+'</div>';
    }
    picker.innerHTML=html;
    picker.querySelectorAll('.native-page-preview').forEach(function(preview){
      preview.querySelectorAll('[id],[data-sid]').forEach(function(n){n.removeAttribute('id');n.removeAttribute('data-sid');});
      preview.firstElementChild.style.transform='scale('+(preview.clientWidth/1100)+')';
    });
    (picker.querySelector('[aria-current="page"], [aria-pressed="true"]')||picker.querySelector('button')).focus({preventScroll:true});
  }
  function togglePicker(open, focus) {
    var picker=$('#pagePicker'), trigger=$('#pageToggle'); if(!picker)return;
    picker.hidden=!open; trigger.setAttribute('aria-expanded',String(open));
    if(open){pickerLevel='sections';renderPicker();}else{picker.innerHTML='';if(focus)trigger.focus({preventScroll:true});}
  }
  function renderTabs() {
    var p = pageList().find(function(p){return p[0]===S.rv.page;});
    $('#pageCurrent').textContent = p ? p[1] : 'Home';
  }
  document.addEventListener('pointerdown',function(e){var p=$('#pagePicker');if(p&&!p.hidden&&!e.target.closest('.page-nav'))togglePicker(false);});
  function curSection() {
    if (!S.rv.selected) return null;
    if (S.rv.selected === '__header') return { id: '__header', role: 'navigation', content: {}, styles: {} };
    var f = NS.findSection(store.site, S.rv.selected); if (!f) return null;
    var s = f.section; s.system = f.page.system; return s;
  }
  function renderPreview() {
    var host = $('#siteHost'); if (!host) return;
    host.innerHTML = NS.renderSite(store.site, S.rv.page, { selected: S.rv.selected, refining: S.rv.refining, prop: S.rv.prop });
    var hdr = host.querySelector('.s-hdr'); if (hdr && S.rv.selected === '__header') hdr.classList.add('is-selected');
    if (S.changed) {
      var sec = host.querySelector('[data-sid="' + S.changed.sid + '"]');
      if (sec) { sec.classList.add('is-updated'); (S.changed.fields || []).forEach(function (f) { sec.querySelectorAll('[data-field="' + f + '"]').forEach(function (n) { n.classList.add('chg'); }); }); }
      S.changed = null;
    }
    placeOverlay();
  }
  function placeOverlay() {
    var ov = $('#ov'); if (!ov) return;
    var sec = curSection();
    if (!sec) { ov.innerHTML = ''; return; }
    var el = $('#siteHost [data-sid="' + sec.id + '"]');
    if (!el) { ov.innerHTML = ''; return; }
    var keepPop = ov.querySelector('.pop'), focusSel = null;
    if (keepPop && keepPop.contains(document.activeElement)) focusSel = selectorOf(document.activeElement);
    var top = el.offsetTop, fw = $('#frame').clientWidth;
    ov.innerHTML = '<span class="seclabel" style="top:' + top + 'px;left:0">' + esc(NS.roleLabel(sec.role)) + '</span>' +
      '<div class="tbar" role="toolbar" aria-label="' + esc(NS.roleLabel(sec.role)) + ' tools" style="top:' + (top + 10) + 'px">' + NS.toolbarFor(sec) + '</div>' +
      (S.rv.pop ? '<div class="pop" role="dialog" aria-label="' + esc(S.rv.pop) + ' panel">' + NS.popoverFor(S.rv.pop, sec, store.site) + '</div>' : '');
    var tb = ov.querySelector('.tbar');
    var left = Math.max(8, fw - tb.offsetWidth - 10);
    tb.style.left = left + 'px';
    if (S.rv.pop) {
      var pb = tb.querySelector('[data-tool="' + S.rv.pop + '"]'); if (pb) pb.setAttribute('aria-expanded', 'true');
      var pop = ov.querySelector('.pop');
      pop.style.top = (top + 54) + 'px';
      pop.style.left = Math.max(8, fw - pop.offsetWidth - 10) + 'px';
      if (focusSel) { var f = pop.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
    }
  }
  function selectorOf(el) {
    var attrs = ['data-f', 'data-seg', 'data-num', 'data-chk', 'data-img', 'data-scheme', 'data-refine', 'data-ins', 'data-nlabel', 'data-nvis'];
    for (var i = 0; i < attrs.length; i++) if (el.hasAttribute(attrs[i])) {
      var v = el.getAttribute(attrs[i]), extra = el.hasAttribute('data-v') ? '[data-v="' + el.getAttribute('data-v') + '"]' : '';
      var row = el.closest('.navrow'); var pre = row ? '.navrow[data-i="' + row.getAttribute('data-i') + '"] ' : '';
      return pre + '[' + attrs[i] + (v ? '="' + v + '"' : '') + ']' + extra;
    }
    return null;
  }
  function select(sid, pop, scroll) {
    S.rv.selected = sid; S.rv.pop = pop || null;
    var host = $('#siteHost');
    host.querySelectorAll('.is-selected').forEach(function (n) { n.classList.remove('is-selected'); });
    var el = host.querySelector('[data-sid="' + sid + '"]'); if (el) el.classList.add('is-selected');
    placeOverlay(); renderCtx();
    if (el && !pop) { var r = el.getBoundingClientRect(), sc = $('#pvScroll').getBoundingClientRect(); if (scroll || r.top < sc.top || r.top > sc.bottom - 80) el.scrollIntoView({ block: 'start', behavior: NS.reducedMotion ? 'auto' : 'smooth' }); }
  }
  function onSiteClick(e) {
    var card = e.target.closest('[data-prop]'), sec = e.target.closest('[data-sid]');
    if (card && sec && sec.getAttribute('data-sid') === S.rv.selected) { S.rv.prop = +card.getAttribute('data-prop'); setPage('property'); return; }
    if (!sec) return;
    var sid = sec.getAttribute('data-sid');
    if (sid === '__prop') return;
    if (sid === S.rv.selected && !S.rv.pop) return;
    select(sid);
    announce(NS.roleLabel(sec.getAttribute('data-role')) + ' selected. Tools are above the section.');
    var first = $('#ov .tbar button'); if (first && e.detail === 0) first.focus();
  }
  function closePop(refocus) {
    var k = S.rv.pop; S.rv.pop = null; placeOverlay();
    if (refocus && k) { var b = $('#ov [data-tool="' + k + '"]'); if (b) b.focus(); }
  }
  function apply(ops, label, opts) {
    try { store.apply(ops, label); return true; } catch (err) { toast(err.message); announce(err.message); return false; }
  }
  function syncAIButton() { var b = $('#asToggle'); if (!b) return; b.setAttribute('aria-expanded', String(!S.rv.collapsed)); b.setAttribute('aria-label', S.rv.collapsed ? 'Expand Ask AI' : 'Collapse Ask AI'); b.title = S.rv.collapsed ? 'Expand Ask AI' : 'Collapse Ask AI'; }
  function focusAI() { S.rv.pop = null; S.rv.collapsed = false; S.rv.chatOpen = true; $('#rv').classList.remove('is-collapsed'); $('#rv').classList.add('is-chat-open'); syncAIButton(); placeOverlay(); renderCtx(); $('#rvInput').focus({preventScroll:true}); }
  function onOverlayClick(e) {
    var sec = curSection(); if (!sec) return; var t;
    if ((t = e.target.closest('[data-chat-focus]'))) { focusAI(); return; }
    if ((t = e.target.closest('[data-close]'))) return closePop(true);
    if ((t = e.target.closest('[data-tool]'))) {
      var k = t.getAttribute('data-tool'); S.rv.pop = S.rv.pop === k ? null : k; placeOverlay();
      var p = $('#ov .pop'); if (p) { var f = p.querySelector('input,textarea,button:not([data-close])'); if (f) f.focus({ preventScroll: true }); p.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    if ((t = e.target.closest('[data-act]'))) {
      var a = t.getAttribute('data-act');
      if (a === 'up' || a === 'down') { if (apply({ type: 'moveSection', section: sec.id, delta: a === 'up' ? -1 : 1 }, 'Move ' + NS.roleLabel(sec.role))) { var nb = $('#ov [data-act="' + a + '"]'); if (nb) nb.focus(); } }
      else if (a === 'hide') { var lbl = NS.roleLabel(sec.role); S.rv.selected = null; S.rv.pop = null; if (apply({ type: 'setHidden', section: sec.id, hidden: true }, 'Hide ' + lbl)) addMsg({ r: 'a', t: 'I hid the ' + lbl + ' section.', undo: true }); }
      return;
    }
    if ((t = e.target.closest('[data-seg]'))) {
      var name = t.getAttribute('data-seg'), v = t.getAttribute('data-v');
      if (name === 'source' || name === 'layout') apply({ type: 'setListings', section: sec.id, values: (function () { var o = {}; o[name] = v; return o; })() }, 'Listings ' + name);
      else if (name === 'columns') apply({ type: 'setListings', section: sec.id, values: { columns: +v } }, 'Listings columns');
      else if (name === 'align') apply({ type: 'setStyle', section: sec.id, values: { align: v } }, 'Alignment');
      else if (name === 'termYears') apply({ type: 'setContent', section: sec.id, values: { termYears: +v } }, 'Mortgage term');
      return;
    }
    if ((t = e.target.closest('[data-scheme]'))) { apply({ type: 'setStyle', section: sec.id, values: { scheme: t.getAttribute('data-scheme') } }, 'Color scheme'); return; }
    if ((t = e.target.closest('[data-img]'))) {
      var parts = t.getAttribute('data-img').split(':');
      S.changed = { sid: sec.id, fields: [] };
      apply({ type: 'setContent', section: sec.id, values: { image: { kind: parts[0], index: +parts[1] } } }, 'Change image'); return;
    }
    if ((t = e.target.closest('[data-gen]'))) { return simulateImages(sec, t); }
    if ((t = e.target.closest('[data-refine]'))) { var r = t.getAttribute('data-refine'); S.rv.pop = null; placeOverlay(); runRefine(sec.id, r === 'shorter' ? { instruction: 'shorter' } : { tone: r, instruction: r }, refineLabel(r, sec)); return; }
    if ((t = e.target.closest('[data-refine-go]'))) { var ins = $('#ov [data-ins]').value.trim(); if (!ins) { $('#ov [data-ins]').focus(); return; } S.rv.pop = null; sendChat(ins); return; }
    var row = e.target.closest('.navrow');
    if (row && (e.target.closest('[data-nup]') || e.target.closest('[data-ndown]'))) {
      var i = +row.getAttribute('data-i'), d = e.target.closest('[data-nup]') ? -1 : 1, items = JSON.parse(JSON.stringify(store.site.navigation));
      var it = items.splice(i, 1)[0]; items.splice(i + d, 0, it);
      apply({ type: 'setNavigation', items: items }, 'Reorder navigation');
      var nb2 = $('#ov .navrow[data-i="' + (i + d) + '"] ' + (d < 0 ? '[data-nup]' : '[data-ndown]')); if (nb2 && !nb2.disabled) nb2.focus();
    }
  }
  function refineLabel(r, sec) {
    var l = NS.roleLabel(sec.role).toLowerCase();
    return ({ shorter: 'Make the ' + l + ' shorter', luxury: 'Make the ' + l + ' more luxurious', warm: 'Make the ' + l + ' warmer', bold: 'Make the ' + l + ' bolder', professional: 'Make the ' + l + ' more professional' })[r];
  }
  function onOverlayChange(e) {
    var sec = curSection(); if (!sec) return; var t = e.target, o = {};
    if (t.hasAttribute('data-f')) {
      var f = t.getAttribute('data-f');
      if (f.charAt(0) === 'p' && sec.role !== 'property-search' && ['pname', 'pphone', 'pemail', 'poffice'].indexOf(f) >= 0) {
        var key = { pname: 'name', pphone: 'phone', pemail: 'email', poffice: 'office' }[f]; o[key] = t.value.trim();
        if (key === 'name') { var nm = o.name.split(/\s+/); o.firstName = nm[0] || ''; o.lastName = nm.slice(1).join(' ') || nm[0] || ''; }
        if (!o[key]) { toast('This field can\u2019t be empty.'); return; }
        apply({ type: 'setProfile', values: o }, 'Edit agent profile'); return;
      }
      o[f] = t.value; S.changed = { sid: sec.id, fields: [f] };
      apply({ type: 'setContent', section: sec.id, values: o }, 'Edit ' + NS.roleLabel(sec.role).toLowerCase()); return;
    }
    if (t.hasAttribute('data-num')) {
      var n = t.getAttribute('data-num'), v = +t.value;
      if (n === 'pageSize') { if (!apply({ type: 'setListings', section: sec.id, values: { pageSize: v } }, 'Listings count')) t.value = sec.content.pageSize; }
      else { o[n] = v; apply({ type: 'setContent', section: sec.id, values: o }, 'Edit calculator'); }
      return;
    }
    if (t.hasAttribute('data-chk')) { apply({ type: 'setListings', section: sec.id, values: { showCount: t.checked } }, 'Listings count label'); return; }
    var row = t.closest('.navrow');
    if (row) {
      var items = JSON.parse(JSON.stringify(store.site.navigation)), i = +row.getAttribute('data-i');
      if (t.hasAttribute('data-nvis')) { items[i].visible = t.checked; if (!items.some(function (x) { return x.visible; })) { t.checked = true; toast('Keep at least one link visible.'); return; } }
      if (t.hasAttribute('data-nlabel')) { items[i].label = t.value.trim(); if (!items[i].label) { t.value = store.site.navigation[i].label; toast('Labels need at least one character.'); return; } }
      apply({ type: 'setNavigation', items: items }, 'Edit navigation');
    }
  }
  function simulateImages(sec, btn) {
    btn.disabled = true; S.rv.refining = sec.id; renderPreview(); $('#aiDot').classList.add('is-busy');
    setTimeout(function () {
      S.rv.refining = null; $('#aiDot').classList.remove('is-busy'); renderPreview();
      var out = $('#ov [data-genout]'); if (!out) return;
      out.innerHTML = [0, 2, 4, 6].map(function (i) { return '<button type="button" data-img="simulated:' + i + '" aria-label="Generated variation ' + (i / 2 + 1) + ' (simulated)"><img alt="" src="' + NS.simulatedPhoto(i) + '"></button>'; }).join('');
      var g = $('#ov [data-gen]'); if (g) { g.disabled = false; g.lastChild.textContent = 'Generate again'; }
      announce('Four simulated variations ready.');
    }, NS.reducedMotion ? 200 : 1200);
  }

  /* ── Chat del Review ──────────────────────────────────────────────── */
  function renderMsgs() {
    var box = $('#msgs'); if (!box) return;
    var existing = box.querySelectorAll('.msg');
    if (existing.length > S.msgs.length) { box.replaceChildren(); existing = []; }
    var oldUndo = box.querySelector('[data-undo]'); if (oldUndo && existing.length < S.msgs.length) oldUndo.parentNode.remove();
    S.msgs.slice(existing.length).forEach(function(m,i){
      var node = document.createElement('div'); node.className = 'msg msg--'+m.r+(m.fresh?' is-new':''); node.textContent=m.t;
      if(m.undo && existing.length+i===S.msgs.length-1){var acts=document.createElement('div');acts.className='msg__acts';acts.innerHTML='<button type="button" class="linkbtn" data-undo>Undo</button>';acts.firstChild.addEventListener('click',doUndo);node.appendChild(acts);}
      box.appendChild(node); m.fresh=false;
    });
    box.scrollTop = box.scrollHeight;
  }
  function addMsg(m) { m.fresh = true; S.msgs.push(m); renderMsgs(); }
  function suggestions(sec) {
    var r = sec && sec.role, site = store.site;
    if (!sec) {
      var home = site.pages[0].sections.filter(function (x) { return !x.hidden; }).map(function (x) { return x.role === 'listings' ? 'listings:' + x.content.source : x.role; });
      var out = ['Rewrite my bio'];
      if (home.indexOf('property-search') > 0 && home.indexOf('about-teaser') > 0 && home.indexOf('property-search') > home.indexOf('about-teaser')) out.push('Move the property search above the agent introduction');
      else if (home.indexOf('property-search') > 1) out.push('Move the property search above the listings');
      if (home.indexOf('listings:exclusive') < 0) out.push('Add my exclusive listings to the homepage');
      if (home.indexOf('mortgage') < 0) out.push('Add a mortgage calculator');
      out.push('Make the hero more elegant');
      return out.slice(0, 4);
    }
    if (r === 'hero' || r === 'hero-agent') return ['Make it shorter', 'Make it warmer', 'Change the image', 'Center the text'];
    if (r === 'listings') return ['Show as a carousel', 'Show 12 properties', '3 columns', 'Use a grid'];
    if (r === 'navigation') return ['Rename About to Meet ' + site.profile.firstName];
    if (NS.TEXT_FIELDS[r]) return ['Make it shorter', 'More professional', 'Make this section dark'];
    return ['Make this section dark'];
  }
  function renderCtx() {
    var c = $('#ctx'); if (!c) return;
    var sec = curSection();
    c.innerHTML = (sec ? '<div class="ctxsel">Editing <b>' + esc(pageName(S.rv.page) + ' · ' + NS.roleLabel(sec.role)) + '</b><button type="button" class="linkbtn" data-desel>Clear</button></div>' : '') +
      '<div class="sugs" aria-label="Suggestions">' + (S.busy || (!sec && S.msgs.some(function(m){return m.r === 'u';})) ? [] : suggestions(sec).slice(0,3)).map(function (s) { var labels = {'Rewrite my bio':'Improve my professional profile','Add my exclusive listings to the homepage':'Showcase my exclusive properties','Add a mortgage calculator':'Help buyers estimate payments','Make the hero more elegant':'Elevate my website design'}; return '<button type="button" class="sug ai-lightning" data-prompt="' + esc(s) + '">' + esc(labels[s] || s) + '</button>'; }).join('') + '</div>';
    c.onclick = function (e) {
      if (e.target.closest('[data-desel]')) { S.rv.selected = null; S.rv.pop = null; renderPreview(); renderCtx(); return; }
      var b = e.target.closest('.sug'); if (b) sendChat(b.dataset.prompt || b.textContent);
    };
    $('#rvInput').placeholder = sec ? 'Tell me what to change in ' + NS.roleLabel(sec.role) : 'What would you like to build or change?';
  }
  function thinking(on) {
    var c = $('#rvComposer'); if (c) c.classList.toggle('is-thinking', on);
    var d = $('#aiDot'); if (d) d.classList.toggle('is-busy', on);
    S.busy = on; renderCtx();
    var box = $('#msgs'), status = $('#aiThinking');
    if (on && box && !status) { status = document.createElement('div'); status.id='aiThinking'; status.className='ai-thinking'; status.setAttribute('role','status'); status.innerHTML='<span aria-hidden="true" class="ai-thinking__mark">' + I('idxai') + '</span><span>Thinking…</span>'; box.appendChild(status); box.scrollTop=box.scrollHeight; }
    if (!on && status) status.remove();
    var send=$('#rvSend'); if(send) send.disabled=on;

  }
  function pageName(k) { return k === 'home' ? 'your home page' : 'the ' + k.charAt(0).toUpperCase() + k.slice(1) + ' page'; }
  function matches(x, role) { return role === 'listings:sold' ? x.role === 'listings' && x.content.source === 'sold' : role === 'listings' ? x.role === 'listings' && x.content.source !== 'sold' : role === 'hero' ? (x.role === 'hero' || x.role === 'hero-agent') : x.role === role; }
  function locate(role, pageKind) {
    var p = store.site.pages.filter(function (x) { return x.kind === pageKind; })[0];
    var sec = p && p.sections.filter(function (x) { return matches(x, role) && !x.hidden; })[0];
    return sec ? { page: p, section: sec } : null;
  }
  function findHidden(role, pageKind) {
    var p = store.site.pages.filter(function (x) { return x.kind === pageKind; })[0];
    return p && p.sections.filter(function (x) { return matches(x, role) && x.hidden; })[0] || null;
  }
  function roleWords(role) { return ({ 'property-search': 'the property search', 'about-teaser': 'the agent introduction', 'listings:sold': 'recent sales', listings: 'your listings', hero: 'the hero' })[role] || 'the ' + NS.roleLabel(role).toLowerCase(); }
  function findRole(role, pageKind) {
    var p = store.site.pages.filter(function (x) { return x.kind === pageKind; })[0];
    var s = p && p.sections.filter(function (x) { return x.role === role && !x.hidden; })[0];
    return s || null;
  }
  function targetText() {
    var sec = curSection();
    if (sec && NS.TEXT_FIELDS[sec.role]) return sec;
    var pk = S.rv.page === 'property' || ['search', 'exclusive', 'sold'].indexOf(S.rv.page) >= 0 ? 'home' : S.rv.page;
    return findRole('hero', pk) || findRole('hero-agent', pk) || findRole('page-header', pk);
  }
  function targetListings() {
    var sec = curSection(); if (sec && sec.role === 'listings') return sec;
    return findRole('listings', S.rv.page) || findRole('listings', 'home');
  }
  function sendChat(text) {
    text = (text || '').trim(); if (!text || S.busy) return;
    $('#rv').classList.remove('workspace-welcome');
    if (mobile()) { S.rv.chatOpen=true; $('#rv').classList.add('is-chat-open'); $('#asToggle').setAttribute('aria-expanded','true'); }
    $('#rvInput').value = ''; autoGrow($('#rvInput'));
    addMsg({ r: 'u', t: text });
    var it = NS.parseIntent(text, { selected: S.rv.selected });
    thinking(true);
    setTimeout(function () { handleIntent(it, text); }, NS.reducedMotion ? 150 : 650);
  }
  function done(msg, undo) { thinking(false); addMsg({ r: 'a', t: msg, undo: !!undo }); renderBar(); }
  function handleIntent(it, text) {
    var sec, site = store.site;
    switch (it.kind) {
      case 'undo': thinking(false); doUndo(); return;
      case 'redo': thinking(false); doRedo(); return;
      case 'preset':
        if (site.meta.stylePreset === it.preset) return done('The site already uses ' + NS.PRESET_META[it.preset].name + '.');
        apply({ type: 'setPreset', preset: it.preset }, 'Style ' + NS.PRESET_META[it.preset].name);
        var p = NS.PRESET_DATA[it.preset];
        return done('Switched to ' + NS.PRESET_META[it.preset].name + ': ' + p.heading.font + ' headings, ' + p.paragraph.font + ' text and its palette. Your content stayed the same.', true);
      case 'listings':
        sec = targetListings();
        if (!sec && it.add) { var ops = [{ type: 'addSection', page: 'home', role: it.add }]; if (apply(ops, 'Add recent sales')) { setPage('home'); select(ops[0].created); return done('Added Recent Sales to your home page. It shows sample sold properties until IDX is connected.', true); } return thinking(false); }
        if (!sec) return done('This page has no listings. Open the Home page or Exclusive Listings and try again.');
        if (S.rv.page !== sec.page && !S.rv.selected) setPage(sec.page);
        S.changed = { sid: sec.id, fields: [] };
        if (apply({ type: 'setListings', section: sec.id, values: it.values }, 'Listings')) { select(sec.id); var c = NS.findSection(store.site, sec.id).section; return done('Listings now show ' + c.content.pageSize + ' ' + (c.content.source === 'sold' ? 'recent sales' : 'exclusive properties') + ' as a ' + c.content.layout + (c.content.layout !== 'list' ? ' with ' + c.styles.columns.desktop + ' columns' : '') + '.', true); }
        return thinking(false);
      case 'add':
        var pk = it.page || (['search', 'exclusive', 'sold', 'property'].indexOf(S.rv.page) >= 0 ? 'home' : S.rv.page);
        var srcRole = it.role === 'listings:sold' ? 'listings' : it.role, src = it.role === 'listings:sold' ? 'sold' : 'exclusive';
        var pg = site.pages.filter(function (x) { return x.kind === pk; })[0];
        var have = pg && pg.sections.filter(function (x) { return x.role === srcRole && (srcRole !== 'listings' || x.content.source === src); })[0];
        var nice = it.role === 'listings:sold' ? 'Recent Sales' : it.role === 'listings' ? 'Exclusive Listings' : NS.roleLabel(it.role);
        if (have && !have.hidden) { setPage(pk); select(have.id); return done(pageName(pk) + ' already has ' + nice + '. I selected it so you can adjust it.'); }
        if (have) { S.changed = { sid: have.id, fields: [] }; apply({ type: 'setHidden', section: have.id, hidden: false }, 'Show ' + nice); setPage(pk); select(have.id); return done('Brought back ' + nice + ' on ' + pageName(pk) + '.', true); }
        var op = { type: 'addSection', page: pk, role: it.role };
        if (apply(op, 'Add ' + nice)) {
          S.changed = { sid: op.created, fields: [] }; setPage(pk); select(op.created);
          var extra = it.role === 'mortgage' ? ' Visitors start from $500,000, 20% down, 7% and 30 years; change the defaults with \u201cCalculator\u201d.' : srcRole === 'listings' ? ' It shows sample properties here; your IDX listings replace them once the site is connected.' : '';
          return done('Added ' + nice + ' to ' + pageName(pk) + ', before the last section. Move it with \u201cMove ' + nice.toLowerCase() + ' above \u2026\u201d or the arrows.' + extra, true);
        }
        return thinking(false);
      case 'show':
        var hid = findHidden(it.role, S.rv.page) || findHidden(it.role, 'home');
        if (hid) { S.changed = { sid: hid.id, fields: [] }; apply({ type: 'setHidden', section: hid.id, hidden: false }, 'Show ' + NS.roleLabel(hid.role)); setPage(hid.page); select(hid.id); return done('The ' + NS.roleLabel(hid.role) + ' section is visible again.', true); }
        return handleIntent({ kind: 'add', role: it.role, page: null }, text);
      case 'move':
        var mp = ['search', 'exclusive', 'sold', 'property'].indexOf(S.rv.page) >= 0 ? 'home' : S.rv.page;
        var mv = locate(it.role, mp) || locate(it.role, 'home');
        if (!mv) return done('I can\u2019t find ' + roleWords(it.role) + ' on this page.');
        var arr = mv.page.sections, from = arr.indexOf(mv.section), to;
        if (it.ref) {
          var refS = arr.filter(function (x) { return matches(x, it.ref) && !x.hidden; })[0];
          if (!refS) return done('There is no ' + roleWords(it.ref) + ' on ' + pageName(mv.page.kind) + ' to move it next to.');
          var ri = arr.indexOf(refS);
          to = it.where === 'above' ? (from < ri ? ri - 1 : ri) : (from < ri ? ri : ri + 1);
        } else to = it.where === 'top' ? 1 : it.where === 'bottom' ? arr.length - 1 : from + (it.where === 'up' ? -1 : 1);
        if (to === from) return done('It\u2019s already there.');
        S.changed = { sid: mv.section.id, fields: [] };
        if (apply({ type: 'moveSection', section: mv.section.id, delta: to - from }, 'Move ' + NS.roleLabel(mv.section.role))) {
          setPage(mv.page.kind); select(mv.section.id);
          return done('Moved ' + roleWords(it.role) + (it.ref ? (it.where === 'above' ? ' above ' : ' below ') + roleWords(it.ref) : ' ' + it.where) + '.', true);
        }
        return thinking(false);
      case 'bio':
        var clean = NS.redactContact(it.text || '').slice(0, 600);
        if (!clean) return done('Tell me about yourself in a few lines: where you grew up or work, how long you\u2019ve been in real estate, what you\u2019re known for. For example: \u201cRewrite my bio: born in Miami, 12 years helping families buy waterfront homes.\u201d Phone, email and links stay out of the text.');
        var tea = findRole('about-teaser', 'home'), abt = findRole('about', 'about');
        var ops = [], first = clean.split(/(?<=[.!?])\s/).slice(0, 2).join(' ').slice(0, 220);
        if (tea) ops.push({ type: 'setContent', section: tea.id, values: { body: first } });
        if (abt) ops.push({ type: 'setContent', section: abt.id, values: { body: clean + '\n\nBased in ' + site.answers.mainMarket + '. Contact details come from my profile.' } });
        if (!ops.length) return done('Your site has no introduction or About section visible. Ask me to show the agent introduction first.');
        var target = (S.rv.page === 'about' && abt) || tea || abt;
        S.rv.refining = target.id; if (S.rv.page !== target.page) setPage(target.page); S.rv.selected = target.id; renderPreview();
        var removed = clean.length < (it.text || '').trim().length;
        return setTimeout(function () {
          S.rv.refining = null; S.changed = { sid: target.id, fields: ['body'] };
          apply(ops, 'Rewrite bio');
          done('Updated your bio on ' + (tea && abt ? 'the home introduction and the About page' : pageName(target.page)) + '.' + (removed ? ' I left out contact details and links; those come from your profile.' : ''), true);
        }, NS.reducedMotion ? 100 : 700);
      case 'page':
        return done('Creating new pages isn\u2019t available in this version yet. On your current pages I can add Recent Sales, a Mortgage Calculator, Neighborhoods or a Quick Search, and reorder sections. A dedicated page for a community or audience is the next capability planned.');
      case 'hide':
        var hl = locate(it.role, S.rv.page) || locate(it.role, 'home'); sec = hl && hl.section;
        if (!sec) return done('I can\u2019t find a visible ' + it.role.replace('-', ' ') + ' section on this page.');
        if (S.rv.selected === sec.id) { S.rv.selected = null; S.rv.pop = null; }
        apply({ type: 'setHidden', section: sec.id, hidden: true }, 'Hide ' + NS.roleLabel(sec.role));
        return done('I hid the ' + NS.roleLabel(sec.role) + ' section.', true);
      case 'content':
        sec = targetText(); if (!sec || !('headline' in sec.content || 'title' in sec.content)) return done('Select the section whose headline you want to change.');
        var fld = 'headline' in sec.content ? 'headline' : 'title', vals = {}; vals[fld] = it.value;
        return refineWith(sec, vals, 'Headline updated.');
      case 'nav-rename':
        var items = JSON.parse(JSON.stringify(site.navigation)), hit = items.filter(function (n) { return n.label.toLowerCase() === it.from.toLowerCase(); })[0];
        if (!hit) return done('I can\u2019t find a menu link called \u201c' + it.from + '\u201d. Links: ' + items.map(function (n) { return n.label; }).join(', ') + '.');
        hit.label = it.to; S.rv.selected = '__header';
        apply({ type: 'setNavigation', items: items }, 'Rename link');
        return done('Renamed \u201c' + it.from + '\u201d to \u201c' + it.to + '\u201d in the menu.', true);
      case 'rewrite':
        sec = targetText(); if (!sec) return done('Select a section with text first.');
        return runRefine(sec.id, { tone: it.tone, instruction: it.instruction }, null, true);
      case 'style':
        sec = curSection();
        if (!sec || sec.role === 'navigation') { sec = targetText(); }
        if (!sec) return done('Select a section first.');
        S.changed = { sid: sec.id, fields: [] };
        apply({ type: 'setStyle', section: sec.id, values: it.values }, 'Section design');
        select(sec.id);
        return done(it.values.scheme ? 'The ' + NS.roleLabel(sec.role) + ' now uses the ' + it.values.scheme + ' color scheme.' : 'Text is now centered.', true);
      case 'image':
        thinking(false);
        sec = curSection();
        if (sec && ['hero','hero-agent'].indexOf(sec.role) < 0) return done('Image editing is available for hero sections. Select a hero to change its image.');
        if (!sec) { sec = findRole('hero', S.rv.page) || findRole('hero-agent', S.rv.page); }
        if (!sec) return done('Select a hero section to change its image.');
        select(sec.id, 'image');
        return done('Pick another sample photo or generate variations. Your own photos can be uploaded once the site is created.');
      default:
        return done('I can change the style, rewrite a section, adjust listings, add a mortgage calculator, hide sections or rename menu links. Try one of the suggestions below.');
    }
  }
  function runRefine(sid, input, label, fromChat) {
    var f = NS.findSection(store.site, sid); if (!f) return;
    var sec = f.section, names = (NS.TEXT_FIELDS[sec.role] || []).map(function (x) { return x[0]; }).filter(function (k) { return typeof sec.content[k] === 'string'; });
    if (!fromChat) { if (S.busy) return; $('#rv').classList.remove('workspace-welcome'); S.rv.collapsed = false; S.rv.chatOpen = true; $('#rv').classList.remove('is-collapsed'); $('#rv').classList.add('is-chat-open'); syncAIButton(); addMsg({ r: 'u', t: label }); thinking(true); }
    if (S.rv.page !== sec.page) setPage(sec.page);
    S.rv.selected = sid; S.rv.refining = sid; S.rv.pop = null; renderPreview(); renderCtx();
    var el = $('#siteHost [data-sid="' + sid + '"]'); if (el) el.scrollIntoView({ block: 'nearest' });
    var fields = {}; names.forEach(function (k) { fields[k] = sec.content[k]; });
    provider.generate({ schemaName: 'section_rewrite', latency: NS.reducedMotion ? 100 : 900, input: { role: sec.role, answers: store.site.answers, tone: input.tone, instruction: input.instruction, fields: fields } }).then(function (res) {
      var changed = {}; Object.keys(res.data).forEach(function (k) { if (res.data[k] !== sec.content[k]) changed[k] = res.data[k]; });
      S.rv.refining = null;
      if (!Object.keys(changed).length) { renderPreview(); return done('That text already reads that way. Try another instruction, like \u201cshorter\u201d.'); }
      S.changed = { sid: sid, fields: Object.keys(changed) };
      apply({ type: 'setContent', section: sid, values: changed }, label || 'Refine ' + NS.roleLabel(sec.role));
      done('Updated the ' + NS.roleLabel(sec.role).toLowerCase() + (input.tone ? ' with a ' + input.tone + ' tone' : '') + ': ' + Object.keys(changed).map(function (k) { return (NS.TEXT_FIELDS[sec.role].filter(function (x) { return x[0] === k; })[0] || [0, k])[1].toLowerCase(); }).join(', ') + '.', true);
    }, function (err) { S.rv.refining = null; renderPreview(); done('I couldn\u2019t rewrite that: ' + err.message); });
  }
  function refineWith(sec, vals, msg) {
    S.rv.refining = sec.id; S.rv.selected = sec.id; renderPreview();
    setTimeout(function () {
      S.rv.refining = null; S.changed = { sid: sec.id, fields: Object.keys(vals) };
      apply({ type: 'setContent', section: sec.id, values: vals }, 'Edit headline');
      done(msg, true);
    }, NS.reducedMotion ? 100 : 700);
  }

  function doUndo() { var l = store.undo(); if (l) { toast('Undid: ' + l); announce('Undid ' + l); } }
  function doRedo() { var l = store.redo(); if (l) { toast('Redid: ' + l); announce('Redid ' + l); } }
  store.on(function (site, info) {
    if (S.screen === 'review') {
      if (S.rv.selected && S.rv.selected !== '__header' && !NS.findSection(site, S.rv.selected)) { S.rv.selected = null; S.rv.pop = null; }
      var exists = site.pages.some(function (p) { return p.kind === S.rv.page; }) || S.rv.page === 'property';
      if (!exists) S.rv.page = 'home';
      renderPreview(); renderCtx(); renderBar();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (S.screen !== 'review') return;
    var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); }
    else if (e.key === 'Escape' && !$('.scrim')) { if ($('#pagePicker') && !$('#pagePicker').hidden) togglePicker(false,true); else if (S.rv.pop) closePop(true); else if (S.rv.selected) { S.rv.selected = null; renderPreview(); renderCtx(); } }
  });
  window.addEventListener('resize', function () { if (S.screen === 'review') placeOverlay(); });

  /* ── Website setup (vista independiente) ──────────────────────────── */
  function renderSetup() {
    var st = store.site.settings, p = store.site.profile;
    app.innerHTML = '<main class="screen setup"><nav class="setup__nav" aria-label="Setup sections"><button type="button" aria-current="true" data-go="g">General</button><button type="button" data-go="a">Agent info</button><button type="button" data-go="s">SEO</button><button type="button" data-go="i">Integrations</button></nav>' +
      '<div class="setup__main" id="setupMain"><h1 style="font-size:22px;margin-bottom:18px">Website setup</h1>' +
      '<section id="sg"><h2>General</h2><label class="fld"><span>Site name</span><input type="text" data-set="siteName" maxlength="60" value="' + esc(st.siteName) + '"></label>' +
      '<label class="fld"><span>Site address</span><input type="text" data-set="subdomain" maxlength="40" value="' + esc(st.subdomain) + '"><small>The final domain is assigned when you publish. You can connect your own domain later.</small></label></section>' +
      '<section id="sa"><h2>Agent info</h2><dl class="ro"><dt>Name</dt><dd>' + esc(p.name) + '</dd><dt>Phone</dt><dd>' + esc(p.phone) + '</dd><dt>Email</dt><dd>' + esc(p.email) + '</dd><dt>Office</dt><dd>' + esc(p.office) + '</dd></dl><div class="note">From your cPanel profile (sample profile in this prototype). Edit it in cPanel or per site from the Agent profile section.</div></section>' +
      '<section id="ss"><h2>SEO</h2><label class="fld"><span>Home page title</span><input type="text" data-set="seoTitle" maxlength="60" value="' + esc(st.seoTitle) + '"><small>Up to 60 characters.</small></label><label class="fld"><span>Description</span><textarea data-set="seoDescription" maxlength="160">' + esc(st.seoDescription) + '</textarea><small>Up to 160 characters.</small></label></section>' +
      '<section id="si"><h2>Integrations</h2><dl class="ro"><dt>Google Maps</dt><dd>Not configured in cPanel</dd><dt>reCAPTCHA</dt><dd>Not configured in cPanel</dd><dt>IDX search</dt><dd>Main filter from cPanel</dd></dl><label class="fld"><span>Google Tag Manager ID</span><input type="text" data-set="gtmId" maxlength="20" placeholder="GTM-XXXXXXX" value="' + esc(st.gtmId) + '"></label></section></div></main>';
    var main = $('#setupMain');
    main.addEventListener('change', function (e) { var k = e.target.getAttribute('data-set'); if (!k) return; var o = {}; o[k] = e.target.value; apply({ type: 'setSettings', values: o }, 'Setup: ' + k); });
    document.querySelector('.setup__nav').addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]'); if (!b) return;
      this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-current', String(x === b)); });
      $('#s' + b.getAttribute('data-go')).scrollIntoView({ block: 'start', behavior: NS.reducedMotion ? 'auto' : 'smooth' });
    });
    $('#setupMain h1').setAttribute('tabindex', '-1'); $('#setupMain h1').focus();
  }

  /* ── Confirmación final (parte de Review) ─────────────────────────── */
  // Extension controls use the existing store and renderer, never a second document model.
  function extensionDialog(title, content, extraClass) {
    var opener = document.activeElement, wrap = document.createElement('div');
    wrap.className = 'scrim cms-dialog ' + (extraClass || '');
    wrap.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="cms-dialog-head"><h2>'+esc(title)+'</h2><button type="button" class="btn btn--ghost btn--icon" data-ext-close aria-label="Close">'+I('x')+'</button></div>'+content+'</div>';
    document.body.appendChild(wrap);
    var inertNodes = [app, bar]; inertNodes.forEach(function(n){n.inert=true;});
    function close(){wrap.remove();inertNodes.forEach(function(n){n.inert=false;});if(opener&&opener.isConnected)opener.focus();else if($('#bar [data-bar=theme]'))$('#bar [data-bar=theme]').focus();}
    wrap.addEventListener('click',function(e){if(e.target===wrap||e.target.closest('[data-ext-close]'))close();});
    wrap.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){var a=Array.from(wrap.querySelectorAll('button:not([disabled]),a[href],input,select,textarea,[tabindex="0"]'));if(!a.length)return; if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a[a.length-1].focus();}else if(!e.shiftKey&&document.activeElement===a[a.length-1]){e.preventDefault();a[0].focus();}}});
    wrap.querySelector('button').focus();return {node:wrap,close:close};
  }
  function openTheme(){
    var d=extensionDialog('Change Theme','<p class="muted">Choose a visual style. Your content stays the same.</p><div class="cms-themes">'+Object.keys(NS.PRESET_META).map(function(k){return '<button class="cms-theme" type="button" data-ext-preset="'+k+'" aria-pressed="'+(store.site.meta.stylePreset===k)+'"><strong>'+esc(NS.PRESET_META[k].name)+'</strong><span class="cms-swatches">'+Object.values(NS.PRESET_DATA[k].palette).map(function(c){return '<i style="background:'+c+'"></i>';}).join('')+'</span></button>';}).join('')+'</div>');
    d.node.addEventListener('click',function(e){var b=e.target.closest('[data-ext-preset]');if(!b)return;var k=b.dataset.extPreset;if(k===store.site.meta.stylePreset||apply({type:'setPreset',preset:k},'Style '+NS.PRESET_META[k].name))d.close();});
  }
  function openPreview(){
    var d=extensionDialog('Preview','<div class="cms-preview-site" inert>'+NS.renderSite(store.site,S.rv.page,{prop:S.rv.prop})+'</div>','cms-preview-dialog');
  }

  function openConfirm() {
    var site = store.site, opener = document.activeElement;
    var wrap = document.createElement('div'); wrap.className = 'scrim';
    wrap.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgT"><h2 id="dlgT">Create your site as a draft?</h2>' +
      '<dl><dt>Pages</dt><dd>Home, About, Contact + Search, Exclusive Listings, Sold Properties</dd><dt>Layout</dt><dd>' + esc(labelOf(NS.GOALS, site.meta.recipe)) + '</dd><dt>Style</dt><dd>' + esc(NS.PRESET_META[site.meta.stylePreset].name) + '</dd><dt>Address</dt><dd>' + esc(site.settings.subdomain) + '</dd></dl>' +
      '<p class="muted" style="margin:0">Nothing is published. Your site stays a draft until you publish it. Sample properties are replaced by your IDX listings.</p>' +
      '<div class="dlg__acts"><button type="button" class="btn" data-dlg="cancel">Keep editing</button><button type="button" class="btn btn--primary" data-dlg="ok">Create draft site</button></div></div>';
    document.body.appendChild(wrap);
    var dlg = wrap.querySelector('.dlg');
    function close() { wrap.remove(); if (opener) opener.focus(); }
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { var f = dlg.querySelectorAll('button'); if (!f.length) return; var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) return close();
      var b = e.target.closest('[data-dlg]'); if (!b) return;
      if (b.getAttribute('data-dlg') === 'cancel') return close();
      if (b.getAttribute('data-dlg') === 'ok') {
        b.disabled = true; b.textContent = 'Creating\u2026';
        setTimeout(function () {
          try { store.apply({ type: 'setMeta', values: { status: 'draft-created' } }, 'Create draft'); } catch (err) { /* nada */ }
          dlg.innerHTML = '<div class="done"><svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><circle class="fill" cx="12" cy="12" r="12"/><path d="M7.5 12.3l3 3 6-6.3"/></svg><h2 id="dlgT" tabindex="-1">Draft site created</h2><p class="muted" style="margin:0">Simulated in this prototype: no site was created or published. In the product this opens the editor with your pages.</p><div class="dlg__acts"><button type="button" class="btn btn--primary" data-dlg="cancel">Back to review</button></div></div>';
          dlg.querySelector('h2').focus(); announce('Draft site created (simulated).');
        }, NS.reducedMotion ? 100 : 900);
      }
    });
    wrap.querySelector('[data-dlg="ok"]').focus();
  }

  var toastT;
  function toast(t) {
    var el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; clearTimeout(toastT); toastT = setTimeout(function () { el.remove(); }, 2600);
  }

  /* API de prueba (Playwright): estado legible sin tocar la UI. */
  window.__idx = { S: S, store: store, go: go, QS: QS };
  go('start');
})(window.IDXAI = window.IDXAI || {});
