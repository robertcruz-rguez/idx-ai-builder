(function (NS) {
  var L = NS.LAB, I = NS.icon, esc = L.esc, $ = function (s, r) { return (r || document).querySelector(s); };
  function MI(k){return (window.CMSIcons||{})[k]||'';}
  function forwardIcon(){return MI('chevron_right');}
  var MODEL = document.body.getAttribute('data-model');
  var AI = MODEL !== 'wizard';
  var store = new L.Store(MODEL), st = store.load();
  var A = L.APP = { store: store, model: MODEL, ai: AI };
  var ui = { device: 'desktop', page: 'home', focus: null, tplFilter: 'all', task: null, assist: null, dash: 'overview', preview: false, ceSec: null, imgTab: {} };

  var STEPS = MODEL === 'wizard'
    ? [['template', 'Template'], ['brand', 'Brand'], ['pages', 'Pages'], ['details', 'Profile'], ['setup', 'Review & publish']]
    : [['business', 'Your business'], ['template', 'Template'], ['brand', 'Brand'], ['pages', 'Pages'], ['details', 'Your details'], ['content', 'Content'], ['setup', 'Set up & publish']];
  A.STEPS = STEPS;
  var idx = function (k) { for (var i = 0; i < STEPS.length; i++) if (STEPS[i][0] === k) return i; return -1; };

  /* ── Utilidades ── */
  function toast(t, action) {
    var old = $('.toast'); if (old) old.remove();
    var d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status');
    d.innerHTML = '<span>' + esc(t) + '</span>' + (action ? '<button type="button" class="link">' + esc(action[0]) + '</button>' : '');
    if (action) d.querySelector('button').addEventListener('click', function () { action[1](); d.remove(); });
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 4500);
  }
  A.toast = toast;
  function set(fn, opts) { store.set(fn, opts); }
  A.set = set;
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v || ''); }
  function phoneOk(v) { return (v || '').replace(/\D/g, '').length >= 10; }
  A.profileErrors = function () {
    var p = st.profile, e = {};
    if ((p.name || '').trim().split(/\s+/).length < 2) e.name = 'Enter first and last name.';
    if (!emailOk(p.email)) e.email = 'Enter a valid email.';
    if (!phoneOk(p.phone)) e.phone = 'Enter a phone number with area code.';
    if ((p.office || '').trim().length < 8) e.office = 'Enter the office address.';
    return e;
  };
  function profileValid() { return !Object.keys(A.profileErrors()).length; }
  function syncBusinessTask() { st.setup.business = profileValid() ? 'done' : 'pending'; }
  A.stepDone = function (k) {
    var b = st.business;
    return ({
      business: !!(b.type && (b.market || '').trim().length >= 2 && b.audiences.length && st.goal),
      template: !!st.template, brand: !!st.template && (!!st.style || !!st.mix), pages: true,
      details: profileValid(), content: !!st.visited.content, setup: st.publish.status === 'published'
    })[k];
  };
  function readFile(file, max, cb) {
    if (!file || !/^image\//.test(file.type)) { toast('Choose an image file (JPG, PNG or WebP).'); return; }
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.82));
      };
      img.onerror = function () { toast('That image could not be read.'); };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  }

  /* ── Recomendaciones (IA simulada, basadas en el perfil) ── */
  A.recTemplate = function () {
    var b = st.business, s = b.specialties || [];
    if (b.type === 'team') return ['palma', 'You work as a team. Palma leads with who you are and answers common questions.'];
    if (s.indexOf('pre-construction') >= 0 || (s.indexOf('condos') >= 0 && s.indexOf('luxury') < 0)) return ['skyline', 'Condos and new developments sell on search and the market. Skyline puts search first.'];
    if (s.indexOf('luxury') >= 0 || s.indexOf('waterfront') >= 0) return ['nocturno', 'Luxury and waterfront homes sell on photography. Nocturno gives them the most space.'];
    return ['bahia', 'As an individual agent, Bahía introduces you first, then your listings.'];
  };
  A.recPersonality = function () {
    var b = st.business, s = b.specialties || [], a = b.audiences || [];
    if (s.indexOf('luxury') >= 0) return ['luxury', 'Matches your luxury focus.'];
    if (s.indexOf('pre-construction') >= 0 || a.indexOf('investors') >= 0) return ['modern', 'Investors and new developments respond to a direct, modern voice.'];
    if (a.indexOf('first-time-buyers') >= 0 || a.indexOf('families') >= 0) return ['friendly', 'First-time buyers and families respond to a warm, plain voice.'];
    if (b.type === 'team') return ['classic', 'A classic voice builds trust for a team.'];
    return ['classic', 'A trusted, measured voice works for most agents.'];
  };
  A.recStyle = function () {
    var p = st.personality || A.recPersonality()[0], t = L.byKey(L.TEMPLATES, st.template || 'bahia');
    var tplStyle = L.byKey(L.STYLES, t.style);
    if (tplStyle.tags.indexOf(p) >= 0) return tplStyle.key;
    var m = L.STYLES.filter(function (s) { return s.tags.indexOf(p) >= 0; })[0];
    return m ? m.key : t.style;
  };
  A.recPages = function () {
    var a = st.business.audiences || [], r = { home: true, about: true, contact: true, search: true, exclusive: true, sold: a.indexOf('sellers') >= 0 || st.goal === 'win-listings' };
    return r;
  };
  A.recGoal = function () {
    var a = st.business.audiences || [];
    if (a.indexOf('sellers') >= 0 && a.indexOf('buyers') < 0) return 'win-listings';
    return 'buyer-leads';
  };

  /* ── Vista previa ── */
  A.previewHtml = function (pageKind, opts) {
    var r = L.renderPage(st, pageKind, opts || {});
    return r;
  };
  function stageHtml(opts) {
    opts = opts || {};
    var site = L.buildSite(st), pages = site.pages.map(function (p) { return [p.kind, p.title]; });
    if (!pages.some(function (p) { return p[0] === ui.page; })) ui.page = 'home';
    return '<section class="stage" aria-label="Site preview"><div class="stage__bar">' +
      '<div class="page-nav"><button type="button" class="page-toggle" data-wizard="picker" aria-expanded="false" aria-controls="wizardPagePicker"><span class="page-toggle__icon">'+MI('layers')+'</span><strong>'+esc((pages.find(function(p){return p[0]===ui.page;})||pages[0])[1])+'</strong><span>'+MI('expand_more')+'</span></button><div class="page-picker" id="wizardPagePicker" role="dialog" aria-label="Your website pages" hidden><div class="native-nav-head"><strong>All Pages</strong><button type="button" class="nav-close" data-wizard="picker-close" aria-label="Close navigator">'+MI('close')+'</button></div><div class="native-nav-list native-pages">'+pages.map(function(p){return '<div class="native-page-tile"><div class="native-page-preview" aria-hidden="true" inert><div class="native-page-canvas">'+NS.renderSite(site,p[0],{})+'</div></div><button type="button" class="native-page" data-act="ce-page" data-v="'+esc(p[0])+'" aria-current="'+(p[0]===ui.page?'page':'false')+'"><span>'+esc(p[1])+'</span>'+MI(p[0]===ui.page?'check':'chevron_right')+'</button></div>';}).join('')+'</div></div></div>' +
      '<span class="grow"></span>' + (opts.note ? '<span class="hint">' + esc(opts.note) + '</span>' : '') +
      '<div class="seg" role="group" aria-label="Preview device">' + ['desktop', 'tablet', 'mobile'].map(function (d) { return '<button type="button" data-act="device" data-v="' + d + '" aria-pressed="' + (ui.device === d) + '" aria-label="' + d + ' preview">' + I(d) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn btn--sm only-mobile" data-act="hide-preview">Close preview</button>' +
      '</div><div class="stage__scroll" id="pvScroll"><div class="frame" id="frame" data-device="' + ui.device + '"></div></div></section>';
  }
  var lastPreviewKey='';
  function paintPreview() {
    var f = $('#frame'); if (!f) return;
    var r = L.renderPage(st, ui.page, {});
    var key=[st.template,st.style,JSON.stringify(st.mix),ui.page,ui.device].join('|');var changed=key!==lastPreviewKey;lastPreviewKey=key;f.innerHTML = r.html; L.decorate(f, st);if(changed&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&f.animate)f.animate([{opacity:.65,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out'});
    if (ui.focus) { var el = f.querySelector('[data-sid="' + ui.focus + '"]'); if (el) el.classList.add('is-focus'); } sectionTools();
  }
  function sectionTools(){
    if(MODEL!=='wizard')return;
    var f=$('#frame');if(!f)return;
    f.querySelectorAll('.wizard-section-tools,.wizard-section-label').forEach(function(n){n.remove();});
    var el=ui.focus&&Array.from(f.querySelectorAll('[data-sid]')).find(function(n){return n.dataset.sid===ui.focus;});
    var page=L.buildSite(st).pages.find(function(p){return p.kind===ui.page;});
    var sec=page&&page.sections.find(function(s){return s.id===ui.focus;});
    if(!el||!sec)return;
    el.classList.add('is-focus');el.classList.add('wizard-selected');
    el.insertAdjacentHTML('beforeend','<span class="wizard-section-label">'+esc(NS.roleLabel(sec.role))+'</span><div class="wizard-section-tools">'+[['text','edit','Edit content'],['image','image','Edit image'],['style','palette','Edit style']].filter(function(t){return t[0]==='style'||(t[0]==='image'?sec.content.image&&sec.content.image.kind:(NS.TEXT_FIELDS[sec.role]||[]).length);}).map(function(t){return '<button type="button" data-wizard="section-tool" data-v="'+t[0]+'" title="'+t[2]+'" aria-label="'+t[2]+'">'+MI(t[1])+'</button>';}).join('')+'</div>');
  }
  function sectionPanel(){
    var panel=$('.panel');if(!panel)return;
    var old=panel.querySelector('.wizard-section-editor');if(old)old.remove();
    if(!ui.sectionTool)return;
    var temp=document.createElement('div');temp.innerHTML=G.content();
    var card=Array.from(temp.querySelectorAll('.ce__sec')).find(function(n){return n.dataset.sec===ui.focus;});
    var body=card&&card.querySelector('.ce__body');
    var html='';
    if(ui.sectionTool==='style')html='<p class="hint">Website-wide style</p>'+G.styles();
    else if(body){Array.from(body.children).forEach(function(n){var image=!!n.querySelector('.imgpick');if((ui.sectionTool==='image')===image)html+=n.outerHTML;});}
    panel.insertAdjacentHTML('afterbegin','<div class="wizard-section-editor"><header><strong>'+(ui.sectionTool==='style'?'Website style':ui.sectionTool==='image'?'Section image':'Edit section')+'</strong><button type="button" data-wizard="section-close" aria-label="Close editor">'+MI('close')+'</button></header><div>'+ (html||'<p class="hint">No editable fields for this section.</p>')+'</div></div>');
  }
  A.paintPreview = paintPreview;
  function focusSection(sid) {
    ui.focus = sid; var f = $('#frame'); if (!f) return;
    f.querySelectorAll('.is-focus').forEach(function (n) { n.classList.remove('is-focus'); });
    var el = sid && f.querySelector('[data-sid="' + sid + '"]');
    if (el) { el.classList.add('is-focus'); var sc = $('#pvScroll'); if (sc) sc.scrollTo({ top: el.offsetTop - 12, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }

  /* ── Grupos reutilizables (también los usa el chat) ── */
  var G = A.G = {};
  G.business = function (compact) {
    var b = st.business, h = '';
    h += '<div class="group"><h2>How do you work?</h2><div class="chips" role="group" aria-label="How do you work">' + L.BUSINESS_TYPES.map(function (t) { return '<button type="button" class="chip" data-act="biz-type" data-v="' + t[0] + '" aria-pressed="' + (b.type === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div></div>';
    h += '<div class="group"><div class="fld"><label for="bizMarket">Main market <small>From cPanel · office city</small></label><input class="in" id="bizMarket" data-act="biz-market" maxlength="60" value="' + esc(b.market) + '" autocomplete="address-level2"></div></div>';
    h += '<div class="group"><h2>What do you specialize in? <small class="hint">Optional</small></h2><div class="chips" role="group" aria-label="Specialties">' + L.SPECIALTIES.map(function (t) { return '<button type="button" class="chip" data-act="biz-spec" data-v="' + t[0] + '" aria-pressed="' + (b.specialties.indexOf(t[0]) >= 0) + '">' + t[1] + '</button>'; }).join('') + '</div>' + (b.specialties.indexOf('pre-construction') >= 0 ? '<p class="hint" style="margin:0">New developments shape your texts and template. A dedicated development page is not available yet.</p>' : '') + '</div>';
    h += '<div class="group"><h2>Who are your clients?</h2><div class="chips" role="group" aria-label="Clients">' + L.AUDIENCES.map(function (t) { return '<button type="button" class="chip" data-act="biz-aud" data-v="' + t[0] + '" aria-pressed="' + (b.audiences.indexOf(t[0]) >= 0) + '">' + t[1] + '</button>'; }).join('') + '</div></div>';
    if (!compact) h += G.goal();
    if (!compact) h += '<div class="group"><div class="fld"><label for="bizWords">In your own words <small>Optional · used in your About text</small></label><textarea class="in" id="bizWords" data-act="biz-words" maxlength="300" rows="3" placeholder="e.g. I speak Spanish and Portuguese and help buyers from abroad.">' + esc(b.words) + '</textarea></div></div>';
    return h;
  };
  G.goal = function () {
    var rec = AI ? A.recGoal() : null;
    return '<div class="group"><h2>What should your site do first?</h2><div class="opt-rows" role="radiogroup" aria-label="Main goal">' + L.GOALS.map(function (g) {
      return '<label class="opt-row"><input type="radio" name="goal" data-act="goal" value="' + g[0] + '"' + (st.goal === g[0] ? ' checked' : '') + '><span><b>' + g[1] + (rec === g[0] ? ' <span class="rec">· Suggested</span>' : '') + '</b><small>' + g[2] + '</small></span></label>';
    }).join('') + '</div></div>';
  };
  function miniHtml(tplKey) {
    var tmp = L.clone(st); tmp.template = tplKey; tmp.style = null; tmp.mix = null; tmp.accent = null; tmp.model = 'mini-' + tplKey;
    if (!tmp.goal) tmp.goal = L.byKey(L.TEMPLATES, tplKey).goal;
    var site = L.buildSite(tmp); return NS.renderSite(site, 'home', {});
  }
  G.templates = function (cols) {
    var rec = AI && st.business.type ? A.recTemplate() : null;
    var list = L.TEMPLATES.filter(function (t) { return ui.tplFilter === 'all' || t.filter === ui.tplFilter; });
    return '<div class="tpls"' + (cols ? ' style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr))"' : '') + '>' + list.map(function (t) {
      var s = L.byKey(L.STYLES, t.style), pal = L.PALETTES[s.palette][1];
      return '<div class="tpl" aria-pressed="' + (st.template === t.key) + '" data-tpl="' + t.key + '"><div class="tpl__shot" aria-hidden="true"><div class="mini" data-mini="' + t.key + '"></div></div>' +
        '<div class="tpl__meta"><strong>' + esc(t.name) + '<span class="sw">' + pal.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span></strong>' +
        '<span>' + esc(t.profile) + (rec && rec[0] === t.key ? ' · <span class="rec">Recommended for you</span>' : '') + '</span><span>' + esc(t.description) + '</span></div>' +
        '<div class="tpl__acts"><button type="button" class="btn btn--sm" data-act="tpl-preview" data-v="' + t.key + '">' + I('eye') + 'Preview</button><button type="button" class="btn btn--sm ' + (st.template === t.key ? 'btn--blue' : 'btn--primary') + '" data-act="tpl-pick" data-v="' + t.key + '" aria-pressed="' + (st.template === t.key) + '">' + (st.template === t.key ? I('check') + 'Selected' : 'Use ' + esc(t.name)) + '</button></div></div>';
    }).join('') + '</div>';
  };
  function paintMinis(root) {
    (root || document).querySelectorAll('[data-mini]').forEach(function (m) {
      if (m.getAttribute('data-done') === st.business.market + st.profile.name) return;
      m.innerHTML = miniHtml(m.getAttribute('data-mini'));
      var w = m.parentNode.clientWidth || 280; m.style.transform = 'scale(' + (w / 1200) + ')';
      m.setAttribute('data-done', st.business.market + st.profile.name);
    });
  }
  A.paintMinis = paintMinis;
  G.personality = function () {
    var rec = A.recPersonality();
    return '<div class="group"><h2>Brand personality <small class="hint">Sets voice, type and photo direction</small></h2><div class="pers" role="radiogroup" aria-label="Brand personality">' + L.PERSONALITIES.map(function (p) {
      var st0 = L.STYLES.filter(function (s) { return s.tags.indexOf(p.key) >= 0; })[0], pal = L.PALETTES[st0.palette][1], fp = L.FONT_PACKS[st0.font];
      return '<button type="button" class="per" role="radio" aria-checked="' + (st.personality === p.key) + '" aria-pressed="' + (st.personality === p.key) + '" data-act="pers" data-v="' + p.key + '">' +
        '<span class="per__vis"><img alt="" src="' + NS.samplePhoto(L.PERSONALITY_IMAGES[p.key][0]) + '"><span style="font-family:\'' + fp[1][0] + '\';font-weight:' + fp[1][1] + '">Aa</span></span>' +
        '<span class="per__txt"><b>' + p.name + (rec[0] === p.key ? '<span class="rec">Suggested</span>' : '') + '</b><small>' + esc(p.line) + '</small><span class="sw">' + pal.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span></span></button>';
    }).join('') + '</div>' + (rec ? '<p class="hint" style="margin:0">' + esc(rec[1]) + '</p>' : '') + '</div>';
  };
  G.styles = function () {
    var cur = L.effectiveStyle(st), recS = AI ? A.recStyle() : null, t = L.byKey(L.TEMPLATES, st.template || 'bahia');
    var list = L.STYLES.slice();
    if (AI && st.personality) list.sort(function (a, b) { return (b.tags.indexOf(st.personality) >= 0) - (a.tags.indexOf(st.personality) >= 0); });
    var h = '<div class="group"><h2>Choose a look</h2><div class="styles" role="radiogroup" aria-label="Style">' + list.map(function (s) {
      var pal = L.PALETTES[s.palette][1], fp = L.FONT_PACKS[s.font], on = (st.style || t.style) === s.key && !(st.mix && st.mix.palette && st.mix.palette !== s.palette);
      return '<button type="button" class="style" role="radio" aria-checked="' + on + '" aria-pressed="' + on + '" data-act="style" data-v="' + s.key + '"><b>' + esc(s.name) + '<span class="sw">' + pal.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span></b>' +
        '<span class="aa" style="font-family:\'' + fp[1][0] + '\';font-weight:' + fp[1][1] + '">Aa</span><small>' + esc(fp[0] + ' · ' + L.BUTTON_PACKS[s.button][0]) + (s.key === t.style ? ' · Template default' : '') + (recS === s.key && s.key !== t.style ? ' · <span class="rec">Suggested</span>' : (recS === s.key ? ' · <span class="rec">Suggested</span>' : '')) + '</small></button>';
    }).join('') + '</div></div>';
    h += '<details class="mix"' + (st.mix ? ' open' : '') + '><summary>Fine-tune colors, fonts and buttons</summary>' +
      sel('Palette', 'palette', Object.keys(L.PALETTES).map(function (k) { return [k, L.PALETTES[k][0]]; }), cur.palette) +
      sel('Fonts', 'font', Object.keys(L.FONT_PACKS).map(function (k) { return [k, L.FONT_PACKS[k][0] + ' · ' + L.FONT_PACKS[k][1][0] + ' / ' + L.FONT_PACKS[k][2][0]]; }), cur.font) +
      sel('Buttons', 'button', Object.keys(L.BUTTON_PACKS).map(function (k) { return [k, L.BUTTON_PACKS[k][0]]; }), cur.button) + '</details>';
    return h;
    function sel(lbl, k, opts, v) { return '<div class="fld"><label for="mix-' + k + '">' + lbl + '</label><select class="in" id="mix-' + k + '" data-act="mix" data-k="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>'; }
  };
  G.identity = function () {
    var p = st.profile, acc = st.accent || L.PALETTES[L.effectiveStyle(st).palette][1][2], warn = L.contrast(acc, '#ffffff') < 3;
    return '<div class="group"><h2>Your identity <small class="hint">Optional</small></h2>' +
      '<div class="upl"><span class="upl__img">' + (p.logo ? '<img src="' + p.logo + '" alt="">' : 'Logo') + '</span><div class="fld" style="flex:1"><div class="fld__l">Logo</div><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn btn--sm">' + I('upload') + 'Upload logo<input type="file" accept="image/*" class="sr" data-act="logo-up"></label>' + (p.logo ? '<button type="button" class="btn btn--sm btn--ghost" data-act="logo-rm">Use text logo</button>' : '') + '</div><small>PNG or SVG with a transparent background works best.</small></div></div>' +
      '<div class="fld"><label for="brandColor">Brand color <small>Replaces the accent color</small></label><div style="display:flex;gap:8px;align-items:center"><input type="color" id="brandColor" data-act="accent" value="' + acc + '" style="width:44px;height:36px;border:1px solid var(--input);border-radius:4px;padding:2px;background:#fff">' +
      '<input class="in" data-act="accent-hex" value="' + acc.toUpperCase() + '" maxlength="7" style="width:110px" aria-label="Brand color hex">' + (st.accent ? '<button type="button" class="link" data-act="accent-reset">Reset</button>' : '') + '</div>' +
      (warn ? '<small class="err">Low contrast on white. Buttons will use your dark color so text stays readable.</small>' : '') + '</div></div>';
  };
  G.pages = function () {
    var rec = AI ? A.recPages() : null;
    function row(p) {
      if (p.soon) return '<div class="prow is-soon"><input type="checkbox" disabled aria-label="' + p.name + ' (coming soon)"><label><b>' + p.name + '</b><small>' + p.note + '</small></label><span class="tag">Coming soon</span></div>';
      var on = !!st.pages[p.key];
      return '<div class="prow"><input type="checkbox" id="pg-' + p.key + '" data-act="page" data-v="' + p.key + '"' + (on ? ' checked' : '') + (p.required ? ' disabled' : '') + '><label for="pg-' + p.key + '"><b>' + p.name + (rec && rec[p.key] && !p.required ? ' <span class="rec">· Suggested</span>' : '') + '</b><small>' + p.note + '</small></label>' + (p.required ? '<span class="tag">Required</span>' : '') + '</div>';
    }
    var tpl = L.PAGES.filter(function (p) { return p.group === 'template'; }), idx = L.PAGES.filter(function (p) { return p.group === 'idx'; }), soon = L.PAGES.filter(function (p) { return p.soon; });
    var site = L.buildSite(st);
    return '<div class="group"><h2>From your template</h2><div class="plist">' + tpl.map(row).join('') + '</div></div>' +
      '<div class="group"><h2>From your IDX</h2><div class="plist">' + idx.map(row).join('') + '</div></div>' +
      '<details class="mix"><summary>Coming soon</summary><div class="plist">' + soon.map(row).join('') + '</div></details>' +
      '<div class="group"><h2>Your menu</h2><div class="navprev" aria-label="Resulting navigation">' + site.navigation.map(function (n) { return '<span>' + esc(n.label) + '</span>'; }).join('') + '</div></div>';
  };
  G.details = function () {
    var p = st.profile, e = st.visited.detailsTried ? A.profileErrors() : {};
    function f(k, lbl, type, src, ac) { return '<div class="fld"><label for="pf-' + k + '">' + lbl + ' <small>' + src + '</small></label><input class="in" id="pf-' + k + '" type="' + type + '" data-act="prof" data-k="' + k + '" value="' + esc(p[k]) + '"' + (e[k] ? ' aria-invalid="true" aria-describedby="er-' + k + '"' : '') + ' autocomplete="' + ac + '">' + (e[k] ? '<span class="err" id="er-' + k + '">' + e[k] + '</span>' : '') + '</div>'; }
    return '<div class="group"><div class="upl"><span class="upl__img upl__img--round" style="' + (p.photo ? 'background-image:url(' + p.photo + ')' : '') + '">' + (p.photo ? '' : 'Photo') + '</span><div class="fld" style="flex:1"><div class="fld__l">Profile photo <small>Not set in cPanel</small></div><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn btn--sm">' + I('upload') + 'Upload photo<input type="file" accept="image/*" class="sr" data-act="photo-up"></label>' + (p.photo ? '<button type="button" class="btn btn--sm btn--ghost" data-act="photo-rm">Remove</button>' : '') + '</div><small>Shown on Home, About and Contact. Initials are shown until you add one.</small></div></div></div>' +
      f('name', 'Full name', 'text', 'cPanel · full_name', 'name') + '<div class="row2">' + f('phone', 'Phone', 'tel', 'cPanel · contact_phone', 'tel') + f('email', 'Email', 'email', 'cPanel · contact_email', 'email') + '</div>' +
      f('office', 'Office address', 'text', 'cPanel · address', 'street-address') +
      '<div class="group"><h2>Already connected <small class="hint">Managed in cPanel</small></h2><ul class="checks"><li><span class="ok">' + I('check') + '</span>IDX filters · ' + esc(L.CPANEL.idx.filter) + '</li><li><span class="ok">' + I('check') + '</span>Lead email · ' + esc(L.CPANEL.idx.leadEmail) + '</li><li><span class="ok">' + I('check') + '</span>Instagram, Facebook</li><li><span class="opt">' + I('dot') + '</span>LinkedIn, YouTube · not set (hidden on the site)</li></ul></div>';
  };

  /* Editor de contenido */
  var FIELD_LABEL = { eyebrow: 'Small line above the title', headline: 'Headline', subheadline: 'Supporting text', ctaLabel: 'Button text', title: 'Title', body: 'Text', subtitle: 'Supporting text', advancedLabel: 'Advanced search link' };
  var WHERE = { hero: 'Top of the page, first thing visitors see', 'hero-agent': 'Top of the page, next to your photo', listings: 'Your listings from IDX', 'about-teaser': 'Short introduction with your photo', about: 'Your story on the About page', cta: 'Closing invitation to contact you', 'page-header': 'Title at the top of the page', 'contact-form': 'Contact form', faqs: 'Questions and answers', neighborhoods: 'Neighborhood cards', 'property-search': 'Search bar', 'contact-info': 'Your contact card', 'map-search': 'Map and IDX search' };
  G.content = function (opts) {
    opts = opts || {};
    var site = L.buildSite(st), page = site.pages.filter(function (p) { return p.kind === ui.page; })[0] || site.pages[0];
    var h = '<div class="ce"><div class="ce__page" role="group" aria-label="Page">' + site.pages.filter(function (p) { return !p.system; }).map(function (p) { return '<button type="button" class="chip" data-act="ce-page" data-v="' + p.kind + '" aria-pressed="' + (p.kind === page.kind) + '">' + esc(p.title) + '</button>'; }).join('') + (site.pages.some(function (p) { return p.system; }) ? '<span class="hint" style="align-self:center">Search and listing pages come from IDX</span>' : '') + '</div>';
    page.sections.forEach(function (s) {
      var fields = (NS.TEXT_FIELDS[s.role] || []).filter(function (f) { return typeof s.content[f[0]] === 'string' || s.content[f[0]] == null && ['body', 'subtitle'].indexOf(f[0]) < 0; });
      var rk = s.role === 'hero-agent' ? 'hero' : s.role;
      var hasImg = s.content.image && s.content.image.kind;
      if (!fields.length && !hasImg) {
        h += '<section class="ce__sec" data-sec="' + s.id + '"><header><h3>' + esc(NS.roleLabel(s.role)) + '<small>' + esc(WHERE[s.role] || '') + '</small></h3><span class="tag">' + (s.role === 'listings' || s.role === 'map-search' ? 'From IDX' : 'From your details') + '</span></header></section>';
        return;
      }
      var canAI = AI && fields.some(function (f) { return L.FIELD_KEYS[rk + ':' + f[0]]; });
      h += '<section class="ce__sec' + (ui.ceSec === s.id ? ' is-active' : '') + '" data-sec="' + s.id + '"><header><h3>' + esc(NS.roleLabel(s.role)) + '<small>' + esc(WHERE[s.role] || '') + '</small></h3>' + (canAI ? '<button type="button" class="btn btn--sm btn--ai" data-act="assist" data-sec="' + s.id + '" data-role="' + rk + '" data-page="' + page.kind + '">' + I('sparkles') + 'Help me write</button>' : '') + '</header><div class="ce__body">';
      fields.forEach(function (f) {
        var key = page.kind + ':' + rk + ':' + f[0], v = s.content[f[0]] || '', long = f[2] > 120;
        h += '<div class="fld"><label for="ce-' + s.id + f[0] + '">' + (FIELD_LABEL[f[0]] || f[1]) + ' <small>' + v.length + '/' + f[2] + '</small></label>' + (long ? '<textarea class="in" rows="3"' : '<input class="in"') + ' id="ce-' + s.id + f[0] + '" data-act="edit" data-key="' + key + '" data-sec="' + s.id + '" maxlength="' + f[2] + '"' + (long ? '>' + esc(v) + '</textarea>' : ' value="' + esc(v) + '">') + '</div>';
      });
      if (hasImg) h += G.imagePicker(page.kind + ':' + rk, s.content.image);
      h += '</div></section>';
    });
    return h + '</div>';
  };
  G.imagePicker = function (key, cur) {
    var tab = ui.imgTab[key] || 'hero', grp = L.byKey(L.IMAGE_GROUPS, tab);
    var items = tab === 'suggested' ? (L.PERSONALITY_IMAGES[st.personality || 'classic'] || []) : grp.items;
    return '<div class="fld"><div class="fld__l">Image <small>' + (cur.kind === 'upload' ? 'Your photo' : 'Sample image · not a listing') + '</small></div><div class="imgtabs" role="group" aria-label="Image library">' +
      (AI ? '<button type="button" data-act="img-tab" data-key="' + key + '" data-v="suggested" aria-pressed="' + (tab === 'suggested') + '">' + I('sparkles').replace('<svg', '<svg style="width:12px;height:12px;color:#ef3d4e;vertical-align:-1px"') + ' Suggested</button>' : '') +
      L.IMAGE_GROUPS.map(function (g) { return '<button type="button" data-act="img-tab" data-key="' + key + '" data-v="' + g.key + '" aria-pressed="' + (tab === g.key) + '">' + g.name + '</button>'; }).join('') + '</div>' +
      '<div class="imgpick">' + items.slice(0, 8).map(function (i) { return '<button type="button" data-act="img" data-key="' + key + '" data-v="' + i + '" aria-pressed="' + (cur.kind !== 'upload' && cur.index === i) + '" aria-label="Sample image ' + (i + 1) + '"><img alt="" src="' + NS.samplePhoto(i) + '"></button>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label class="btn btn--sm">' + I('upload') + 'Upload your photo<input type="file" accept="image/*" class="sr" data-act="img-up" data-key="' + key + '"></label>' + (tab === 'suggested' ? '<small class="hint">Picked for a ' + esc((st.personality || 'classic')) + ' brand in ' + esc(st.business.market) + '. Illustrative, not real listings.</small>' : '') + '</div></div>';
  };

  /* Asistente de escritura */
  function assistHtml() {
    var a = ui.assist; if (!a) return '';
    var site = L.buildSite(st), page = site.pages.filter(function (p) { return p.kind === a.page; })[0], sec = page && page.sections.filter(function (s) { return s.id === a.sec; })[0];
    if (!sec) return '';
    var fields = (NS.TEXT_FIELDS[sec.role] || []).filter(function (f) { return L.FIELD_KEYS[a.role + ':' + f[0]]; });
    var h = '<aside class="assist" id="assist" role="dialog" aria-label="Help me write"><div class="assist__head"><span class="ai-mark">' + I('sparkles') + '</span><h2>Help me write</h2><button type="button" class="btn btn--sm btn--ghost" data-act="assist-close" aria-label="Close">' + I('x') + '</button></div><div class="assist__body">' +
      '<div class="assist__ctx">' + esc(page.title + ' · ' + NS.roleLabel(sec.role)) + ' · ' + esc(L.label(L.PERSONALITIES, st.personality || L.byKey(L.TEMPLATES, st.template).tags[0])) + ' voice · ' + esc(st.business.market) + '</div>';
    if (a.loading) h += '<p class="thinking" role="status">Writing options</p>';
    else {
      if (a.role === 'about' && !(st.business.words || '').trim()) h += '<div class="fld"><label for="asWords">Anything clients should know about you? <small>Optional</small></label><textarea class="in" id="asWords" rows="2" maxlength="300" data-act="assist-words" placeholder="Languages, how you work, areas you know">' + esc(st.business.words) + '</textarea><button type="button" class="btn btn--sm" data-act="assist-regen" style="align-self:flex-start">Use this</button></div>';
      fields.forEach(function (f) {
        var opts = a.options[f[0]] || [], picked = a.pick[f[0]];
        h += '<div class="fld"><div class="fld__l">' + (FIELD_LABEL[f[0]] || f[1]) + '</div>' + opts.map(function (o, i) { return '<button type="button" class="alt" data-act="assist-pick" data-f="' + f[0] + '" data-i="' + i + '" aria-pressed="' + (picked === i) + '">' + esc(o) + '</button>'; }).join('') + '</div>';
      });
      h += '<div class="fld"><label for="asIns">Change something <small>Optional</small></label><div style="display:flex;gap:6px"><input class="in" id="asIns" data-act="assist-ins" placeholder="e.g. shorter, mention Spanish"><button type="button" class="btn btn--sm" data-act="assist-apply-ins">Apply</button></div></div>';
      h += '<p class="hint" style="margin:0">Facts are taken only from your details. Nothing is invented: no awards, numbers or reviews.</p>';
    }
    var any = Object.keys(a.pick).length;
    h += '</div><div class="assist__foot"><button type="button" class="btn btn--primary" data-act="assist-accept"' + (any ? '' : ' disabled') + '>Use selected text</button><button type="button" class="btn" data-act="assist-close">Discard</button></div></aside>';
    return h;
  }
  function openAssist(sec, role, page) {
    ui.assist = { sec: sec, role: role, page: page, loading: true, options: {}, pick: {} };
    ui.focus = sec; renderAssist();
    setTimeout(function () { genAssist(); }, 650);
  }
  function genAssist(ins) {
    var a = ui.assist; if (!a) return;
    var site = L.buildSite(st), page = site.pages.filter(function (p) { return p.kind === a.page; })[0], sec = page.sections.filter(function (s) { return s.id === a.sec; })[0];
    (NS.TEXT_FIELDS[sec.role] || []).forEach(function (f) {
      if (!L.FIELD_KEYS[a.role + ':' + f[0]]) return;
      var o = L.suggest(st, a.role, f[0]);
      if (ins) o = o.map(function (x) { return transform(x, ins); });
      a.options[f[0]] = o;
    });
    a.loading = false; a.pick = {}; renderAssist();
  }
  function transform(x, ins) {
    var t = ins.toLowerCase();
    if (/short|brief|concise/.test(t)) { var s = x.split(/(?<=[.!?])\s/)[0]; var w = s.split(' '); if (w.length > 12) s = w.slice(0, 12).join(' ').replace(/[,;:]$/, '') + '.'; x = s; }
    var m = ins.match(/mention\s+(.+)/i);
    if (m) x = x.replace(/[.!]?$/, '. ') + (st.business.type === 'team' ? 'We' : 'I') + ' work in ' + m[1].replace(/[.]$/, '') + '.';
    if (/warm/.test(t)) x = x.replace(/^Real estate/, 'Your home');
    return x;
  }
  function renderAssist() {
    var old = $('#assist'); if (old) old.remove();
    if (!ui.assist) return;
    document.body.insertAdjacentHTML('beforeend', assistHtml());
    if (ui.assist.loading) return;
    var first = $('#assist .alt') || $('#assist textarea'); if (first) first.focus({ preventScroll: true });
    previewAssist();
  }
  function previewAssist() {
    var a = ui.assist, f = $('#frame'); if (!a || !f) return;
    var tmp = L.clone(st);
    Object.keys(a.pick).forEach(function (k) { tmp.edits[a.page + ':' + a.role + ':' + k] = a.options[k][a.pick[k]]; });
    var r = L.renderPage(tmp, a.page, {}); f.innerHTML = r.html; L.decorate(f, st);
    focusSection(a.sec);
  }

  /* Setup: tareas funcionales */
  var TASK_DESC = {
    business: function () { return profileValid() ? st.profile.name + ' · ' + st.profile.email : 'Name, email, phone and office'; },
    domain: function () { var d = st.setup.domain; return d.status === 'done' ? d.name + (d.mode === 'new' ? ' · reserved' : ' · connected') : d.status === 'skipped' ? 'Using ' + L.siteUrl(st).replace('https://', '') + ' for now' : d.status === 'error' ? 'Records not found yet' : 'Connect your domain or use a free address'; },
    ssl: function () { return st.setup.ssl.status === 'done' ? 'Hosted by IDXBoost · HTTPS active for ' + L.siteUrl(st).replace('https://', '') : 'Managed hosting and a security certificate'; },
    idx: function () { return st.setup.idx.status === 'done' ? 'Connected · ' + L.CPANEL.idx.filter : L.required(st).indexOf('idx') >= 0 ? 'Needed for Search and listing pages' : 'Optional: no IDX pages selected'; },
    seo: function () { return st.setup.seo.status === 'done' ? st.setup.seo.title : 'Title and description for Google'; },
    analytics: function () { return st.setup.analytics.status === 'done' ? 'Google Tag Manager · ' + st.setup.analytics.gtm : 'Optional · Google Tag Manager'; }
  };
  function stOf(k) {
    var s = L.setupStatus(st, k);
    if (k === 'idx' && s !== 'done' && L.required(st).indexOf('idx') < 0 && s !== 'progress') return 'optional';
    return s === 'pending' && (k === 'analytics') ? 'optional' : s;
  }
  var ST_TAG = { done: ['Done', 'ok'], pending: ['To do', ''], error: ['Needs attention', 'err'], progress: ['In progress', 'blue'], optional: ['Optional', ''], skipped: ['Later', ''] };
  G.task = function (k) {
    var s = stOf(k), d = st.setup, h = '';
    if (k === 'business') {
      var e = A.profileErrors();
      h = Object.keys(e).length ? '<div class="msgbox msgbox--err">' + I('alert') + '<span>' + esc(Object.keys(e).map(function (x) { return e[x]; }).join(' ')) + '</span></div><button type="button" class="btn btn--sm" data-act="goto" data-v="details">Fix in Your details</button>'
        : '<ul class="checks"><li><span class="ok">' + I('check') + '</span>' + esc(st.profile.name) + '</li><li><span class="ok">' + I('check') + '</span>' + esc(st.profile.email + ' · ' + st.profile.phone) + '</li><li><span class="ok">' + I('check') + '</span>' + esc(st.profile.office) + '</li></ul><button type="button" class="link" data-act="goto" data-v="details" style="align-self:flex-start">Edit details</button>';
    } else if (k === 'domain') {
      var m = d.domain.mode;
      h = '<div class="opt-rows" role="radiogroup" aria-label="Domain option">' +
        '<label class="opt-row"><input type="radio" name="dmode" data-act="dmode" value="existing"' + (m === 'existing' ? ' checked' : '') + '><span><b>I already have a domain</b><small>Point it to your site with two DNS records</small></span></label>' +
        '<label class="opt-row"><input type="radio" name="dmode" data-act="dmode" value="new"' + (m === 'new' ? ' checked' : '') + '><span><b>Find a new domain</b><small>Check if a name is available</small></span></label>' +
        '<label class="opt-row"><input type="radio" name="dmode" data-act="dmode" value="later"' + (m === 'later' ? ' checked' : '') + '><span><b>Use a free address for now</b><small>' + esc(L.CPANEL.subdomain) + '.idxboost.site · you can connect a domain later</small></span></label></div>';
      if (m === 'existing') {
        h += '<div class="fld"><label for="domIn">Your domain</label><div style="display:flex;gap:8px"><input class="in" id="domIn" data-act="dom-in" placeholder="janeriverahomes.com" value="' + esc(d.domain.name) + '" autocapitalize="off" spellcheck="false"><button type="button" class="btn btn--sm btn--primary" data-act="dom-check">' + (d.domain.attempts ? 'Check again' : 'Check connection') + '</button></div></div>';
        if (d.domain.error) h += '<div class="msgbox msgbox--err" role="alert">' + I('alert') + '<span>' + esc(d.domain.error) + '</span></div>';
        if (d.domain.attempts && d.domain.status !== 'done') h += '<p class="hint" style="margin:0">Add these records where you bought the domain, then check again. Changes can take a few minutes.</p><div class="dns">A&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;@&nbsp;&nbsp;&nbsp;&nbsp;76.76.21.21<br>CNAME&nbsp;www&nbsp;&nbsp;sites.idxboost.site</div>';
      } else if (m === 'new') {
        h += '<div class="fld"><label for="domQ">Search a name</label><div style="display:flex;gap:8px"><input class="in" id="domQ" data-act="dom-q" placeholder="janeriverahomes.com" value="' + esc(ui.domQ || '') + '" autocapitalize="off" spellcheck="false"><button type="button" class="btn btn--sm btn--primary" data-act="dom-search">Check</button></div></div>';
        if (ui.domRes) h += ui.domRes;
      }
      if (d.domain.status === 'done') h += '<div class="msgbox msgbox--ok">' + I('check') + '<span>' + esc(d.domain.mode === 'new' ? d.domain.name + ' is reserved for this site. The purchase itself is completed in your IDXBoost billing (not part of this prototype).' : d.domain.name + ' points to your site.') + '</span></div>';
    } else if (k === 'ssl') {
      h = '<ul class="checks"><li><span class="ok">' + I('check') + '</span>Hosting managed by IDXBoost</li><li><span class="' + (s === 'done' ? 'ok' : 'opt') + '">' + I(s === 'done' ? 'check' : 'dot') + '</span>Certificate for ' + esc(L.siteUrl(st).replace('https://', '')) + '</li></ul>' +
        (s === 'done' ? '' : '<button type="button" class="btn btn--sm btn--primary" data-act="ssl"' + (s === 'progress' ? ' disabled' : '') + '>' + (s === 'progress' ? 'Issuing certificate…' : 'Issue certificate') + '</button>') +
        (d.ssl.note ? '<p class="hint" style="margin:0">' + esc(d.ssl.note) + '</p>' : '');
    } else if (k === 'idx') {
      h = '<ul class="checks"><li><span class="ok">' + I('check') + '</span>Filters from cPanel · ' + esc(L.CPANEL.idx.filter) + '</li><li><span class="ok">' + I('check') + '</span>Leads go to ' + esc(L.CPANEL.idx.leadEmail) + '</li></ul>' +
        (d.idx.status === 'done' ? '' : '<button type="button" class="btn btn--sm btn--primary" data-act="idx"' + (s === 'progress' ? ' disabled' : '') + '>' + (s === 'progress' ? 'Checking…' : 'Verify IDX connection') + '</button>') + '<p class="hint" style="margin:0">Filters are edited in cPanel, not here.</p>';
    } else if (k === 'seo') {
      var t = d.seo.title || (st.profile.name + ' | ' + st.business.market + ' Real Estate'), ds = d.seo.description, tl = t.length, dl = (ds || '').length;
      h = '<div class="fld"><label for="seoT">Site title <small>' + tl + '/60</small></label><input class="in" id="seoT" data-act="seo-t" maxlength="60" value="' + esc(t) + '"></div>' +
        '<div class="fld"><label for="seoD">Description <small>' + dl + '/160 · at least 50</small></label><textarea class="in" id="seoD" data-act="seo-d" maxlength="160" rows="3">' + esc(ds) + '</textarea>' + (ui.seoErr ? '<span class="err" role="alert">' + esc(ui.seoErr) + '</span>' : '') + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' + (AI ? '<button type="button" class="btn btn--sm btn--ai" data-act="seo-ai">' + I('sparkles') + 'Suggest description</button>' : '') + '<button type="button" class="btn btn--sm btn--primary" data-act="seo-save">Save</button></div>';
    } else if (k === 'analytics') {
      h = '<div class="fld"><label for="gtm">Google Tag Manager ID <small>Optional · GTM-XXXXXXX</small></label><div style="display:flex;gap:8px"><input class="in" id="gtm" data-act="gtm" value="' + esc(d.analytics.gtm) + '" placeholder="GTM-ABC1234" autocapitalize="characters"><button type="button" class="btn btn--sm" data-act="gtm-save">Save</button></div>' + (ui.gtmErr ? '<span class="err" role="alert">' + esc(ui.gtmErr) + '</span>' : '') + '</div>';
    }
    return h;
  };
  G.tasks = function (only) {
    var keys = only || L.SETUP_ORDER;
    return '<div class="tasks">' + keys.map(function (k) {
      var s = stOf(k), tg = ST_TAG[s] || ST_TAG.pending, open = ui.task === k;
      return '<div class="task" data-st="' + s + '" id="task-' + k + '"><button type="button" data-act="task" data-v="' + k + '" aria-expanded="' + open + '"><span class="task__st">' + (s === 'done' ? I('check') : s === 'error' ? I('alert') : '') + '</span><span class="task__t"><b>' + L.SETUP_LABEL[k] + '</b><small>' + esc(TASK_DESC[k]()) + '</small></span><span class="tag ' + (tg[1] ? 'tag--' + tg[1] : '') + '">' + tg[0] + '</span>' + I(open ? 'down' : 'chevron') + '</button>' + (open ? '<div class="task__body">' + G.task(k) + '</div>' : '') + '</div>';
    }).join('') + '</div>';
  };
  G.publish = function () {
    var bl = L.blockers(st), miss = L.missing(st), pub = st.publish;
    var h = '<div class="group"><h2>Before you publish</h2><ul class="checks">' +
      L.required(st).map(function (k) { var ok = stOf(k) === 'done'; return '<li><span class="' + (ok ? 'ok' : 'no') + '">' + I(ok ? 'check' : 'x') + '</span>' + L.SETUP_LABEL[k] + (ok ? '' : ' · required') + '</li>'; }).join('') +
      '<li><span class="' + (st.setup.domain.status === 'done' ? 'ok' : 'opt') + '">' + I(st.setup.domain.status === 'done' ? 'check' : 'dot') + '</span>Domain · ' + esc(st.setup.domain.status === 'done' ? st.setup.domain.name : 'optional, free address used') + '</li>' +
      miss.map(function (m) { return '<li><span class="opt">' + I('dot') + '</span>' + esc(m.label) + ' · can wait</li>'; }).join('') + '</ul></div>';
    if (ui.publishing) h += '<p class="thinking" role="status">' + esc(ui.publishing) + '</p>';
    else h += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn btn--blue" data-act="publish"' + (bl.length ? ' disabled aria-describedby="pubHint"' : '') + '>' + (pub.status === 'published' ? 'Publish changes' : 'Publish site') + '</button>' + (bl.length ? '<span class="hint" id="pubHint">Complete ' + bl.map(function (k) { return L.SETUP_LABEL[k]; }).join(', ') + ' first.</span>' : '<span class="hint">Your site goes live at ' + esc(L.siteUrl(st)) + ' (simulated)</span>') + '</div>';
    return h;
  };
  A.guide = function () {
    var n = L.nextTask(st), e = L.SETUP_ORDER.filter(function (k) { return stOf(k) === 'error'; })[0];
    if (e === 'domain') return ['Your domain isn\u2019t pointing to the site yet. Add the two DNS records shown, then check again, or use the free address and connect the domain after publishing.', 'domain', 'Show me'];
    if (!n) return L.blockers(st).length ? null : ['Everything required is ready. Review the checklist and publish when you are happy with the content.', null, null];
    return ({
      business: ['Your contact details need a fix before publishing.', 'business', 'Open'],
      domain: ['Next, decide on your web address. You can connect a domain you own, look for a new one, or publish on the free address first.', 'domain', 'Open domain'],
      ssl: ['Next, issue the security certificate so your site loads with HTTPS. It takes a moment.', 'ssl', 'Open'],
      idx: ['Your Search and listing pages need the IDX connection. Your cPanel filters are already set, it only needs a check.', 'idx', 'Open'],
      seo: ['Last required step: a title and a short description for Google. I can suggest one from your profile.', 'seo', 'Open']
    })[n];
  };

  /* ── Render principal ── */
  function topHtml() {
    var cur = st.step, ci = idx(cur);
    var steps = cur === 'dashboard' ? '' : '<ol class="steps" aria-label="Progress">' + STEPS.map(function (s, i) {
      var done = (MODEL==='wizard' ? i<ci || (st.publish.status==='published' && !st.publish.dirty) : A.stepDone(s[0]) && i !== ci), reach = i <= ci || st.visited[s[0]] || STEPS.slice(0, i).every(function (x) { return A.stepDone(x[0]); });
      return '<li class="' + (done ? 'is-done' : i === ci ? 'is-current' : '') + '"><button type="button" data-act="goto" data-v="' + s[0] + '"' + (reach && !ui.publishing ? '' : ' disabled') + (i === ci ? ' aria-current="step"' : '') + '><span class="n">' + (done ? MI('check') : i + 1) + '</span><span class="lbl">' + s[1] + '</span></button></li>';
    }).join('') + '</ol>';
    return '<header class="top"><div class="top__brand"><button type="button" class="btn btn--ghost wizard-back" '+(ui.publishing?'disabled ':'')+'data-act="header-back" aria-label="Go back" title="Go back">'+MI('chevron_left')+'</button><img src="assets/logo.svg" alt="IDXBoost"><span class="top__title">' + (cur === 'dashboard' ? 'Website' : 'Create your website') + '</span></div>' + steps +
      '<div class="top__right">' + (AI && cur !== 'dashboard' && MODEL === 'assisted' ? '<button type="button" class="btn btn--sm btn--ai" data-act="chat-open">' + I('chat') + '<span class="lbl">Continue in chat</span></button>' : '') + '</div></header>';
  }
  function footHtml(back, mid, next) {
    return '<footer class="foot">' + (back ? '<button type="button" class="btn" data-act="back">' + MI('chevron_left') + 'Back</button>' : '<span></span>') + '<span class="foot__mid">' + (mid || '') + '</span>' +
      '<button type="button" class="btn only-mobile" data-act="show-preview">' + I('eye') + 'Preview</button>' + (next || '') + '</footer>';
  }
  var VIEWS = {};
  VIEWS.business = function () {
    return '<div class="step"><div class="panel"><div><h1>Tell us about your business</h1><p class="lead">Your name, contact and IDX filters already come from cPanel. These answers decide the template, the voice and the pages we suggest.</p></div>' + G.business() + '</div>' + stageHtml({ note: 'Updates as you answer' }) + '</div>' +
      footHtml(false, 'About a minute', '<button type="button" class="btn btn--primary" data-act="next"' + (A.stepDone('business') ? '' : ' disabled') + '>Continue' + forwardIcon() + '</button>');
  };
  VIEWS.template = function () {
    var rec = AI ? A.recTemplate() : null;
    var h = '<div class="step--wide"><div class="wrap"><div class="headline"><div><h1>Choose a template</h1><p>Pick a layout you love. Your details stay with you if you change your mind.</p></div><div class="chips" role="group" aria-label="Filter templates">' + L.TEMPLATE_FILTERS.map(function (f) { return '<button type="button" class="chip" data-act="tpl-filter" data-v="' + f[0] + '" aria-pressed="' + (ui.tplFilter === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div></div>';
    if (rec) h += '<div class="ai-note" style="margin-bottom:16px">' + I('sparkles') + '<div><p><b>' + esc(L.byKey(L.TEMPLATES, rec[0]).name) + ' fits your business.</b> ' + esc(rec[1]) + '</p>' + (st.template !== rec[0] ? '<div class="ai-note__acts"><button type="button" class="link" data-act="tpl-pick" data-v="' + rec[0] + '">Use ' + esc(L.byKey(L.TEMPLATES, rec[0]).name) + '</button><button type="button" class="link" data-act="tpl-preview" data-v="' + rec[0] + '">Preview it</button></div>' : '') + '</div></div>';
    h += G.templates() + '</div></div>';
    return h + footHtml(idx('template') > 0, st.template ? esc(L.byKey(L.TEMPLATES, st.template).name) + ' selected' : 'Pick a template to continue', '<button type="button" class="btn btn--primary" data-act="next"' + (st.template ? '' : ' disabled') + '>Continue' + forwardIcon() + '</button>');
  };
  VIEWS.brand = function () {
    var h = '<div class="step"><div class="panel"><div><h1>Make it yours</h1><p class="lead">' + (AI ? 'Choose the personality of your brand. It sets the voice of your texts, the type and the photo direction.' : 'Your ' + esc(L.byKey(L.TEMPLATES, st.template).name) + ' template is ready to use. Keep its look or personalize the details.') + '</p></div>';
    if (AI) h += G.personality();
    if (AI && st.personality) { var rs = A.recStyle(), cs = st.style || L.byKey(L.TEMPLATES, st.template).style; if (rs !== cs) h += '<div class="ai-note">' + I('sparkles') + '<div><p>For a ' + esc(st.personality) + ' brand, <b>' + esc(L.byKey(L.STYLES, rs).name) + '</b> fits better than the template default.</p><div class="ai-note__acts"><button type="button" class="link" data-act="style" data-v="' + rs + '">Use ' + esc(L.byKey(L.STYLES, rs).name) + '</button></div></div></div>'; }
    h += G.styles() + G.identity() + '</div>' + stageHtml({ note: 'Live preview' }) + '</div>';
    return h + footHtml(true, esc(L.byKey(L.TEMPLATES, st.template).name + ' · ' + L.effectiveStyle(st).name), '<button type="button" class="btn btn--primary" data-act="next">Continue' + forwardIcon() + '</button>');
  };
  VIEWS.pages = function () {
    var rec = AI ? A.recPages() : null, diff = rec && Object.keys(rec).some(function (k) { return !!rec[k] !== !!st.pages[k]; });
    var h = '<div class="step"><div class="panel"><div><h1>Choose your pages</h1><p class="lead">Tap to include a page. Your menu updates instantly.</p></div>';
    if (diff) h += '<div class="ai-note">' + I('sparkles') + '<div><p>' + (rec.sold ? 'You work with sellers, so a Sold Properties page helps show results.' : 'For your goal, Home, About, Contact and your IDX search are enough to start.') + '</p><div class="ai-note__acts"><button type="button" class="link" data-act="pages-rec">Apply suggestion</button></div></div></div>';
    h += G.pages() + '</div>' + stageHtml({ note: 'Switch pages to preview them' }) + '</div>';
    var n = Object.keys(st.pages).filter(function (k) { return st.pages[k]; }).length;
    return h + footHtml(true, n + ' pages', '<button type="button" class="btn btn--primary" data-act="next">Continue' + forwardIcon() + '</button>');
  };
  VIEWS.details = function () {
    var h = '<div class="step"><div class="panel"><div><h1>Check your details</h1><p class="lead">Review the information already available in your profile. Changes apply to this website only.</p></div>' + G.details() + '</div>' + stageHtml({ note: 'Header, footer and contact update live' }) + '</div>';
    return h + footHtml(true, '', '<button type="button" class="btn btn--primary" data-act="next">' + (AI ? 'Write my texts' : 'Continue') + forwardIcon() + '</button>');
  };
  VIEWS.content = function () {
    var miss = L.missing(st);
    var h = '<div class="step"><div class="panel"><div><h1>Review your content</h1><p class="lead">' + (AI ? 'Your texts were written from your profile and brand voice. Edit any field, or use Help me write for alternatives.' : 'Your template includes starter content. Review what matters now and refine the rest later.') + '</p></div>';
    if (!AI && miss.length) h += '<p class="wizard-note">Review sample content before publishing. Optional sections can be completed later.</p>';
    if (AI && miss.length) h += '<div class="ai-note">' + I('sparkles') + '<div><p><b>Still sample:</b> ' + esc(miss.map(function (m) { return m.label.toLowerCase(); }).join('; ')) + '. You can publish now and add them later.</p>' + (miss.some(function (m) { return m.key === 'photo'; }) ? '<div class="ai-note__acts"><button type="button" class="link" data-act="goto" data-v="details">Add your photo</button></div>' : '') + '</div></div>';
    h += G.content() + '</div>' + stageHtml({ note: 'Click a section in the preview to edit it' }) + '</div>';
    return h + footHtml(true, '', '<button type="button" class="btn btn--primary" data-act="next">Continue to setup' + forwardIcon() + '</button>');
  };
  VIEWS.setup = function () {
    var g = AI ? A.guide() : null;
    var h = '<div class="step--wide"><div class="wrap" style="max-width:820px"><div class="headline"><div><h1>Set up your site</h1><p>Review the launch checklist. Complete required items and leave optional settings for later.</p></div></div>';
    if (g) h += '<div class="ai-note" style="margin-bottom:14px">' + I('sparkles') + '<div><p>' + esc(g[0]) + '</p>' + (g[1] ? '<div class="ai-note__acts"><button type="button" class="link" data-act="task" data-v="' + g[1] + '" data-force="1">' + esc(g[2]) + '</button></div>' : '') + '</div></div>';
    h += G.tasks() + '<div class="box" style="margin-top:18px;padding:16px">' + G.publish() + '</div></div></div>';
    return h + footHtml(true, st.publish.status === 'published' ? 'Published ' + new Date(st.publish.at).toLocaleString() : 'Draft · not published', st.publish.status === 'published' ? '<button type="button" class="btn btn--primary" data-act="goto" data-v="dashboard">Go to dashboard' + forwardIcon() + '</button>' : '');
  };
  VIEWS.dashboard = function () {
    var p = st.publish, site = L.buildSite(st), tab = ui.dash;
    var nav = [['overview', 'Overview', 'home'], ['content', 'Content', 'pencil'], ['pages', 'Pages', 'file'], ['settings', 'Settings', 'settings']];
    var h = '<div class="dash"><nav class="dash__nav" aria-label="Dashboard">' + nav.map(function (n) { return '<button type="button" data-act="dash" data-v="' + n[0] + '" aria-current="' + (tab === n[0]) + '">' + I(n[2]) + n[1] + '</button>'; }).join('') + '</nav><div class="dash__main">';
    var head = '<div class="headline"><div><h1>' + esc(st.profile.name) + '</h1><p>' + esc(L.siteUrl(st)) + ' · simulated</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="view/?m=' + MODEL + '" target="_blank" rel="noopener">' + I('external') + 'View live site</a>' + (p.dirty ? '<button type="button" class="btn btn--blue" data-act="publish">Publish changes</button>' : '') + '</div></div>';
    if (tab === 'overview') {
      h += head + (p.dirty ? '<div class="msgbox msgbox--warn" style="margin-bottom:14px">' + I('alert') + '<span>You have changes that are not live yet. Visitors still see the version published ' + esc(new Date(p.at).toLocaleString()) + '.</span></div>' : '') +
        '<div class="cards"><div class="card"><h3>Status</h3><div class="big">' + (p.dirty ? 'Published · draft changes' : 'Published') + '</div><span class="hint">Published ' + esc(new Date(p.at).toLocaleString()) + ' · ' + p.count + (p.count === 1 ? ' publish' : ' publishes') + '</span></div>' +
        '<div class="card"><h3>Address</h3><div class="big">' + esc(L.siteUrl(st).replace('https://', '')) + '</div><span class="hint">' + (st.setup.domain.status === 'done' ? 'Custom domain · HTTPS' : 'Free address · HTTPS') + '</span></div>' +
        '<div class="card"><h3>Site</h3><div class="big">' + esc(L.byKey(L.TEMPLATES, st.template).name + ' · ' + L.effectiveStyle(st).name) + '</div><span class="hint">' + site.pages.length + ' pages</span></div></div>' +
        '<div class="box" style="margin-top:16px;padding:16px"><h2 style="font-size:15px;margin-bottom:10px">Suggested next steps</h2><ul class="checks">' + L.missing(st).map(function (m) { return '<li><span class="opt">' + I('dot') + '</span>' + esc(m.label) + '</li>'; }).join('') + (st.setup.domain.status !== 'done' ? '<li><span class="opt">' + I('dot') + '</span>Connect your own domain</li>' : '') + (st.setup.analytics.status !== 'done' ? '<li><span class="opt">' + I('dot') + '</span>Add analytics (optional)</li>' : '') + '</ul></div>';
    } else if (tab === 'content') {
      h += '</div></div>';
      return '<div class="dash"><nav class="dash__nav" aria-label="Dashboard">' + nav.map(function (n) { return '<button type="button" data-act="dash" data-v="' + n[0] + '" aria-current="' + (tab === n[0]) + '">' + I(n[2]) + n[1] + '</button>'; }).join('') + '</nav><div class="step" style="height:calc(100vh - var(--bar))"><div class="panel"><div><h1>Content</h1><p class="lead">Edits are saved as a draft. Publish them when ready.</p>' + (p.dirty ? '<button type="button" class="btn btn--blue btn--sm" data-act="publish" style="margin-top:10px">Publish changes</button>' : '') + '</div>' + G.content() + '</div>' + stageHtml({ note: 'Draft' }) + '</div></div>';
    } else if (tab === 'pages') {
      h += head + '<div class="box"><table class="tbl"><thead><tr><th>Page</th><th>In menu</th><th>Source</th><th></th></tr></thead><tbody>' + site.pages.map(function (pg) { var inNav = site.navigation.some(function (n) { return n.page === pg.kind; }); return '<tr><td><b>' + esc(pg.title) + '</b></td><td>' + (inNav ? 'Yes' : 'No') + '</td><td>' + (pg.system ? 'IDX' : 'Template') + '</td><td><a class="link" href="view/?m=' + MODEL + '&p=' + pg.kind + '" target="_blank" rel="noopener">View</a></td></tr>'; }).join('') + '</tbody></table></div><div class="box" style="margin-top:16px;padding:16px">' + G.pages() + '</div>';
    } else {
      h += head + G.tasks() + '<div class="box" style="margin-top:16px;padding:16px">' + G.publish() + '</div>';
    }
    return h + '</div></div>';
  };

  A.draftContent = function (force) {
    var site = L.buildSite(st), keys = [['home', 'hero', 'headline'], ['home', 'hero', 'subheadline'], ['home', 'about-teaser', 'body'], ['about', 'about', 'body'], ['home', 'cta', 'title']];
    set(function (s) {
      keys.forEach(function (k) {
        var key = k.join(':'), pg = site.pages.filter(function (p) { return p.kind === k[0]; })[0];
        if (!pg || !pg.sections.some(function (x) { return (x.role === 'hero-agent' ? 'hero' : x.role) === k[1]; })) return;
        if (s.edits[key] != null && !s.aiDrafts[key] && !force) return;
        var o = L.suggest(s, k[1], k[2]); if (!o.length) return;
        s.edits[key] = o[0]; s.aiDrafts[key] = true;
      });
      s.aiDrafted = true;
    });
  };

  if(MODEL==='wizard'){
    var originalDetails=G.details, originalContent=G.content, originalPublish=publish;
    var nextArrow=forwardIcon();
    var styleOriginal=G.styles; G.styles=function(){return styleOriginal().replace(/<select class="in" id="mix-([^" ]+)" data-act="mix" data-k="[^"]+">([\s\S]*?)<\/select>/g,function(all,k,options){var cards='';options.replace(/<option value="([^"]+)"( selected)?>([^<]*)<\/option>/g,function(_,v,on,label){var visual=k==='palette'?'<span class="brand-swatches">'+L.PALETTES[v][1].map(function(color){return '<i style="background:'+color+'"></i>';}).join('')+'</span>':k==='font'?'<span class="brand-aa" style="font-family:'+esc(L.FONT_PACKS[v][1][0])+'">Aa</span>':'<span class="brand-button-sample">Explore</span>';cards+='<button type="button" class="brand-choice" data-wizard="mix" data-k="'+k+'" data-v="'+v+'" aria-pressed="'+!!on+'">'+visual+'<small>'+label+'</small></button>';});return '<div class="brand-choices">'+cards+'</div>';});};
    G.pages=function(){var ps=L.PAGES.filter(function(p){return !p.soon;});return '<div class="simple-pages">'+ps.map(function(p){return '<label class="simple-page"><input type="checkbox" data-act="page" data-v="'+esc(p.key)+'" '+(st.pages[p.key]?'checked ':'')+(p.required?'disabled ':'')+'><span>'+esc(p.name)+'</span>'+(p.required?'<small>Included</small>':'')+'<i aria-hidden="true"></i></label>';}).join('')+'</div><p class="hint">'+ps.filter(function(p){return st.pages[p.key];}).length+' pages included</p>';};
    G.details=function(){var p=st.profile,edit=ui.profileEdit||!profileValid(),raw=originalDetails(),cut=raw.indexOf('<div class="group"><h2>Already connected');if(cut>=0)raw=raw.slice(0,cut);raw=raw.replace(/<small>cPanel · [^<]*<\/small>/g,'').replace('<small>Not set in cPanel</small>','').replace('<small>Shown on Home, About and Contact. Initials are shown until you add one.</small>','');return '<div class="profile-review"><div class="profile-summary"><span class="profile-avatar" '+(p.photo?'style="background-image:url('+esc(p.photo)+')"':'')+'>'+(p.photo?'':esc((p.name||'').split(' ').map(function(x){return x[0]||'';}).slice(0,2).join('')))+'</span><div><strong>'+esc(p.name||'Your profile')+'</strong><small>Professional profile</small></div></div><div class="profile-contact">'+esc(p.email||'Email required')+'<br>'+esc(p.phone||'Phone required')+'</div><button class="btn" data-wizard="profile">'+(edit?'Hide details':'Edit details')+'</button></div><div class="profile-edit" '+(edit?'':'hidden')+'>'+raw+'</div>'+(!edit?'<label class="btn">'+I('upload')+(p.photo?'Change photo':'Add photo · Optional')+'<input type="file" accept="image/*" class="sr" data-act="photo-up"></label>':'');};
    G.content=function(opts){return originalContent(opts).replace(/<div class="ce__page"[\s\S]*?<\/div>/,'').replace(/<section class="ce__sec"[^>]*><header>[\s\S]*?<\/header><\/section>/g,'');};
    VIEWS.details=function(){return '<div class="step"><div class="panel"><div><h1>Is this you?</h1><p class="lead">Confirm your professional details.</p></div>'+G.details()+'</div>'+stageHtml()+'</div>'+footHtml(true,'','<button class="btn btn--primary" data-act="next">Continue'+nextArrow+'</button>');};
    VIEWS.content=function(){return '<div class="step"><div class="panel"><div><h1>Make it personal</h1><p class="lead">Edit a section or continue with the starter content.</p></div>'+G.content()+'</div>'+stageHtml()+'</div>'+footHtml(true,'','<button class="btn btn--primary" data-act="next">Continue'+nextArrow+'</button>');};
    VIEWS.setup=function(){var tab=ui.launchTab||'launch',site=L.buildSite(st);var tabs=['launch','domain','settings'].map(function(k){return '<button class="chip" data-wizard="tab" data-v="'+k+'" aria-pressed="'+(tab===k)+'">'+k[0].toUpperCase()+k.slice(1)+'</button>';}).join('');var body=tab==='domain'?G.tasks(['domain']):tab==='settings'?G.tasks(['seo','analytics','idx','ssl']):'<div class="launch-summary"><strong>'+esc(st.profile.name)+'</strong><small>'+site.pages.length+' pages · '+esc(L.byKey(L.TEMPLATES,st.template).name)+'</small><div class="launch-address">'+esc(L.siteUrl(st))+'</div><button class="link" data-wizard="tab" data-v="domain">Change address</button></div>'+(ui.publishing?'<p role="status">'+esc(ui.publishing)+'</p>':'<button class="btn btn--primary launch-button" data-wizard="publish">Publish website'+nextArrow+'</button>')+'<p class="hint">Demo publication. Infrastructure checks are simulated.</p>';return '<div class="step"><div class="panel"><div><h1>Launch your website</h1><p class="lead">Choose your address and publish when ready.</p></div><div class="launch-tabs">'+tabs+'</div>'+body+'</div>'+stageHtml()+'</div>'+footHtml(true,'Draft · Not published','');};
    document.addEventListener('click',function(e){var b=e.target.closest('[data-wizard]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(b.dataset.wizard==='section-tool'){ui.sectionTool=b.dataset.v;sectionPanel();return;}if(b.dataset.wizard==='section-close'){ui.sectionTool=null;sectionPanel();return;}if(b.dataset.wizard==='picker'||b.dataset.wizard==='picker-close'){var picker=$('#wizardPagePicker'),trigger=$('.page-toggle');if(!picker)return;picker.hidden=b.dataset.wizard==='picker-close'||!picker.hidden;trigger.setAttribute('aria-expanded',String(!picker.hidden));if(!picker.hidden){picker.querySelectorAll('.native-page-preview').forEach(function(n){n.querySelectorAll('[id],[data-sid]').forEach(function(x){x.removeAttribute('id');x.removeAttribute('data-sid');});n.firstElementChild.style.transform='scale('+(n.clientWidth/1100)+')';});}else trigger.focus();return;}if(b.dataset.wizard==='view-published'){ui.viewPublished=true;ui.launchTab='launch';render();return;}if(b.dataset.wizard==='mix'){set(function(s){s.mix=Object.assign({},s.mix||{}, {[b.dataset.k]:b.dataset.v});});render();return;}if(b.dataset.wizard==='profile'){ui.profileEdit=!ui.profileEdit;render();}if(b.dataset.wizard==='tab'){ui.launchTab=b.dataset.v;if(ui.launchTab==='domain')ui.task='domain';render();}if(b.dataset.wizard==='publish'){if(ui.publishing)return;if(!profileValid()){go('details');return;}ui.viewPublished=false;ui.publishing='Preparing your demo website…';render();setTimeout(function(){set(function(s){if(s.setup.seo.status!=='done')s.setup.seo={status:'done',title:(s.profile.name+' | Real Estate').slice(0,60),description:('Explore real estate listings and contact '+s.profile.name+' for information about buying and selling property.').slice(0,160)};s.setup.ssl={status:'done',for:L.siteUrl(s)};if(L.required(s).indexOf('idx')>=0)s.setup.idx={status:'done'};},{quiet:true});ui.publishing=null;originalPublish();if(L.blockers(st).length){ui.launchTab='settings';render();}},650);}},true);
  }
  document.addEventListener('pointerdown',function(e){var p=$('#wizardPagePicker');if(p&&!p.hidden&&!e.target.closest('.page-nav')){p.hidden=true;$('.page-toggle').setAttribute('aria-expanded','false');}});document.addEventListener('keydown',function(e){var p=$('#wizardPagePicker');if(e.key==='Escape'&&p&&!p.hidden){p.hidden=true;$('.page-toggle').setAttribute('aria-expanded','false');$('.page-toggle').focus();}});
  var lastPaintedStep=null;
  function render() {
    syncBusinessTask();
    if (A.customRender && A.customRender()) return;
    var v = st.step === 'dashboard' && st.publish.status !== 'published' ? 'setup' : st.step;
    if (!VIEWS[v]) v = STEPS[0][0];
    if(MODEL==='wizard' && ui.publishChecks && (ui.publishing||st.publish.status==='published')&&!ui.viewPublished){var done=ui.publishIndex>=ui.publishChecks.length;var root=document.getElementById('app');var screen=root.querySelector('.publish-screen');var markup='<main class="publish-screen" aria-live="polite"><div class="publish-card"><h1>'+(done?'Your demo website is published!':'Publishing your website')+'</h1><p>Simulated publication · '+ui.publishIndex+' of '+ui.publishChecks.length+' completed</p><progress max="'+ui.publishChecks.length+'" value="'+ui.publishIndex+'"></progress>'+ui.publishChecks.map(function(t,i){return '<div class="publish-check"><span class="'+(i<ui.publishIndex?'complete':i===ui.publishIndex?'running':'pending')+'">'+(i<ui.publishIndex?MI('check'):'')+'</span>'+esc(t)+'</div>';}).join('')+(done?'<button class="btn btn--primary" data-wizard="view-published">View website'+forwardIcon()+'</button>':'')+'</div></main>';if(screen){screen.outerHTML=markup;var top=root.querySelector('.top');if(done&&top)top.outerHTML=topHtml();}else root.innerHTML=topHtml()+markup;return;}
    document.getElementById('app').innerHTML = topHtml() + '<main class="app" id="main">' + VIEWS[v]() + '</main>';
    if (ui.preview) { var sp = $('.step'); if (sp) sp.classList.add('show-preview'); }
    var panel=$('.panel');if(panel){var intro=panel.firstElementChild;if(intro){intro.classList.add('editorial-intro');var kicker=document.createElement('div');kicker.className='editorial-kicker';kicker.textContent='STEP '+(idx(v)+1)+' OF '+STEPS.length+' · '+STEPS[idx(v)][1];intro.prepend(kicker);}}
    if(lastPaintedStep!==v){var main=$('#main');if(main){main.classList.add('wizard-arrival');if(idx(v)<idx(lastPaintedStep))main.classList.add('wizard-reverse');}var active=$('.steps .is-current .n');if(active&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&active.animate)active.animate([{transform:'scale(.85)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:280,easing:'ease-out'});lastPaintedStep=v;}
    paintPreview(); paintMinis(); renderAssist(); if(MODEL==='wizard')sectionPanel();
    if(MODEL==='wizard'){document.querySelectorAll('.ce__sec').forEach(function(el){var head=el.querySelector('header'),body=el.querySelector('.ce__body');if(!head||!body)return;body.hidden=ui.ceSec!==el.dataset.sec;head.setAttribute('tabindex','0');head.setAttribute('role','button');head.setAttribute('aria-expanded',String(!body.hidden));function toggle(){ui.ceSec=body.hidden?el.dataset.sec:null;body.hidden=!body.hidden;head.setAttribute('aria-expanded',String(!body.hidden));if(!body.hidden)focusSection(el.dataset.sec);}head.addEventListener('click',toggle);head.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}});});document.querySelectorAll('.foot [data-act="next"]').forEach(function(b){if(!b.querySelector('svg,span'))b.insertAdjacentHTML('beforeend',forwardIcon());});}
    if(MODEL==='wizard'){document.querySelectorAll('details>summary').forEach(function(el){if(!el.querySelector('.summary-icon'))el.insertAdjacentHTML('beforeend','<span class="summary-icon">'+MI('expand_more')+'</span>');});}
    if (A.afterRender) A.afterRender();
  }
  A.render = render;
  function refresh(full) { if (full) render(); else { paintPreview(); } }
  A.refresh = refresh;
  function go(step) {
    if (step !== 'dashboard' && idx(step) < 0) return;
    if (step === 'dashboard' && st.publish.status !== 'published') step = 'setup';
    ui.assist = null; ui.preview = false; ui.task = step === 'setup' ? (L.nextTask(st) || null) : ui.task; if(!ui.page)ui.page = 'home'; ui.focus = null;
    set(function (s) { s.step = step; s.visited[step] = true; }, { quiet: true });
    if (AI && step === 'content' && !st.aiDrafted) A.draftContent();
    render(); window.scrollTo(0, 0);
    var h = $('main h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  A.go = go;
  document.addEventListener('click',function(e){if(!e.target.closest('[data-act="header-back"]'))return;if(ui.publishing){e.preventDefault();e.stopImmediatePropagation();return;}e.preventDefault();e.stopImmediatePropagation();var n=idx(st.step);if(st.step==='dashboard')go('setup');else if(n>0)go(STEPS[n-1][0]);else window.location.href='./';},true);

  function publish() {
    if (L.blockers(st).length) { toast('Complete the required tasks first.'); return; }
    var phases = ['Validate website','Verify property integration','Configure domain','Provision hosting','Activate SSL','Deploy website','Verify published website'];
    var i = 0;
    (function step() {
      ui.publishing = phases[i]; ui.publishChecks=phases;ui.publishIndex=i; render();
      i++;
      if (i < phases.length) return setTimeout(step, 600);
      setTimeout(function () {
        ui.publishing = null;ui.publishIndex=phases.length;
        set(function (s) {
          var snap = L.clone(s); delete snap.publish; delete snap.chat;
          s.publish = { status: 'published', at: Date.now(), url: L.siteUrl(s), snapshot: snap, dirty: false, count: (s.publish.count || 0) + 1 };
        }, { quiet: true });
        if (A.onPublished) A.onPublished();
        if(MODEL==='wizard'){render();return;}ui.dash = 'overview'; go('dashboard'); toast('Your site is published (simulated).', ['View site', function () { window.open('view/?m=' + MODEL, '_blank'); }]);
      }, 650);
    })();
  }
  A.publish = publish;

  /* Simulaciones de setup */
  function runTask(k) {
    if (k === 'ssl') {
      set(function (s) { s.setup.ssl = { status: 'progress' }; }, { quiet: true }); refresh(true);
      setTimeout(function () { set(function (s) { s.setup.ssl = { status: 'done', for: L.siteUrl(s) }; }); ui.task = L.nextTask(st); refresh(true); toast('Certificate issued for ' + L.siteUrl(st).replace('https://', '') + '.'); }, 1100);
    } else if (k === 'idx') {
      set(function (s) { s.setup.idx = { status: 'progress' }; }, { quiet: true }); refresh(true);
      setTimeout(function () { set(function (s) { s.setup.idx = { status: 'done' }; }); ui.task = L.nextTask(st); refresh(true); toast('IDX connection verified.'); }, 900);
    }
  }
  A.runTask = runTask;
  function domainCheck() {
    var v = (($('#domIn') || {}).value || st.setup.domain.name || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!L.domainValid(v)) { set(function (s) { s.setup.domain.error = 'Enter a domain like janeriverahomes.com, without spaces.'; s.setup.domain.status = 'error'; s.setup.domain.name = v; }, { quiet: true }); refresh(true); return; }
    set(function (s) { s.setup.domain.name = v; s.setup.domain.status = 'progress'; s.setup.domain.error = null; }, { quiet: true }); refresh(true);
    setTimeout(function () {
      set(function (s) {
        var d = s.setup.domain; d.attempts = (d.attempts || 0) + 1;
        if (d.attempts < 2) { d.status = 'error'; d.error = 'We couldn\u2019t find the records for ' + v + ' yet. If you just added them, wait a few minutes and check again.'; }
        else { d.status = 'done'; d.error = null; if (s.setup.ssl.status === 'done') s.setup.ssl = { status: 'pending', note: 'Your address changed to ' + v + '. Issue the certificate again.' }; }
      });
      if (st.setup.domain.status === 'done') ui.task = L.nextTask(st);
      refresh(true);
    }, 1000);
  }
  function domainSearch() {
    var v = (($('#domQ') || {}).value || '').trim().toLowerCase();
    ui.domQ = v;
    if (!L.domainValid(v)) { ui.domRes = '<span class="err" role="alert">Enter a full name like janeriverahomes.com.</span>'; refresh(true); return; }
    var base = v.split('.')[0];
    if (L.TAKEN.indexOf(v) >= 0) {
      var alts = [base + 'realty.com', base + '-homes.com', base + '.realtor'].filter(function (x) { return L.TAKEN.indexOf(x) < 0; });
      ui.domRes = '<div class="msgbox msgbox--warn" role="status">' + I('alert') + '<span>' + esc(v) + ' is already registered.</span></div><div class="opt-rows">' + alts.map(function (a) { return '<div class="opt-row" style="cursor:default;justify-content:space-between;align-items:center"><b>' + esc(a) + '</b><button type="button" class="btn btn--sm" data-act="dom-reserve" data-v="' + a + '">Reserve</button></div>'; }).join('') + '</div>';
    } else ui.domRes = '<div class="msgbox msgbox--ok" role="status">' + I('check') + '<span>' + esc(v) + ' is available (simulated check).</span></div><button type="button" class="btn btn--sm btn--primary" data-act="dom-reserve" data-v="' + esc(v) + '" style="align-self:flex-start">Reserve for this site</button>';
    refresh(true);
  }

  /* ── Eventos delegados ── */
  function onClick(e) {
    var t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
    var a = t.getAttribute('data-act'), v = t.getAttribute('data-v');
    var H = {
      next: function () { var i = idx(st.step); if (st.step === 'details' && !profileValid()) { set(function (s) { s.visited.detailsTried = true; }, { quiet: true }); render(); var bad = $('[aria-invalid=true]'); if (bad) bad.focus(); return; } if (i < STEPS.length - 1) go(STEPS[i + 1][0]); },
      back: function () { if (st.step === 'dashboard') return; var i = idx(st.step); if (i > 0) go(STEPS[i - 1][0]); },
      goto: function () { go(v); },
      'biz-type': function () { set(function (s) { s.business.type = v; }); render(); },
      'biz-spec': function () { set(function (s) { var l = s.business.specialties, i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); }); render(); },
      'biz-aud': function () { set(function (s) { var l = s.business.audiences, i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); }); render(); },
      'tpl-filter': function () { ui.tplFilter = v; render(); },
      'tpl-pick': function () { var had = st.template; set(function (s) { s.template = v; if (!s.goal && MODEL === 'wizard') s.goal = null; s.style = null; s.mix = null; }); render(); toast(L.byKey(L.TEMPLATES, v).name + ' selected' + (had && had !== v ? '. Your details and edited texts were kept.' : '.')); },
      'tpl-preview': function () { openTplPreview(v); },
      pers: function () { set(function (s) { s.personality = v; s.style = null; s.mix = null; s.style = A.recStyle(); }); render(); },
      style: function () { set(function (s) { s.style = v; s.mix = null; }); render(); },
      'logo-rm': function () { set(function (s) { s.profile.logo = null; }); render(); },
      'photo-rm': function () { set(function (s) { s.profile.photo = null; }); render(); },
      'accent-reset': function () { set(function (s) { s.accent = null; }); render(); },
      'pages-rec': function () { set(function (s) { s.pages = A.recPages(); }); render(); },
      device: function () { ui.device = v; document.querySelectorAll('[data-act=device]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); var f = $('#frame'); if (f) f.setAttribute('data-device', v); },
      'show-preview': function () { ui.preview = true; var sp = $('.step'); if (sp) sp.classList.add('show-preview'); else toast('Preview is available on steps with a site preview.'); paintPreview(); },
      'hide-preview': function () { ui.preview = false; var sp = $('.step'); if (sp) sp.classList.remove('show-preview'); },
      'ce-page': function () { ui.page = v; ui.focus = null; render(); },
      img: function () { var k = t.getAttribute('data-key'); set(function (s) { s.images[k] = { kind: 'sample', index: +v }; }); render(); },
      'img-tab': function () { ui.imgTab[t.getAttribute('data-key')] = v; render(); },
      assist: function () { ui.ceSec = t.getAttribute('data-sec'); openAssist(t.getAttribute('data-sec'), t.getAttribute('data-role'), t.getAttribute('data-page')); },
      'assist-close': function () { ui.assist = null; renderAssist(); paintPreview(); },
      'assist-pick': function () { ui.assist.pick[t.getAttribute('data-f')] = +t.getAttribute('data-i'); renderAssist(); },
      'assist-regen': function () { var w = $('#asWords'); set(function (s) { s.business.words = w ? w.value.trim() : ''; }); ui.assist.loading = true; renderAssist(); setTimeout(genAssist, 500); },
      'assist-apply-ins': function () { var ins = ($('#asIns') || {}).value || ''; if (!ins.trim()) return; ui.assist.loading = true; renderAssist(); setTimeout(function () { genAssist(ins); }, 500); },
      'assist-accept': function () { var as = ui.assist; set(function (s) { Object.keys(as.pick).forEach(function (k) { s.edits[as.page + ':' + as.role + ':' + k] = as.options[k][as.pick[k]]; delete s.aiDrafts[as.page + ':' + as.role + ':' + k]; }); }); ui.assist = null; render(); focusSection(as.sec); toast('Text added. You can still edit it.'); },
      task: function () { ui.task = ui.task === v && !t.hasAttribute('data-force') ? null : v; render(); var el = $('#task-' + v); if (el) el.scrollIntoView({ block: 'nearest' }); },
      ssl: function () { runTask('ssl'); },
      idx: function () { runTask('idx'); },
      'dom-check': domainCheck,
      'dom-search': domainSearch,
      'dom-reserve': function () { set(function (s) { s.setup.domain = { status: 'done', mode: 'new', name: v, attempts: 0, error: null }; if (s.setup.ssl.status === 'done') s.setup.ssl = { status: 'pending', note: 'Your address changed to ' + v + '. Issue the certificate again.' }; }); ui.domRes = null; ui.task = L.nextTask(st); render(); },
      'seo-ai': function () { var c = L.context(st); var d = (c.team ? c.name + ' & Team' : c.name) + ' helps ' + c.aud + ' with ' + c.spec + ' in ' + c.market + '. Search homes for sale and get local advice.'; set(function (s) { s.setup.seo.description = d.slice(0, 160); }, { quiet: true }); ui.seoErr = null; render(); },
      'seo-save': function () { var tt = ($('#seoT') || {}).value.trim(), dd = ($('#seoD') || {}).value.trim(); if (tt.length < 10) { ui.seoErr = 'The title needs at least 10 characters.'; render(); return; } if (dd.length < 50) { ui.seoErr = 'Write a description of at least 50 characters.'; render(); $('#seoD').focus(); return; } ui.seoErr = null; set(function (s) { s.setup.seo = { status: 'done', title: tt, description: dd }; }); ui.task = L.nextTask(st); render(); },
      'gtm-save': function () { var g = (($('#gtm') || {}).value || '').trim().toUpperCase(); if (g && !/^GTM-[A-Z0-9]{4,10}$/.test(g)) { ui.gtmErr = 'Use the format GTM-ABC1234.'; render(); return; } ui.gtmErr = null; set(function (s) { s.setup.analytics = { status: g ? 'done' : 'optional', gtm: g }; }); render(); },
      publish: publish,
      dash: function () { ui.dash = v; ui.page = 'home'; render(); },
      'chat-open': function () { if (A.openChat) A.openChat(); }
    };
    if (H[a]) { e.preventDefault(); H[a](); }
  }
  function onInput(e) {
    var t = e.target, a = t.getAttribute('data-act'); if (!a) return;
    if (a === 'biz-market') { set(function (s) { s.business.market = t.value.trim(); }); paintPreview(); updateNext(); }
    else if (a === 'biz-words') { set(function (s) { s.business.words = t.value; }); }
    else if (a === 'prof') { var k = t.getAttribute('data-k'); set(function (s) { s.profile[k] = t.value; if (k === 'name') { var n = t.value.trim().split(/\s+/); s.profile.firstName = n[0] || ''; s.profile.lastName = n.slice(1).join(' '); s.profile.logoText = t.value.trim(); } }); paintPreview(); }
    else if (a === 'edit') { var key = t.getAttribute('data-key'); set(function (s) { s.edits[key] = t.value; delete s.aiDrafts[key]; }); var lab = t.parentNode.querySelector('label small'); if (lab) lab.textContent = t.value.length + '/' + t.getAttribute('maxlength'); paintPreview(); focusSection(t.getAttribute('data-sec')); }
    else if (a === 'accent-hex' && /^#[0-9a-f]{6}$/i.test(t.value)) { set(function (s) { s.accent = t.value; }); paintPreview(); }
    else if (a === 'accent') { set(function (s) { s.accent = t.value; }); paintPreview(); var hx = $('[data-act=accent-hex]'); if (hx) hx.value = t.value.toUpperCase(); }
    else if (a === 'dom-in') { st.setup.domain.name = t.value; }
    else if (a === 'dom-q') { ui.domQ = t.value; }
    else if (a === 'seo-t' || a === 'seo-d') { var sm = t.parentNode.querySelector('label small'); if (sm) sm.textContent = t.value.length + (a === 'seo-t' ? '/60' : '/160 · at least 50'); }
  }
  function onChange(e) {
    var t = e.target, a = t.getAttribute('data-act'); if (!a) return;
    if (a === 'goal') { set(function (s) { s.goal = t.value; }); render(); }
    else if (a === 'page') { var v = t.getAttribute('data-v'); set(function (s) { s.pages[v] = t.checked; }); render(); }
    else if (a === 'mix') { var k = t.getAttribute('data-k'); set(function (s) { var base = L.effectiveStyle(s); s.mix = { palette: base.palette, font: base.font, button: base.button }; s.mix[k] = t.value; }); render(); }
    else if (a === 'pv-page') { ui.page = t.value; ui.focus = null; if (st.step === 'content' || (st.step === 'dashboard' && ui.dash === 'content')) render(); else paintPreview(); }
    else if (a === 'prof') { if (st.visited.detailsTried) fieldError(t); }
    else if (a === 'biz-market') updateNext();
    else if (a === 'dmode') { set(function (s) { var d = s.setup.domain; d.mode = t.value; d.error = null; if (t.value === 'later') d.status = 'skipped'; else if (d.status === 'skipped' || d.status === 'done' && d.mode !== t.value) d.status = 'pending'; }, { quiet: true }); ui.domRes = null; if (t.value === 'later') ui.task = L.nextTask(st); render(); }
    else if (a === 'logo-up') readFile(t.files[0], 600, function (d) { set(function (s) { s.profile.logo = d; }); render(); });
    else if (a === 'photo-up') readFile(t.files[0], 700, function (d) { set(function (s) { s.profile.photo = d; }); render(); });
    else if (a === 'img-up') { var key = t.getAttribute('data-key'); readFile(t.files[0], 1400, function (d) { set(function (s) { s.images[key] = { kind: 'upload', src: d }; }); if (!store.save()) { set(function (s) { delete s.images[key]; }); toast('This photo is too large to keep in the browser. Try a smaller one.'); } render(); }); }
  }
  function fieldError(t) {
    var k = t.getAttribute('data-k'), e = A.profileErrors()[k], id = 'er-' + k, old = document.getElementById(id);
    if (e) { t.setAttribute('aria-invalid', 'true'); t.setAttribute('aria-describedby', id); if (old) old.textContent = e; else t.insertAdjacentHTML('afterend', '<span class="err" id="' + id + '">' + e + '</span>'); }
    else { t.removeAttribute('aria-invalid'); t.removeAttribute('aria-describedby'); if (old) old.remove(); }
  }
  function updateNext() { var b = $('[data-act=next]'); if (b && st.step === 'business') b.disabled = !A.stepDone('business'); }
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('click', function (e) {
    var nav = e.target.closest('#frame [data-nav]'); if (nav) { e.preventDefault(); ui.page = nav.getAttribute('data-nav'); var s = $('#pvPage'); if (s) s.value = ui.page; if (st.step === 'content') render(); else paintPreview(); return; }
    var sec = e.target.closest('#frame [data-sid]');
    if(sec && MODEL==='wizard' && st.step!=='dashboard' && st.step!=='template'){var id=sec.getAttribute('data-sid');ui.ceSec=id;ui.focus=id;ui.sectionTool=null;$('#frame').querySelectorAll('.is-focus,.wizard-selected').forEach(function(n){n.classList.remove('is-focus','wizard-selected');});sectionTools();sectionPanel();return;}
    if (sec && (st.step === 'content' || ui.dash === 'content' && st.step === 'dashboard')) { var id = sec.getAttribute('data-sid'), card = $('.ce__sec[data-sec="' + id + '"]'); ui.ceSec = id; document.querySelectorAll('.ce__sec.is-active').forEach(function (n) { n.classList.remove('is-active'); }); if (card) { card.classList.add('is-active'); var body=card.querySelector('.ce__body');if(body)body.hidden=false; card.scrollIntoView({ block: 'start', behavior: 'smooth' }); var f = card.querySelector('input,textarea'); if (f) f.focus({ preventScroll: true }); } focusSection(id); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (ui.assist) { ui.assist = null; renderAssist(); paintPreview(); } else if ($('.ovl')) $('.ovl').remove(); } });
  window.addEventListener('resize', function () { document.querySelectorAll('[data-mini]').forEach(function (m) { m.removeAttribute('data-done'); }); paintMinis(); });

  function openTplPreview(key) {
    var tmp = L.clone(st); tmp.template = key; tmp.style = null; tmp.mix = null; tmp.model = 'pv';
    if (!tmp.goal) tmp.goal = L.byKey(L.TEMPLATES, key).goal;
    var t = L.byKey(L.TEMPLATES, key), page = 'home', dev = 'desktop';
    var o = document.createElement('div'); o.className = 'ovl'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', t.name + ' preview');
    function paint() {
      var site = L.buildSite(tmp);
      o.innerHTML = '<div class="ovl__box"><div class="ovl__head"><h2>' + esc(t.name) + '</h2><span class="hint">' + esc(t.profile) + '</span><span style="flex:1"></span><div class="chips">' + site.pages.filter(function (p) { return !p.system; }).map(function (p) { return '<button type="button" class="chip" data-pv="' + p.kind + '" aria-pressed="' + (p.kind === page) + '">' + esc(p.title) + '</button>'; }).join('') + '</div><div class="seg" role="group" aria-label="Device">' + ['desktop', 'mobile'].map(function (d) { return '<button type="button" data-dv="' + d + '" aria-pressed="' + (dev === d) + '" aria-label="' + d + '">' + I(d) + '</button>'; }).join('') + '</div><button type="button" class="btn btn--sm btn--primary" data-use>' + (st.template === key ? 'Selected' : 'Use ' + esc(t.name)) + '</button><button type="button" class="btn btn--sm btn--ghost" data-x aria-label="Close preview">' + I('x') + '</button></div>' +
        '<div class="ovl__body"><div class="stage__scroll" style="background:#e9edf1"><div class="frame" data-device="' + dev + '">' + NS.renderSite(site, page, {}) + '</div></div></div></div>';
      L.decorate(o, st);
    }
    o.addEventListener('click', function (e) {
      var b;
      if (e.target === o || e.target.closest('[data-x]')) { o.remove(); return; }
      if ((b = e.target.closest('[data-pv]'))) { page = b.getAttribute('data-pv'); paint(); }
      else if ((b = e.target.closest('[data-dv]'))) { dev = b.getAttribute('data-dv'); paint(); }
      else if ((b = e.target.closest('[data-nav]'))) { e.preventDefault(); var k = b.getAttribute('data-nav'); if (['home', 'about', 'contact'].indexOf(k) >= 0) { page = k; paint(); } }
      else if (e.target.closest('[data-use]')) { o.remove(); set(function (s) { s.template = key; s.style = null; s.mix = null; }); render(); toast(t.name + ' selected.'); }
    });
    paint(); document.body.appendChild(o); o.querySelector('[data-x]').focus();
  }
  A.openTplPreview = openTplPreview;
  A.ui = ui;
  A.st = function () { return st; };

  A.renderNow = render;
  A.publishing = function () { return !!ui.publishing; };
  if (MODEL !== 'conversational') render();
})(window.IDXAI = window.IDXAI || {});
