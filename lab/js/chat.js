(function (NS) {
  var L = NS.LAB, A = L.APP, I = NS.icon, esc = L.esc, $ = function (s, r) { return (r || document).querySelector(s); };
  var MODEL = A.model, store = A.store, st = A.st(), G = A.G, ui = A.ui;
  var ORDER = ['business', 'goal', 'template', 'brand', 'pages', 'details', 'content', 'setup'];
  var WIZ = { business: 'business', goal: 'business', template: 'template', brand: 'brand', pages: 'pages', details: 'details', content: 'content', setup: 'setup' };
  var NAME = { business: 'Your business', goal: 'Goal', template: 'Template', brand: 'Brand', pages: 'Pages', details: 'Your details', content: 'Content', setup: 'Set up & publish' };
  var drawerOpen = false, busy = false, lastNext = null;
  if (!st.chatDone) st.chatDone = {};

  function set(fn, o) { A.set(fn, o); }
  function push(m) { st.chat.push(m); if (st.chat.length > 80) st.chat.splice(0, st.chat.length - 80); store.save(); }
  function bizOk() { var b = st.business; return !!(b.type && (b.market || '').trim().length >= 2 && b.audiences.length); }
  function done(k) {
    if (k === 'business') return bizOk();
    if (k === 'goal') return !!st.goal;
    if (k === 'template') return !!st.template;
    if (k === 'details') return !Object.keys(A.profileErrors()).length;
    if (k === 'setup') return st.publish.status === 'published';
    return !!st.chatDone[k];
  }
  function firstOpen() { for (var i = 0; i < ORDER.length; i++) if (!st.chatDone[ORDER[i]]) return ORDER[i]; return 'setup'; }

  function summary(k) {
    var b = st.business;
    if (k === 'business') return L.label(L.BUSINESS_TYPES, b.type) + ' in ' + b.market + (b.specialties.length ? ' · ' + b.specialties.map(function (s) { return L.label(L.SPECIALTIES, s); }).join(', ') : '') + ' · ' + b.audiences.map(function (s) { return L.label(L.AUDIENCES, s); }).join(', ');
    if (k === 'goal') return L.label(L.GOALS, st.goal);
    if (k === 'template') return L.byKey(L.TEMPLATES, st.template).name;
    if (k === 'brand') return (st.personality ? L.label(L.PERSONALITIES, st.personality) + ' · ' : '') + L.effectiveStyle(st).name + ' style';
    if (k === 'pages') return L.PAGES.filter(function (p) { return st.pages[p.key]; }).map(function (p) { return p.name; }).join(', ');
    if (k === 'details') return 'Details confirmed';
    if (k === 'content') return 'Texts look good';
    return 'Done';
  }
  function ask(k) {
    var c = L.context(st);
    if (k === 'business') return MODEL === 'conversational' && !st.chat.length ? 'Hi ' + st.profile.firstName + '. I already have your name, phone, office and IDX filters from cPanel, so I only need a few things. Tell me about your business in a sentence, or pick below.' : 'Tell me about your business. How do you work, where, and with which clients?';
    if (k === 'goal') return 'What should your site do first? This decides what leads your home page.';
    if (k === 'template') { var r = A.recTemplate(); return 'I\u2019d start with ' + L.byKey(L.TEMPLATES, r[0]).name + '. ' + r[1] + ' Open any template to see its pages before choosing.'; }
    if (k === 'brand') { var p = A.recPersonality(); return 'How should your brand feel? It sets the voice of your texts, the fonts and the photo direction. I suggest ' + L.label(L.PERSONALITIES, p[0]) + ': ' + p[1].charAt(0).toLowerCase() + p[1].slice(1); }
    if (k === 'pages') { var rp = A.recPages(); return 'These pages will be created and added to your menu. I selected ' + L.PAGES.filter(function (p) { return rp[p.key]; }).map(function (p) { return p.name; }).join(', ') + (rp.sold ? ', since you work with sellers.' : '.') + ' Neighborhoods, Blog and Home Valuation pages aren\u2019t available yet.'; }
    if (k === 'details') return 'Quick check of your details from cPanel. They appear in your header, footer and contact sections. Add a photo if you have one.';
    if (k === 'content') return 'I wrote your texts in a ' + L.label(L.PERSONALITIES, st.personality || 'classic').toLowerCase() + ' voice for ' + c.market + ', using only what you told me: no reviews, awards or numbers. These are the main ones.';
    if (k === 'setup') { var n = L.nextTask(st); return n ? 'Let\u2019s get it online. ' + taskIntro(n) : 'Everything required is ready. Publish when you\u2019re happy with it.'; }
    return '';
  }
  function taskIntro(n) {
    return ({ business: 'Your contact details need a fix first.', domain: 'First, your web address: connect a domain you own, look for a new one, or start on the free address.', ssl: 'Next, the security certificate so your site loads with HTTPS.', idx: 'Next, a quick check of your IDX connection for the Search and listing pages.', seo: 'Last required step: a title and description for Google. I can suggest one.' })[n];
  }

  function widget(k) {
    var h = '';
    if (k === 'business') h = G.business(true) + '<div><button type="button" class="btn btn--primary btn--sm" data-act="chat-ok"' + (bizOk() ? '' : ' disabled') + '>Continue</button></div>';
    else if (k === 'goal') h = G.goal();
    else if (k === 'template') h = G.templates(2);
    else if (k === 'brand') h = G.personality() + '<details class="mix"><summary>All styles and your logo or brand color</summary>' + G.styles() + G.identity() + '</details><div><button type="button" class="btn btn--primary btn--sm" data-act="chat-ok">Use ' + esc(L.effectiveStyle(st).name) + ' style</button></div>';
    else if (k === 'pages') h = G.pages() + '<div><button type="button" class="btn btn--primary btn--sm" data-act="chat-ok">Create these pages</button></div>';
    else if (k === 'details') h = G.details() + '<div><button type="button" class="btn btn--primary btn--sm" data-act="chat-ok">Details are correct</button></div>';
    else if (k === 'content') {
      var site = L.buildSite(st), home = site.pages[0], hero = home.sections.filter(function (s) { return /hero/.test(s.role); })[0], ab = site.pages.filter(function (p) { return p.kind === 'about'; })[0];
      var abs = ab && ab.sections.filter(function (s) { return s.role === 'about'; })[0];
      h = '<ul class="checks" style="gap:10px">' + (hero ? '<li style="align-items:flex-start"><span class="opt">' + I('dot') + '</span><span><small class="hint">Home headline</small><br><b>' + esc(hero.content.headline) + '</b><br>' + esc(hero.content.subheadline) + '</span></li>' : '') +
        (abs ? '<li style="align-items:flex-start"><span class="opt">' + I('dot') + '</span><span><small class="hint">About</small><br>' + esc(abs.content.body) + '</span></li>' : '') + '</ul>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn--primary btn--sm" data-act="chat-ok">Looks good</button><button type="button" class="btn btn--sm" data-act="open-editor">' + I('pencil') + 'Edit texts and photos</button><button type="button" class="btn btn--sm btn--ai" data-act="chat-redraft">' + I('refresh') + 'Try other texts</button></div>';
    } else if (k === 'setup') {
      var n = L.nextTask(st);
      h = n ? G.task(n) : G.publish();
      if (n) h += '<div class="hint">' + L.SETUP_ORDER.filter(function (x) { return x !== 'analytics'; }).map(function (x) { var s = L.setupStatus(st, x); return (s === 'done' ? '\u2713 ' : s === 'skipped' ? '\u2013 ' : '\u25cb ') + L.SETUP_LABEL[x]; }).join(' · ') + '</div>';
      if (!n) h += '<button type="button" class="link" data-act="open-editor" style="align-self:flex-start">Review texts before publishing</button>';
    }
    return '<div class="m__w">' + h + '</div>';
  }

  function msgsHtml() {
    var lastW = -1; st.chat.forEach(function (m, i) { if (m.w) lastW = i; });
    return st.chat.map(function (m, i) {
      if (m.r === 'u') return '<div class="m m--u">' + (m.step && m.step !== 'setup' ? '<button type="button" data-act="chat-edit-step" data-v="' + m.step + '" title="Change this answer" aria-label="Change answer: ' + esc(m.t) + '">' + esc(m.t) + '</button>' : esc(m.t)) + '</div>';
      return '<div class="m m--a"><p>' + esc(m.t) + '</p>' + (i === lastW && !busy ? widget(m.w) : '') + '</div>';
    }).join('') + (busy ? '<div class="m m--a"><p class="thinking" role="status">' + esc(busy) + '</p></div>' : '');
  }
  function chatHtml(head) {
    var q = quick();
    return '<section class="chat" aria-label="Setup conversation">' + (head || '') + '<div class="chat__log" id="chatLog" role="log" aria-live="polite">' + msgsHtml() + '</div><div class="chat__comp">' +
      (q.length ? '<div class="quick">' + q.map(function (x) { return '<button type="button" data-act="chat-say" data-v="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="composer" id="chatComp"><label class="sr" for="chatIn">Message</label><textarea id="chatIn" rows="1" maxlength="400" placeholder="' + esc(placeholder()) + '"></textarea><button type="button" class="send" id="chatSend" aria-label="Send" disabled>' + I('send') + '</button></div></div></section>';
  }
  function placeholder() {
    return ({ business: 'e.g. I sell luxury condos in Miami Beach to international buyers', goal: 'Or type: get buyer leads', template: 'Or type a template name', brand: 'e.g. friendly, or a style name', pages: 'e.g. add Sold Properties', details: 'e.g. my email is…', content: 'e.g. make it shorter', setup: 'e.g. janeriverahomes.com, or “free address”' })[st.chatStep] || 'Type a message';
  }
  function quick() {
    var k = st.chatStep;
    if (busy) return [];
    if (k === 'template') return ['Use your suggestion'];
    if (k === 'brand') return ['Looks good'];
    if (k === 'setup' && L.nextTask(st) === 'domain') return ['Use the free address for now'];
    return [];
  }

  function advance(from, userText) {
    st.chatDone[from] = true;
    push({ r: 'u', t: userText || summary(from), step: from });
    var n = firstOpen();
    if (n === 'content' && !st.aiDrafted) {
      busy = 'Writing your texts'; set(function (s) { s.chatStep = 'content'; s.step = WIZ.content; }, { quiet: true }); paint();
      setTimeout(function () { A.draftContent(); busy = false; push({ r: 'a', t: ask('content'), w: 'content' }); paint(); }, 1200);
      return;
    }
    set(function (s) { s.chatStep = n; s.step = WIZ[n]; s.visited[WIZ[n]] = true; }, { quiet: true });
    if (n === 'setup') lastNext = L.nextTask(st);
    push({ r: 'a', t: ask(n), w: n });
    paint();
  }
  function editStep(k) {
    delete st.chatDone[k];
    set(function (s) { s.chatStep = k; s.step = WIZ[k]; }, { quiet: true });
    push({ r: 'a', t: 'Sure, let\u2019s change ' + NAME[k].toLowerCase() + '. Everything else stays as it is.', w: k });
    paint();
  }
  A.chatEdit = editStep;

  /* Lectura de texto libre */
  var SPEC_RX = [['luxury', /luxury|high[- ]end/i], ['waterfront', /waterfront|on the water|beachfront/i], ['condos', /condo/i], ['pre-construction', /pre-?construction|new development|preconstruction/i]];
  var AUD_RX = [['buyers', /\bbuyers?\b|buying/i], ['sellers', /\bsellers?\b|selling their|listings?\b/i], ['international', /international|abroad|foreign|overseas|latin america/i], ['investors', /investors?|investment/i], ['first-time-buyers', /first[- ]time/i], ['families', /famil(y|ies)/i]];
  function parseBusiness(t) {
    var b = L.clone(st.business), hit = false;
    if (/\b(team|we|our)\b/i.test(t)) { b.type = 'team'; hit = true; } else if (/\b(I|I'm|I\u2019m|my|solo|individual)\b/.test(t)) { b.type = b.type || 'agent'; hit = true; }
    var m = t.match(/\b(?:in|at|around|across)\s+((?:[A-Z][\w'.-]*)(?:\s+[A-Z][\w'.-]*){0,3})/);
    if (m) { b.market = m[1].replace(/[.,]$/, ''); hit = true; }
    SPEC_RX.forEach(function (x) { if (x[1].test(t) && b.specialties.indexOf(x[0]) < 0) { b.specialties.push(x[0]); hit = true; } });
    AUD_RX.forEach(function (x) { if (x[1].test(t) && b.audiences.indexOf(x[0]) < 0) { b.audiences.push(x[0]); hit = true; } });
    if (hit) set(function (s) { s.business = b; });
    return hit;
  }
  function interpret(t) {
    var k = st.chatStep, low = t.toLowerCase(), yes = /^(ok|okay|yes|yep|sure|looks good|good|great|next|continue|perfect|use (it|this|your suggestion)|go)\b/i.test(t.trim());
    if (k === 'business') {
      var hit = parseBusiness(t);
      if (bizOk()) return advance('business', t);
      var miss = !st.business.type ? 'Do you work on your own or as a team?' : !st.business.audiences.length ? 'Who are your clients? Buyers, sellers, international buyers, investors…' : 'Which city or area do you mainly work in?';
      push({ r: 'u', t: t }); push({ r: 'a', t: (hit ? 'Got it. ' : '') + miss, w: 'business' }); return paint();
    }
    if (k === 'goal') {
      var g = /lead|buyer|search/.test(low) ? 'buyer-leads' : /listing|seller|sell|valuation/.test(low) ? 'win-listings' : /brand|story|about me|reputation/.test(low) ? 'build-brand' : (yes ? A.recGoal() : null);
      if (g) { set(function (s) { s.goal = g; }); return advance('goal', t); }
    }
    if (k === 'template') {
      var tk = /bah[ií]a/.test(low) ? 'bahia' : /nocturno/.test(low) ? 'nocturno' : /palma/.test(low) ? 'palma' : /skyline/.test(low) ? 'skyline' : (yes || /suggest|recommend|you choose|your pick/.test(low)) ? A.recTemplate()[0] : null;
      if (tk) { set(function (s) { s.template = tk; s.style = null; s.mix = null; }); return advance('template', t); }
    }
    if (k === 'brand') {
      var pk = L.PERSONALITIES.filter(function (p) { return low.indexOf(p.key) >= 0; })[0], sk = L.STYLES.filter(function (s) { return low.indexOf(s.name.toLowerCase()) >= 0 || low.indexOf(s.key) >= 0; })[0];
      if (pk || sk) { set(function (s) { if (pk) { s.personality = pk.key; s.style = A.recStyle(); } if (sk) { s.style = sk.key; s.mix = null; } }); push({ r: 'u', t: t }); push({ r: 'a', t: 'Done: ' + L.effectiveStyle(st).name + ' style' + (st.personality ? ', ' + st.personality + ' voice' : '') + '. Look at the preview; continue when it feels right.', w: 'brand' }); return paint(); }
      if (yes) { if (!st.personality) set(function (s) { s.personality = A.recPersonality()[0]; s.style = s.style || A.recStyle(); }); return advance('brand', t); }
    }
    if (k === 'pages') {
      var changed = false;
      L.PAGES.forEach(function (p) { if (p.required || p.soon) return; var n = p.name.toLowerCase().replace(' properties', '').replace(' listings', ''); if (low.indexOf(n) < 0) return; var on = !/without|remove|no |don.t|skip|drop/.test(low); set(function (s) { s.pages[p.key] = on; }); changed = true; });
      var soon = L.PAGES.filter(function (p) { return p.soon && low.indexOf(p.name.toLowerCase()) >= 0; })[0];
      if (soon) { push({ r: 'u', t: t }); push({ r: 'a', t: soon.name + ' pages aren\u2019t available yet, so I can\u2019t add one. Everything else is ready to create.', w: 'pages' }); return paint(); }
      if (changed) { push({ r: 'u', t: t }); push({ r: 'a', t: 'Updated. Your menu now has ' + L.buildSite(st).navigation.map(function (n) { return n.label; }).join(', ') + '.', w: 'pages' }); return paint(); }
      if (yes) return advance('pages', t);
    }
    if (k === 'details') {
      var em = t.match(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i), ph = t.match(/\+?\d[\d\s().-]{8,}\d/);
      if (em || ph) { set(function (s) { if (em) s.profile.email = em[0]; if (ph) s.profile.phone = ph[0]; }); push({ r: 'u', t: t }); push({ r: 'a', t: 'Updated your ' + [em && 'email', ph && 'phone'].filter(Boolean).join(' and ') + '.', w: 'details' }); return paint(); }
      if (yes) { if (Object.keys(A.profileErrors()).length) { push({ r: 'u', t: t }); push({ r: 'a', t: 'One thing to fix first: ' + Object.values(A.profileErrors())[0], w: 'details' }); return paint(); } return advance('details', t); }
    }
    if (k === 'content') {
      if (yes) return advance('content', t);
      if (/short|other|different|again|new/.test(low)) { redraft(t); return; }
    }
    if (k === 'setup') {
      var n = L.nextTask(st);
      if (n === 'domain') {
        var dm = t.match(/[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/i);
        if (/free|later|skip|not now|subdomain/.test(low)) { set(function (s) { s.setup.domain.mode = 'later'; s.setup.domain.status = 'skipped'; }); push({ r: 'u', t: t }); return afterSetupChange(); }
        if (dm) { set(function (s) { s.setup.domain.mode = 'existing'; s.setup.domain.name = dm[0].toLowerCase(); }, { quiet: true }); push({ r: 'u', t: t }); paint(); var b = $('#chatLog [data-act=dom-check]'); if (b) b.click(); return; }
      }
      if (/publish/.test(low)) { push({ r: 'u', t: t }); if (L.blockers(st).length) { push({ r: 'a', t: 'Almost: ' + L.blockers(st).map(function (x) { return L.SETUP_LABEL[x]; }).join(', ') + ' still need to be done.', w: 'setup' }); return paint(); } paint(); return A.publish(); }
    }
    push({ r: 'u', t: t });
    push({ r: 'a', t: 'I didn\u2019t catch that for this step. Use the options above, or try something like: \u201c' + placeholder().replace(/^e\.g\. |^Or type:? /i, '') + '\u201d.', w: k });
    paint();
  }
  function redraft(t) {
    push({ r: 'u', t: t || 'Try other texts' }); busy = 'Writing new options'; paint();
    setTimeout(function () {
      set(function (s) { Object.keys(s.aiDrafts).forEach(function (k) { var p = k.split(':'), o = L.suggest(s, p[1], p[2]); var cur = s.edits[k], i = o.indexOf(cur); s.edits[k] = o[(i + 1) % o.length] || cur; if (/short/.test((t || '').toLowerCase())) s.edits[k] = s.edits[k].split(/(?<=[.!?])\s/)[0]; }); });
      busy = false; push({ r: 'a', t: 'Here are new versions. Your own edits were kept.', w: 'content' }); paint();
    }, 900);
  }
  function afterSetupChange() {
    var n = L.nextTask(st);
    if (n !== lastNext) {
      var prev = lastNext; lastNext = n;
      var doneTxt = prev ? (L.setupStatus(st, prev) === 'skipped' ? 'Using the free address ' + L.siteUrl(st).replace('https://', '') + ' for now.' : L.SETUP_LABEL[prev] + ' is done.') : '';
      push({ r: 'a', t: (doneTxt ? doneTxt + ' ' : '') + (n ? taskIntro(n) : 'Everything required is ready. Review your texts if you like, then publish.'), w: 'setup' });
    }
    paint();
  }

  /* Pintado */
  function paintChat() {
    var log = $('#chatLog'); if (!log) return;
    var atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    var c = log.parentNode, holder = document.createElement('div');
    holder.innerHTML = chatHtml(c.querySelector('.chat__head') ? c.querySelector('.chat__head').outerHTML : '');
    var fresh = holder.firstChild, inVal = ($('#chatIn') || {}).value || '';
    c.replaceWith(fresh);
    var nl = $('#chatLog'); nl.scrollTop = atBottom || true ? nl.scrollHeight : nl.scrollTop;
    A.paintMinis(nl);
    var ta = $('#chatIn'); ta.value = inVal; syncSend();
  }
  function syncSend() { var ta = $('#chatIn'), b = $('#chatSend'), c = $('#chatComp'); if (!ta) return; var ok = !busy && ta.value.trim().length > 0; b.disabled = !ok; c.classList.toggle('has-text', ok); }
  function paint() {
    if (MODEL === 'conversational' && st.step !== 'dashboard') return renderConvo();
    if (drawerOpen) { paintChat(); A.paintPreview(); }
  }

  /* Conversacional: layout propio */
  function renderConvo() {
    if (st.step === 'dashboard' && st.publish.status === 'published') return false;
    var k = st.chatStep || 'business', i = ORDER.indexOf(k);
    document.getElementById('app').innerHTML = '<header class="top"><div class="top__brand"><img src="assets/logo.svg" alt="IDXBoost"><span class="top__title">Create your website</span></div>' +
      '<span class="hint" style="margin:0 auto">Step ' + (i + 1) + ' of ' + ORDER.length + ' · ' + NAME[k] + '</span><div class="top__right"><button type="button" class="btn btn--sm only-mobile" data-act="convo-preview">' + I('eye') + 'Preview</button>' + (st.publish.status === 'published' ? '<button type="button" class="btn btn--sm" data-act="goto" data-v="dashboard">Dashboard</button>' : '') + '<span class="saved">Saved</span></div></header>' +
      '<main class="convo' + (ui.preview ? ' show-preview' : '') + '" id="main">' + chatHtml() + stagePane() + '</main>';
    A.paintPreview(); A.paintMinis($('#chatLog'));
    var log = $('#chatLog'); log.scrollTop = log.scrollHeight;
    syncSend();
    return true;
  }
  function stagePane() {
    if (!st.template) return '<section class="stage" aria-label="Site preview"><div class="stage__bar"><span class="hint">Preview</span></div><div class="empty"><div><b>Your site will appear here</b><p style="margin:6px 0 0">as soon as you pick a template.</p></div></div></section>';
    var site = L.buildSite(st), pages = site.pages.map(function (p) { return [p.kind, p.title]; });
    if (!pages.some(function (p) { return p[0] === ui.page; })) ui.page = 'home';
    return '<section class="stage" aria-label="Site preview"><div class="stage__bar"><select class="in" id="pvPage" data-act="pv-page" style="width:auto;height:32px" aria-label="Page">' + pages.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === ui.page ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select><span class="grow"></span><div class="seg" role="group" aria-label="Preview device">' + ['desktop', 'tablet', 'mobile'].map(function (d) { return '<button type="button" data-act="device" data-v="' + d + '" aria-pressed="' + (ui.device === d) + '" aria-label="' + d + ' preview">' + I(d) + '</button>'; }).join('') + '</div><button type="button" class="btn btn--sm only-mobile" data-act="convo-preview">Back to chat</button></div><div class="stage__scroll" id="pvScroll"><div class="frame" id="frame" data-device="' + ui.device + '"></div></div></section>';
  }

  /* Asistido: panel de conversación sobre el wizard */
  function openDrawer() {
    if (drawerOpen) return;
    drawerOpen = true;
    var map = { business: st.business.type && bizOk() && !st.goal ? 'goal' : 'business', template: 'template', brand: 'brand', pages: 'pages', details: 'details', content: 'content', setup: 'setup' };
    var k = map[st.step] || 'business';
    ORDER.forEach(function (x) { if (ORDER.indexOf(x) < ORDER.indexOf(k) && done(x)) st.chatDone[x] = true; });
    if (k === 'brand' || k === 'pages' || k === 'content') delete st.chatDone[k];
    set(function (s) { s.chatStep = k; }, { quiet: true });
    if (k === 'setup') lastNext = L.nextTask(st);
    push({ r: 'a', t: (st.chat.length ? 'Picking up from ' + NAME[k].toLowerCase() + '. ' : 'I\u2019ll continue from ' + NAME[k].toLowerCase() + ' with everything you already chose. ') + ask(k), w: k });
    var d = document.createElement('aside'); d.className = 'drawer'; d.id = 'drawer'; d.setAttribute('aria-label', 'Continue in chat');
    d.innerHTML = chatHtml('<div class="assist__head chat__head"><span class="ai-mark">' + I('sparkles') + '</span><h2>Continue in chat</h2><button type="button" class="btn btn--sm" data-act="chat-close">Back to wizard</button></div>');
    document.body.appendChild(d);
    A.paintMinis(d);
    var log = $('#chatLog'); log.scrollTop = log.scrollHeight;
    $('#chatIn').focus();
  }
  function closeDrawer() {
    var d = $('#drawer'); if (d) d.remove(); drawerOpen = false;
    A.go(WIZ[st.chatStep] || st.step);
  }
  A.openChat = openDrawer;

  /* Editor de contenido como superposición (conversacional) */
  function openEditor() {
    var conv = $('#frame'); if (conv) conv.id = 'frame-hold';
    var o = document.createElement('div'); o.className = 'ovl'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Edit texts and photos');
    function paintO() {
      o.innerHTML = '<div class="ovl__box"><div class="ovl__head"><h2>Edit texts and photos</h2><span class="hint">Changes appear in the preview and in the conversation</span><span style="flex:1"></span><button type="button" class="btn btn--sm btn--primary" data-x>Back to the conversation</button></div><div class="ovl__body"><div class="step" style="height:100%"><div class="panel">' + G.content() + '</div>' + stageInner() + '</div></div></div>';
      A.paintPreview();
    }
    function stageInner() { var site = L.buildSite(st); return '<section class="stage"><div class="stage__bar"><select class="in" id="pvPage" data-act="pv-page" style="width:auto;height:32px" aria-label="Page">' + site.pages.map(function (p) { return '<option value="' + p.kind + '"' + (p.kind === ui.page ? ' selected' : '') + '>' + esc(p.title) + '</option>'; }).join('') + '</select></div><div class="stage__scroll" id="pvScroll"><div class="frame" id="frame" data-device="desktop"></div></div></section>'; }
    o.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]')) { o.remove(); var h = $('#frame-hold'); if (h) h.id = 'frame'; paint(); return; }
      var t = e.target.closest('[data-act=ce-page],[data-act=img],[data-act=img-tab]'); if (t) setTimeout(paintO, 0);
    });
    o.addEventListener('change', function (e) { if (e.target.matches('[data-act=pv-page],[data-act=img-up]')) setTimeout(paintO, 300); });
    paintO(); document.body.appendChild(o); var f = o.querySelector('input,textarea'); if (f) f.focus();
  }
  A.openEditor = openEditor;

  /* Eventos: el chat avanza cuando la acción completa su paso */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
    var a = t.getAttribute('data-act'), inChat = !!t.closest('#chatLog, .chat, .ovl');
    if (a === 'chat-close') return closeDrawer();
    if (a === 'convo-preview') { ui.preview = !ui.preview; return renderConvo(); }
    if (a === 'open-editor') return openEditor();
    if (!inChat) return;
    var k = st.chatStep;
    if (a === 'chat-say') { $('#chatIn').value = t.getAttribute('data-v'); return send(); }
    if (a === 'chat-edit-step') return editStep(t.getAttribute('data-v'));
    if (a === 'chat-redraft') return redraft();
    if (a === 'chat-ok') {
      if (k === 'business' && !bizOk()) return;
      if (k === 'details' && Object.keys(A.profileErrors()).length) { set(function (s) { s.visited.detailsTried = true; }, { quiet: true }); push({ r: 'a', t: 'One thing to fix first: ' + Object.values(A.profileErrors())[0], w: 'details' }); return paint(); }
      if (k === 'brand' && !st.personality) set(function (s) { s.personality = A.recPersonality()[0]; }, { quiet: true });
      return advance(k);
    }
    if (a === 'tpl-pick' && k === 'template') return setTimeout(function () { advance('template'); }, 0);
    if (/^(biz-|pers|style|logo|photo|accent|pages-rec)/.test(a) || a === 'img') return setTimeout(paint, 0);
    if (k === 'setup' && /^(ssl|idx|dom-|seo-|gtm-|task)/.test(a)) return setTimeout(function () { watchSetup(); }, 0);
  });
  document.addEventListener('change', function (e) {
    var t = e.target, a = t.getAttribute('data-act'); if (!a || !t.closest('#chatLog, .chat')) return;
    if (a === 'goal' && st.chatStep === 'goal') return setTimeout(function () { advance('goal'); }, 0);
    if (a === 'dmode') return setTimeout(function () { afterSetupChange(); }, 0);
    if (a === 'page' || a === 'mix' || /-up$/.test(a)) setTimeout(paint, 50);
  });
  function watchSetup() { var tries = 0; (function poll() { afterSetupChange(); tries++; var s = L.SETUP_ORDER.some(function (k) { return L.setupStatus(st, k) === 'progress'; }); if ((s || A.publishing()) && tries < 20) setTimeout(poll, 400); })(); }
  document.addEventListener('input', function (e) { if (e.target.id === 'chatIn') { syncSend(); var ta = e.target; ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; } });
  document.addEventListener('keydown', function (e) { if (e.target.id === 'chatIn' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  document.addEventListener('click', function (e) { if (e.target.closest('#chatSend')) send(); });
  function send() {
    var ta = $('#chatIn'); if (!ta) return; var v = ta.value.trim(); if (!v || busy) return;
    ta.value = ''; syncSend();
    if (st.chatStep === 'setup' && st.publish.status === 'published') { push({ r: 'u', t: v }); push({ r: 'a', t: 'Your site is published. Open the dashboard to manage content and publish changes.' }); return paint(); }
    interpret(v);
  }

  A.onPublished = function () {
    if (MODEL === 'conversational' || drawerOpen) { st.chatDone.setup = true; push({ r: 'a', t: 'Your site is published at ' + L.siteUrl(st) + ' (simulated). You can open it, keep editing in the dashboard and publish changes later.' }); store.save(); }
    if (drawerOpen) { var d = $('#drawer'); if (d) d.remove(); drawerOpen = false; }
  };

  if (MODEL === 'conversational') {
    A.customRender = function () { return renderConvo(); };
    if (!st.chat.length) { st.chatStep = 'business'; push({ r: 'a', t: ask('business'), w: 'business' }); }
    if (st.step !== 'dashboard') renderConvo(); else A.renderNow();
  } else {
    var origAfter = A.afterRender;
    A.afterRender = function () { if (origAfter) origAfter(); if (drawerOpen && !$('#drawer')) { drawerOpen = false; openDrawer(); } };
  }
})(window.IDXAI = window.IDXAI || {});
