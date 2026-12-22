/*
 * Render del sitio generado a partir de la configuración JSON. Estilos del SITIO (no del dashboard):
 * variables del Style Preset real (paleta, Color Schemes, fuentes, botones) y container queries
 * para que la vista previa responda al ancho del marco (desktop / tablet / mobile).
 */
(function (NS) {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  NS.esc = esc;

  function imgSrc(img) {
    if (!img) return NS.samplePhoto(0);
    if (img.kind === 'simulated') return NS.simulatedPhoto(img.index);
    return NS.samplePhoto(img.index);
  }
  NS.imgSrc = imgSrc;

  NS.accents = {blue:'#245AAA', green:'#12664E', plum:'#84305D', navy:'#233A57', bronze:'#885B27'};
  // Shared by the controls and renderer. Only bounded values reach inline CSS.
  NS.designFields = function(key) {
    var t=NS.PRESET_DATA[key];
    return {
      layout:[
        ['width','Page width',1200,840,1600,'--page-width'],
        ['spacing','Section spacing',t.section==='spacious'?112:84,24,144,'--sec-pad'],
        ['radius','Image corners',t.imageRadius,0,48,'--img-r'],
        ['align','Hero alignment','Default',['Default','Left','Center','Right'],'','--align']
      ],
      styles:[
        ['accent','Brand color',t.palette.accent,'color','','--c-accent'],
        ['heading','Heading font',t.heading.font,Object.keys(NS.PRESET_DATA).map(function(k){return NS.PRESET_DATA[k].heading.font;}),'','--f-head'],
        ['h1','Page titles',t.h1,28,100,'--h1'],
        ['h2','Section titles',t.h2,20,72,'--h2'],
        ['body','Body font',t.paragraph.font,Object.keys(NS.PRESET_DATA).map(function(k){return NS.PRESET_DATA[k].paragraph.font;}),'','--f-body'],
        ['text','Paragraphs',16,14,24,'--body-size'],
        ["buttons","Button corners",t.button.radius,0,64,'--btn-r']
      ]
    };
  };
  NS.designValue=function(f,x){
    if(f[3]==='color')return /^#[0-9a-f]{6}$/i.test(x)?x:null;
    if(Array.isArray(f[3]))return f[3].indexOf(x)>=0?x:null;
    return Number.isInteger(x)&&x>=f[3]&&x<=f[4]?x:null;
  };
  NS.designCSS=function(f,x){
    if(f[3]==='color')return x;
    if(f[0]==='align')return x==='Default'?'':x.toLowerCase();
    if(Array.isArray(f[3]))return "'"+x+"',system-ui,sans-serif";
    return x+'px';
  };
  NS.presetVars = function (key, accent, settings) {
    var p = NS.PRESET_DATA[key], v = [];
    Object.keys(p.palette).forEach(function (k) { v.push('--c-' + k + ':' + p.palette[k]); });
    if (Object.prototype.hasOwnProperty.call(NS.accents, accent)) v.push('--c-accent:' + NS.accents[accent]);
    v.push("--f-head:'" + p.heading.font + "',Georgia,serif", '--w-head:' + p.heading.weight, '--lh-head:' + p.heading.lineHeight);
    v.push("--f-body:'" + p.paragraph.font + "',system-ui,sans-serif", '--lh-body:' + p.paragraph.lineHeight);
    v.push("--f-label:'" + p.label.font + "',system-ui,sans-serif", '--w-label:' + p.label.weight, '--ls-label:' + p.label.ls + 'em');
    v.push('--h1:' + p.h1 + 'px', '--h2:' + p.h2 + 'px', '--btn-r:' + p.button.radius + 'px', '--img-r:' + p.imageRadius + 'px');
    v.push('--sec-pad:' + (p.section === 'spacious' ? 112 : 84) + 'px');
    if(settings){
      var fields=NS.designFields(key);
      Object.keys(fields).forEach(function(group){
        fields[group].forEach(function(f){
          var x=NS.designValue(f,f[0]==='accent'?accent:(settings[group]||{})[f[0]]);
          if(x!==null && NS.designCSS(f,x))v.push(f[5]+':'+NS.designCSS(f,x));
        });
      });
    }
    return v.join(';');
  };
  var DARK_SWAP = { lightest: 'darkest', light: 'dark', dark: 'light', darkest: 'lightest', accent: 'accent' };
  /* Presets con página oscura (Nocturno: page.colorScheme = darkest) invierten los schemes claros de las secciones. */
  function mapScheme(key, scheme) { return NS.PRESET_DATA[key].page.colorScheme === 'darkest' ? DARK_SWAP[scheme] : scheme; }
  NS.mapScheme = mapScheme;
  function schemeVars(key, scheme, raw) {
    if (!raw) scheme = mapScheme(key, scheme);
    var cs = NS.PRESET_DATA[key].colorSchemes[scheme];
    return '--bg:var(--c-' + scheme + ');--fg:var(--c-' + cs.body + ');--hd:var(--c-' + cs.heading + ');--btn:var(--c-' + cs.button + ');--btn-t:var(--c-' + cs.buttonText + ');--lnk:var(--c-' + cs.link + ');--bd:var(--c-' + cs.border + ');--sf:var(--c-' + cs.surface + ')';
  }

  function btn(label, kind, preset) {
    var fill = NS.PRESET_DATA[preset].button.fill;
    return '<span class="s-btn ' + (kind === 'secondary' ? 's-btn--ghost' : (fill === 'outline' ? 's-btn--outline' : '')) + '">' + esc(label) + '</span>';
  }
  function editable(field, text, tag, cls) {
    return '<' + tag + ' class="' + (cls || '') + '" data-field="' + field + '">' + esc(text) + '</' + tag + '>';
  }

  function card(h, i, sold, preset) {
    var monthly = sold && i % 4 === 3;
    var price = monthly ? '$' + Math.round(h.price / 180).toLocaleString('en-US') + '/mo' : NS.money(h.price);
    return '<article class="s-card" data-prop="' + i + '"><div class="s-card__ph"><img alt="" src="' + NS.samplePhoto(NS.HOME_SCENE[i % 8]) + '">' +
      '<span class="s-card__tag">' + (sold ? (monthly ? 'Rented' : 'Sold') : (i % 3 === 0 ? 'New listing' : 'For sale')) + '</span><span class="s-sample">Sample</span></div>' +
      '<div class="s-card__b"><strong class="s-card__pr">' + price + (h.oldPrice && !sold ? ' <small>\u2193 ' + Math.round((h.oldPrice - h.price) / h.oldPrice * 100) + '%</small>' : '') + '</strong>' +
      '<span class="s-card__meta">' + (h.beds ? h.beds + ' bd' : 'Studio') + ' \u00b7 ' + h.baths + ' ba \u00b7 ' + h.sqft.toLocaleString('en-US') + ' sqft</span>' +
      '<span class="s-card__ad">' + esc(h.street) + ', ' + esc(h.city) + '</span></div></article>';
  }

  var R = {};
  R.hero = R['hero-agent'] = function (s, site, preset) {
    var c = s.content, agent = s.role === 'hero-agent';
    if (c.featured != null) return featuredHero(c, site, preset, s.styles.align);
    return '<div class="s-hero ' + (agent ? 's-hero--agent' : 's-hero--image') + ' s-al-' + s.styles.align + '">' +
      (agent ? '' : '<span class="s-hero__bg" role="img" aria-label="Hero image" style="background-image:url(&quot;' + imgSrc(c.image) + '&quot;)"></span>') +
      '<div class="s-wrap s-hero__in"><div class="s-hero__txt">' +
      editable('eyebrow', c.eyebrow, 'span', 's-label') + editable('headline', c.headline, 'h1', 's-h1') + editable('subheadline', c.subheadline, 'p', 's-lead') +
      (c.search ? qs('sale', 'Enter an address, city, zip code or MLS number', '+ Advanced search options') : '<div class="s-actions">' + btn(c.ctaLabel, 'primary', preset) + '</div>') +
      '</div>' + (agent ? '<figure class="s-hero__fig"><img alt="" src="' + (site.profile.photoUrl ? esc(site.profile.photoUrl) : imgSrc(c.image)) + '"><figcaption>' + agentChip(site) + '</figcaption></figure>' : '') + '</div></div>';
  };
  function propFacts(h) { return (h.beds ? h.beds + ' bd' : 'Studio') + ' \u00b7 ' + h.baths + ' ba \u00b7 ' + h.sqft.toLocaleString('en-US') + ' sqft'; }
  function featuredHero(c, site, preset, align) {
    var i = c.featured, h = NS.HOMES[i];
    return '<div class="s-hero s-hero--image s-hero--featured s-al-left"><span class="s-hero__bg" role="img" aria-label="Featured property image" style="background-image:url(&quot;' + NS.samplePhoto(NS.HOME_SCENE[i]) + '&quot;)"></span>' +
      '<div class="s-wrap s-hero__in"><div class="s-hero__txt">' + editable('eyebrow', c.featuredEyebrow || 'Just listed', 'span', 's-label') +
      '<h1 class="s-h1" data-field="headline">' + esc(h.street) + '</h1><p class="s-lead" data-field="subheadline">' + esc(h.city) + ' \u00b7 ' + esc(h.type) + '</p>' +
      '<div class="s-feat"><strong>' + NS.money(h.price) + '</strong><span>' + propFacts(h) + '</span><span class="s-sample s-sample--inline">Sample</span></div>' +
      '<div class="s-actions">' + btn(c.featuredCta || 'Schedule a showing', 'primary', preset) + '</div></div></div></div>';
  }
  function initials(p) { return (p.firstName || p.name || '?').charAt(0) + (p.lastName || '').charAt(0); }
  function portrait(p, cls) {
    return '<div class="s-portrait' + (cls ? ' ' + cls : '') + (p.photoUrl ? ' s-portrait--photo' : '') + '" aria-hidden="true">' + (p.photoUrl ? '<img alt="" src="' + esc(p.photoUrl) + '">' : '<span>' + esc(initials(p)) + '</span>') + '</div>';
  }
  function brandLine(site) { return site.brokerage ? site.brokerage.name : 'Real Estate'; }
  function agentChip(site) {
    var p = site.profile;
    return '<span class="s-avatar" aria-hidden="true">' + (p.photoUrl ? '<img alt="" src="' + esc(p.photoUrl) + '">' : esc(initials(p))) + '</span><span><strong>' + esc(p.name) + '</strong><small>' + esc(p.phone) + '</small></span>';
  }
  function qs(mode, ph, adv) {
    return '<div class="s-qs"><div class="s-qs__modes"><span class="' + (mode === 'sale' ? 'on' : '') + '">For Sale</span><span class="' + (mode === 'rent' ? 'on' : '') + '">For Rent</span></div>' +
      '<div class="s-qs__box"><span class="s-qs__in">' + esc(ph) + '</span><span class="s-qs__go" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span></div>' +
      (adv ? '<span class="s-qs__adv">' + esc(adv) + '</span>' : '') + '</div>';
  }
  R['property-search'] = function (s) {
    var c = s.content;
    return '<div class="s-wrap s-center">' + editable('title', c.title, 'h2', 's-h2') + editable('subtitle', c.subtitle, 'p', 's-lead') + qs(c.defaultMode, c.placeholder, c.advancedLabel) + '</div>';
  };
  R.listings = function (s, site, preset) {
    var c = s.content, st = s.styles, sold = c.source === 'sold', src = !sold && site.listingSource && site.listingSource.homes && site.listingSource.homes.length ? site.listingSource : null;
    var pool = src ? src.homes : NS.homesFor(sold ? null : c.filter), n = src ? Math.min(c.pageSize, pool.length) : c.pageSize, cards = '';
    for (var i = 0; i < n; i++) { var hi = pool[i % pool.length]; cards += card(NS.HOMES[hi], hi, sold, preset); }
    return '<div class="s-wrap"><div class="s-head">' + editable('title', c.title, 'h2', 's-h2') +
      (c.showCount ? '<span class="s-count">' + (src ? n + ' of ' + pool.length + ' demo properties' : n + ' sample properties') + '</span>' : '') + '</div>' +
      '<div class="s-grid s-grid--' + c.layout + '" style="--cols:' + st.columns.desktop + ';--gap:' + st.gap + 'px">' + cards + '</div>' +
      (c.viewAll ? '<div class="s-actions s-actions--c">' + btn(c.viewAll.label, 'secondary', preset) + '</div>' : '') +
      '<p class="s-note">' + (src ? esc(src.label) + ' · ' + esc(src.detail) + '. Demo MLS data in this prototype.' : 'Sample properties for preview. No MLS feed is connected in this prototype.') + '</p></div>';
  };
  R.neighborhoods = function (s) {
    var c = s.content;
    return '<div class="s-wrap">' + editable('title', c.title, 'h2', 's-h2') + '<div class="s-nb">' + c.items.map(function (it) {
      return '<div class="s-nb__i"><img alt="" src="' + imgSrc(it.image) + '"><span>' + esc(it.name) + '</span></div>';
    }).join('') + '</div></div>';
  };
  R['about-teaser'] = function (s, site, preset) {
    var c = s.content, p = site.profile;
    return '<div class="s-wrap s-split">' + portrait(p) + '<div>' +
      editable('title', c.title, 'h2', 's-h2') + editable('body', c.body, 'p', 's-body') + '<div class="s-actions">' + btn(c.ctaLabel, 'secondary', preset) + '</div></div></div>';
  };
  R.about = function (s, site) {
    var c = s.content, p = site.profile;
    return '<div class="s-wrap s-split s-split--r"><div>' + editable('title', c.title, 'h2', 's-h2') +
      c.body.split('\n\n').map(function (para, i) { return '<p class="s-body" data-field="body"' + (i ? ' data-part="' + i + '"' : '') + '>' + esc(para) + '</p>'; }).join('') +
      '<ul class="s-facts"><li><span>Office</span>' + esc(p.office) + '</li><li><span>Phone</span>' + esc(p.phone) + '</li></ul></div>' +
      portrait(p, 's-portrait--lg') + '</div>';
  };
  R.stats = function (s) {
    var c = s.content;
    return '<div class="s-wrap">' + editable('title', c.title, 'h2', 's-h2 s-h2--sm') + '<div class="s-stats">' + c.items.map(function (it) {
      return '<div><strong>' + esc(it.value) + '</strong><span class="s-label">' + esc(it.label) + '</span></div>';
    }).join('') + '</div></div>';
  };
  R.testimonials = function (s) {
    var c = s.content;
    return '<div class="s-wrap">' + editable('title', c.title, 'h2', 's-h2') + '<div class="s-quotes">' + c.items.map(function (it) {
      return '<blockquote><p>\u201c' + esc(it.quote) + '\u201d</p><cite>' + esc(it.author) + (c.sample ? ' <span class="s-sample s-sample--inline">Sample review</span>' : '') + '</cite></blockquote>';
    }).join('') + '</div></div>';
  };
  R['home-valuation'] = function (s, site, preset) {
    var c = s.content;
    return '<div class="s-wrap s-split s-split--form"><div>' + editable('title', c.title, 'h2', 's-h2') + editable('body', c.body, 'p', 's-lead') + '</div>' +
      '<div class="s-form"><span class="s-field">Property address</span><span class="s-field">Email</span>' + btn(c.ctaLabel, 'primary', preset) + '</div></div>';
  };
  R.cta = function (s, site, preset) {
    var c = s.content;
    return '<div class="s-wrap s-center s-cta">' + editable('title', c.title, 'h2', 's-h2') + editable('body', c.body, 'p', 's-lead') + '<div class="s-actions s-actions--c">' + btn(c.ctaLabel, 'primary', preset) + '</div></div>';
  };
  R['page-header'] = function (s) {
    var c = s.content;
    return '<div class="s-wrap s-ph">' + editable('title', c.title, 'h1', 's-h1 s-h1--page') + editable('subtitle', c.subtitle, 'p', 's-lead') + '</div>';
  };
  R['contact-form'] = function (s, site, preset) {
    var c = s.content;
    return '<div class="s-wrap s-narrow">' + editable('title', c.title, 'h2', 's-h2') + '<div class="s-form s-form--wide"><span class="s-field">Name</span><span class="s-field">Email</span><span class="s-field">Phone</span><span class="s-field s-field--area">Message</span>' + btn(c.ctaLabel, 'primary', preset) + '</div></div>';
  };
  R['contact-info'] = function (s, site) {
    var p = site.profile;
    return '<div class="s-wrap s-ci">' + portrait(p) + '<div><h3 class="s-h3">' + esc(p.name) + '</h3><p class="s-body">' + esc(site.brokerage ? site.brokerage.name + ' · ' + p.office : p.office) + '</p><p class="s-body"><a>' + esc(p.phone) + '</a> \u00b7 <a>' + esc(p.email) + '</a></p></div></div>';
  };
  R.faqs = function (s) {
    var c = s.content;
    return '<div class="s-wrap s-narrow">' + editable('title', c.title, 'h2', 's-h2') + c.items.map(function (it) { return '<details class="s-faq"><summary>' + esc(it.q) + '</summary><p>' + esc(it.a) + '</p></details>'; }).join('') + '</div>';
  };
  R.developments = function (s, site, preset) {
    var c = s.content;
    return '<div class="s-wrap s-split s-dev"><figure class="s-dev__fig"><img alt="" src="' + imgSrc(c.image) + '"></figure><div>' +
      editable('eyebrow', c.eyebrow, 'span', 's-label') + editable('title', c.title, 'h2', 's-h2') + editable('body', c.body, 'p', 's-lead') +
      '<ul class="s-dev__list">' + (c.features || []).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
      '<div class="s-actions">' + btn(c.ctaLabel, 'primary', preset) + '</div></div></div>';
  };
  R.featured = function (s, site, preset) {
    var i = s.content.index, h = NS.HOMES[i];
    return '<div class="s-wrap s-split s-fp"><figure class="s-dev__fig"><img alt="" src="' + NS.samplePhoto(NS.HOME_SCENE[i]) + '"></figure><div>' +
      editable('eyebrow', s.content.eyebrow, 'span', 's-label') + '<h2 class="s-h2">' + esc(h.street) + '</h2><p class="s-lead">' + esc(h.city) + ' \u00b7 ' + esc(h.type) + '</p>' +
      '<div class="s-feat"><strong>' + NS.money(h.price) + '</strong><span>' + propFacts(h) + '</span><span class="s-sample s-sample--inline">Sample</span></div>' +
      '<div class="s-actions">' + btn(s.content.ctaLabel, 'primary', preset) + '</div></div></div>';
  };
  R.campaign = function (s, site, preset) {
    var c = s.content, h = NS.HOMES[c.index];
    return '<div class="s-hero s-hero--image s-al-left"><span class="s-hero__bg" role="img" aria-label="Campaign image" style="background-image:url(&quot;' + NS.samplePhoto(NS.HOME_SCENE[c.index]) + '&quot;)"></span>' +
      '<div class="s-wrap s-hero__in"><div class="s-hero__txt">' + editable('eyebrow', c.eyebrow, 'span', 's-label') + editable('title', c.title, 'h1', 's-h1') +
      (c.when ? '<p class="s-when" data-field="when">' + esc(c.when) + '</p>' : '') + editable('subtitle', c.subtitle, 'p', 's-lead') +
      '<div class="s-feat"><strong>' + esc(h.street) + '</strong><span>' + NS.money(h.price) + ' \u00b7 ' + propFacts(h) + '</span><span class="s-sample s-sample--inline">Sample</span></div>' +
      '<div class="s-actions">' + btn(c.ctaLabel, 'primary', preset) + '</div></div></div></div>';
  };
  R.mortgage = function (s, site, preset) {
    var c = s.content, P = c.price * (1 - c.downPct / 100), r = c.ratePct / 1200, n = c.termYears * 12;
    var pay = Math.round(P * r / (1 - Math.pow(1 + r, -n)) + c.taxesMonthly + c.hoaMonthly);
    return '<div class="s-wrap s-split s-split--form"><div>' + editable('title', c.title, 'h2', 's-h2') + '<p class="s-lead">Estimate a monthly payment.</p></div><div class="s-form s-mc">' +
      '<span class="s-field"><small>Home price</small>' + NS.money(c.price) + '</span><span class="s-field"><small>Down payment</small>' + c.downPct + '%</span><span class="s-field"><small>Interest rate</small>' + c.ratePct + '%</span><span class="s-field"><small>Term</small>' + c.termYears + ' years</span>' +
      '<div class="s-mc__r"><small>Estimated monthly payment</small><strong>' + NS.money(pay) + '</strong></div></div></div>';
  };
  R['map-search'] = function (s) {
    var cards = ''; for (var i = 0; i < 6; i++) cards += card(NS.HOMES[i], i, false);
    var pins = NS.HOMES.map(function (h, i) { return '<span class="s-pin" style="left:' + (12 + (i * 37) % 76) + '%;top:' + (14 + (i * 23) % 70) + '%">' + (h.price >= 1e6 ? '$' + (h.price / 1e6).toFixed(1) + 'M' : '$' + Math.round(h.price / 1e3) + 'K') + '</span>'; }).join('');
    return '<div class="s-ms"><div class="s-ms__bar">' + qs('sale', 'Enter an address, city, zip code or MLS number') + '<span class="s-chip">Price</span><span class="s-chip">Beds</span><span class="s-chip">Type</span></div>' +
      '<div class="s-ms__body"><div class="s-ms__list"><div class="s-grid s-grid--grid" style="--cols:2;--gap:12px">' + cards + '</div></div><div class="s-ms__map" role="img" aria-label="Sample map">' + pins + '<span class="s-sample">Sample map</span></div></div></div>';
  };
  R['property-detail'] = function (s, site, preset) {
    var i = s.content.index, h = NS.HOMES[i];
    return '<div class="s-wrap"><div class="s-pd"><div class="s-pd__g"><img alt="" src="' + NS.samplePhoto(i) + '"><img alt="" src="' + NS.samplePhoto(i + 2) + '"><img alt="" src="' + NS.samplePhoto(i + 4) + '"></div>' +
      '<div class="s-pd__i"><span class="s-sample s-sample--inline">Sample property</span><h1 class="s-h1 s-h1--page">' + NS.money(h.price) + '</h1><p class="s-lead">' + esc(h.street) + ', ' + esc(h.city) + ', FL ' + h.zip + '</p>' +
      '<p class="s-body">' + (h.beds ? h.beds + ' beds' : 'Studio') + ' \u00b7 ' + h.baths + ' baths \u00b7 ' + h.sqft.toLocaleString('en-US') + ' sqft \u00b7 ' + esc(h.type) + '</p>' +
      '<div class="s-form">' + agentChip(site) + btn('Request info', 'primary', preset) + '</div></div></div></div>';
  };

  function header(site, preset, page) {
    var p = site.profile;
    return '<header class="s-hdr" style="' + schemeVars(preset, 'lightest') + '" data-sid="__header" data-role="navigation" tabindex="-1">' +
      '<div class="s-top" style="' + schemeVars(preset, 'darkest') + '"><div class="s-wrap s-top__in"><span>' + esc(p.phone) + '</span><span>' + esc(p.email) + '</span><span class="s-top__login">Login</span></div></div>' +
      '<div class="s-wrap s-nav"><span class="s-logo">' + esc(p.name) + '<small>' + esc(brandLine(site)) + '</small></span><nav class="s-nav__links" aria-label="Site preview navigation">' +
      site.navigation.filter(function (n) { return n.visible; }).map(function (n) {
        return '<a role="link" tabindex="0" data-nav="' + n.page + '" class="' + (n.page === page ? 'on' : '') + '">' + esc(n.label) + '</a>';
      }).join('') + '</nav><button type="button" class="s-burger" aria-expanded="false" aria-label="Menu"><i></i><i></i><i></i></button></div></header>';
  }
  function footer(site, preset) {
    var p = site.profile;
    return '<footer class="s-ftr" style="' + schemeVars(preset, 'darkest') + '"><div class="s-wrap s-ftr__cols"><div><span class="s-logo">' + esc(p.name) + '<small>' + esc(brandLine(site)) + '</small></span><p>' + esc(p.office) + '</p></div>' +
      '<div><span class="s-label">Explore</span>' + site.navigation.filter(function (n) { return n.visible; }).slice(0, 4).map(function (n) { return '<p>' + esc(n.label) + '</p>'; }).join('') + '</div>' +
      '<div><span class="s-label">Contact</span><p>' + esc(p.phone) + '</p><p>' + esc(p.email) + '</p></div></div>' +
      '<div class="s-wrap s-legal">\u00a9 2026 ' + esc(p.name) + (site.brokerage ? ' · ' + esc(site.brokerage.name) : '') + '. Listing information is demo data for this preview and is not MLS data.</div></footer>';
  }

  NS.renderSite = function (site, pageKind, opts) {
    opts = opts || {};
    var preset = site.meta.stylePreset, page;
    if (pageKind === 'property') page = { kind: 'property', sections: [{ id: '__prop', role: 'property-detail', content: { index: opts.prop || 0 }, styles: { scheme: 'lightest' } }] };
    else page = site.pages.filter(function (p) { return p.kind === pageKind; })[0] || site.pages[0];
    var body = page.sections.filter(function (s) { return !s.hidden; }).map(function (s) {
      var r = R[s.role]; if (!r) return '';
      var cls = s.role === 'campaign' ? 'hero' : s.role;
      return '<section class="s-sec s-sec--' + cls + (opts.selected === s.id ? ' is-selected' : '') + (opts.refining === s.id ? ' is-refining' : '') + '" style="' + schemeVars(preset, s.styles.scheme || 'lightest') + '" data-sid="' + s.id + '" data-role="' + s.role + '" tabindex="-1" aria-label="' + esc(NS.roleLabel(s.role)) + ' section">' + r(s, site, preset) + '</section>';
    }).join('');
    return '<div class="site" data-layout="' + (NS.PRESET_META[site.settings.layoutPreset] || NS.PRESET_META[preset]).layout + '" data-preset="' + preset + '" style="' + NS.presetVars(preset, site.settings.accent, site.settings) + ';' + schemeVars(preset, NS.PRESET_DATA[preset].page.colorScheme, true) + '">' + header(site, preset, page.kind) + '<div class="s-main">' + body + '</div>' + footer(site, preset) + '</div>';
  };

  NS.roleLabel = function (role) {
    return ({ hero: 'Hero', 'hero-agent': 'Hero', listings: 'Listings', 'property-search': 'Quick Search', neighborhoods: 'Neighborhoods', 'about-teaser': 'Agent profile', about: 'Agent profile', stats: 'Stats', testimonials: 'Testimonials', 'home-valuation': 'Home valuation form', cta: 'Call to action', 'page-header': 'Page header', 'contact-form': 'Contact form', 'contact-info': 'Agent contact', faqs: 'FAQs', mortgage: 'Mortgage Calculator', 'map-search': 'Map Search', developments: 'New development', featured: 'Featured property', campaign: 'Campaign hero', 'property-detail': 'Property Detail', navigation: 'Navigation' })[role] || role;
  };
})(window.IDXAI = window.IDXAI || {});
