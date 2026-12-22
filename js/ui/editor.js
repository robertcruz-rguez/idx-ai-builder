/*
 * Editor contextual: barra sobre la sección elegida + paneles temporales (popovers). Sin inspector permanente.
 * Cada cambio es una operación validada del Store (deshacer/rehacer).
 */
(function (NS) {
  var esc = function (s) { return NS.esc(s); };
  var I = function (n) { return NS.icon(n); };

  var TEXT_FIELDS = {
    hero: [['eyebrow', 'Eyebrow', 80], ['headline', 'Headline', 90], ['subheadline', 'Subheadline', 220], ['ctaLabel', 'Button label', 32]],
    'about-teaser': [['title', 'Title', 80], ['body', 'Text', 600], ['ctaLabel', 'Button label', 32]],
    about: [['title', 'Title', 80], ['body', 'Text', 600]],
    cta: [['title', 'Title', 90], ['body', 'Text', 220], ['ctaLabel', 'Button label', 32]],
    'home-valuation': [['title', 'Title', 90], ['body', 'Text', 220], ['ctaLabel', 'Button label', 32]],
    'property-search': [['title', 'Title', 90], ['subtitle', 'Subtitle', 160], ['advancedLabel', 'Advanced search link', 40]],
    'page-header': [['title', 'Title', 80], ['subtitle', 'Subtitle', 160]],
    'contact-form': [['title', 'Title', 80], ['ctaLabel', 'Button label', 32]],
    neighborhoods: [['title', 'Title', 80]], testimonials: [['title', 'Title', 80]], stats: [['title', 'Title', 80]], faqs: [['title', 'Title', 80]],
    mortgage: [['title', 'Title', 80]], listings: [['title', 'Title', 80]]
  };
  TEXT_FIELDS['hero-agent'] = TEXT_FIELDS.hero;
  TEXT_FIELDS.campaign = [['eyebrow', 'Eyebrow', 60], ['title', 'Title', 90], ['when', 'Date and time', 60], ['subtitle', 'Text', 220], ['ctaLabel', 'Button label', 32]];
  TEXT_FIELDS.developments = [['eyebrow', 'Eyebrow', 60], ['title', 'Development name', 80], ['body', 'Text', 400], ['ctaLabel', 'Button label', 32]];
  NS.TEXT_FIELDS = TEXT_FIELDS;

  NS.toolbarFor = function (sec) {
    var r = sec.role, b = [];
    function btn(k, icon, label) { b.push('<button type="button" data-tool="' + k + '" aria-label="' + label + '" title="' + label + '" aria-haspopup="dialog" aria-expanded="false">' + I(icon) + '<span>' + label + '</span></button>'); }
    if (r === 'navigation') { btn('nav', 'menu', 'Edit navigation'); return b.join(''); }
    if (r === 'listings') btn('listings', 'sliders', 'Listings');
    if (r === 'about-teaser' || r === 'about' || r === 'contact-info') btn('profile', 'user', 'Agent profile');
    if (r === 'mortgage') btn('mortgage', 'sliders', 'Calculator');
    if (TEXT_FIELDS[r]) btn('content', 'pencil', 'Edit');
    if (r === 'hero' || r === 'hero-agent') btn('image', 'image', 'Image');
    if (r !== 'map-search' && r !== 'property-detail') btn('design', 'palette', 'Design');
    if (sec.page && r !== 'hero' && r !== 'hero-agent' && !sec.system) {
      b.push('<span class="sep" aria-hidden="true"></span>');
      b.push('<button type="button" data-act="up" aria-label="Move section up">' + I('up') + '</button>');
      b.push('<button type="button" data-act="down" aria-label="Move section down">' + I('down') + '</button>');
      if (['page-header', 'contact-form'].indexOf(r) < 0) b.push('<button type="button" data-act="hide" aria-label="Hide section">' + I('hide') + '</button>');
    }
    return b.join('');
  };

  function field(name, label, value, max, area) {
    var id = 'f-' + name;
    return '<label class="fld" for="' + id + '"><span>' + label + '</span>' + (area ? '<textarea id="' + id + '" data-f="' + name + '" maxlength="' + max + '">' + esc(value) + '</textarea>' : '<input id="' + id + '" type="text" data-f="' + name + '" maxlength="' + max + '" value="' + esc(value) + '">') + '</label>';
  }
  function seg(name, opts, cur, label) {
    return '<div class="fld"><span id="lbl-' + name + '">' + label + '</span><div class="seg seg--txt" role="group" aria-labelledby="lbl-' + name + '">' + opts.map(function (o) {
      return '<button type="button" data-seg="' + name + '" data-v="' + o[0] + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + o[1] + '</button>';
    }).join('') + '</div></div>';
  }
  function head(t) { return '<h3>' + t + '<button type="button" class="mini" data-close aria-label="Close">' + I('x') + '</button></h3>'; }

  NS.popoverFor = function (kind, sec, site) {
    var c = sec.content || {}, h = '';
    if (kind === 'content') {
      h = head('Edit ' + NS.roleLabel(sec.role).toLowerCase());
      (TEXT_FIELDS[sec.role] || []).forEach(function (f) { h += field(f[0], f[1], c[f[0]], f[2], f[2] > 120); });
      h += '<small class="muted">Changes apply when you leave a field. Ctrl+Z undoes them.</small>';
    } else if (kind === 'image') {
      h = head('Hero image');
      var cur = c.image || { kind: 'sample', index: 0 };
      h += '<div class="fld"><span>Sample photos from the catalog</span><div class="imgs">';
      for (var i = 0; i < NS.PHOTO_COUNT; i++) h += '<button type="button" data-img="sample:' + i + '" aria-pressed="' + (cur.kind === 'sample' && cur.index === i) + '" aria-label="Sample photo ' + (i + 1) + '"><img alt="" src="' + NS.samplePhoto(i) + '"></button>';
      h += '</div></div><div class="fld"><span>Explore alternatives</span><button type="button" class="btn" data-gen>' + I('idxai') + 'Generate variations</button><small>Simulated: creates evening versions of the sample scenes. Real AI images are a future step.</small><div class="imgs" data-genout></div></div>';
      h += '<div class="note">Upload your own photo from the media library after the site is created.</div>';
    } else if (kind === 'refine') {
      h = head('Refine with AI');
      h += '<div class="sugs">' + [['shorter', 'Shorter'], ['luxury', 'More luxurious'], ['warm', 'Warmer'], ['bold', 'Bolder'], ['professional', 'More professional']].map(function (x) { return '<button type="button" class="sug" data-refine="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
      h += '<label class="fld" for="f-ins"><span>Or describe the change</span><textarea id="f-ins" data-ins maxlength="500" placeholder="e.g. Mention waterfront condos"></textarea></label><button type="button" class="btn btn--primary" data-refine-go>Refine</button>';
    } else if (kind === 'design') {
      h = head('Design');
      var p = NS.PRESET_DATA[site.meta.stylePreset].palette;
      h += '<div class="fld"><span id="lbl-sch">Color scheme</span><div class="swatches" role="group" aria-labelledby="lbl-sch">' + NS.SCHEMES.map(function (s) {
        return '<button type="button" data-scheme="' + s + '" aria-pressed="' + (sec.styles.scheme === s) + '" aria-label="' + s + '" title="' + s + '" style="background:' + p[NS.mapScheme(site.meta.stylePreset, s)] + '"></button>';
      }).join('') + '</div></div>';
      if (sec.role === 'hero' || sec.role === 'hero-agent' || sec.role === 'cta') h += seg('align', [['left', 'Left'], ['center', 'Center']], sec.styles.align, 'Alignment');
      h += '<div class="note">Fonts, buttons and the palette come from the site style (' + NS.PRESET_META[site.meta.stylePreset].name + '). Change it from the assistant.</div>';
    } else if (kind === 'listings') {
      h = head('Listings');
      h += seg('source', [['exclusive', 'Exclusive Properties'], ['sold', 'Recent Sales']], c.source, 'Source');
      h += seg('layout', [['grid', 'Grid'], ['list', 'List'], ['carousel', 'Carousel']], c.layout, 'Layout');
      h += '<div class="row2">' + seg('columns', [[2, '2'], [3, '3'], [4, '4']], sec.styles.columns.desktop, 'Columns') +
        '<label class="fld" for="f-ps"><span>Properties</span><input id="f-ps" type="number" min="4" max="24" step="1" data-num="pageSize" value="' + c.pageSize + '"></label></div>';
      h += '<label class="fld"><span>Show count</span><span><input type="checkbox" data-chk="showCount"' + (c.showCount ? ' checked' : '') + '> Show “N of total”</span></label>';
      h += '<div class="note">Listings widget schema: source exclusive | sold, layout grid | list | carousel, 4 to 24 per page. Preview uses sample properties, not MLS data.</div>';
    } else if (kind === 'nav') {
      h = head('Navigation');
      h += '<div class="navlist">' + site.navigation.map(function (n, i) {
        return '<div class="navrow" data-i="' + i + '"><input type="checkbox" aria-label="Show ' + esc(n.label) + '" data-nvis' + (n.page === 'home' ? ' disabled' : '') + (n.visible ? ' checked' : '') + '><input type="text" aria-label="Label for ' + esc(n.label) + '" data-nlabel maxlength="32" value="' + esc(n.label) + '">' +
          '<button type="button" class="mini" data-nup aria-label="Move ' + esc(n.label) + ' up"' + (i === 0 ? ' disabled' : '') + '>' + I('up') + '</button><button type="button" class="mini" data-ndown aria-label="Move ' + esc(n.label) + ' down"' + (i === site.navigation.length - 1 ? ' disabled' : '') + '>' + I('down') + '</button></div>';
      }).join('') + '</div><small class="muted">Check a link to show it in the menu. Home stays visible. Choose pages to publish separately.</small>';
    } else if (kind === 'profile') {
      var pr = site.profile;
      h = head('Agent profile');
      h += '<div class="fld"><span>Photo</span><div style="display:flex;gap:10px;align-items:center"><span class="s-avatar" style="background:var(--idx-ink);color:#fff;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-weight:700">' + esc(pr.firstName[0] + pr.lastName[0]) + '</span><small>No photo in cPanel yet. Initials are shown until you add one.</small></div></div>';
      h += field('pname', 'Name', pr.name, 60) + field('pphone', 'Phone', pr.phone, 30) + field('pemail', 'Email', pr.email, 60) + field('poffice', 'Office', pr.office, 120);
      h += '<div class="note">These values come from your cPanel profile (sample profile in this prototype). Editing here changes this site only.</div>';
    } else if (kind === 'mortgage') {
      h = head('Mortgage Calculator');
      h += '<div class="row2"><label class="fld"><span>Home price</span><input type="number" min="50000" step="10000" data-num="price" value="' + c.price + '"></label><label class="fld"><span>Rate %</span><input type="number" min="0" max="20" step="0.1" data-num="ratePct" value="' + c.ratePct + '"></label></div>';
      h += '<div class="row2"><label class="fld"><span>Down %</span><input type="number" min="0" max="100" step="1" data-num="downPct" value="' + c.downPct + '"></label>' + seg('termYears', [[15, '15'], [20, '20'], [30, '30']], c.termYears, 'Term (years)') + '</div>';
      h += '<small class="muted">Default values visitors start from.</small>';
    }
    return h;
  };
})(window.IDXAI = window.IDXAI || {});
