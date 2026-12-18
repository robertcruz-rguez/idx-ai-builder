/*
 * Abstracción de proveedor, con la misma forma que packages/ai/src/provider/types.ts (LlmProvider):
 *   { name, modelFor(stage), generate({ schemaName, system, prompt, input }) -> { data, provider, model } }
 * El prototipo solo trae MockProvider (determinista, local, sin red). ClaudeProvider queda como contrato:
 * en producción la llamada va al worker (apps/ai-worker), nunca desde el navegador.
 */
(function (NS) {
  var FOCUS_PHRASE = {
    luxury: 'luxury homes', waterfront: 'waterfront living', condos: 'condo living',
    'first-time-buyers': 'first homes', investors: 'investment property', 'pre-construction': 'pre-construction',
    team: 'real estate'
  };
  function list(arr) {
    if (!arr.length) return '';
    if (arr.length === 1) return arr[0];
    return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
  }
  function ctxOf(i) {
    var focus = (i.focus || []).map(function (f) { return FOCUS_PHRASE[f]; }).filter(Boolean);
    return {
      name: i.fullName, first: i.fullName.split(' ')[0], market: i.mainMarket,
      focus: focus.length ? list(focus.slice(0, 2)) : 'homes',
      clients: i.clients || [], goal: i.goal, why: (i.why || '').trim()
    };
  }

  var HERO = {
    professional: function (c) { return 'Real estate in ' + c.market + ', handled with care'; },
    warm: function (c) { return 'Let\u2019s find your place in ' + c.market; },
    luxury: function (c) { return 'Exceptional ' + c.focus + ' in ' + c.market; },
    bold: function (c) { return 'Move first in ' + c.market; }
  };
  var HERO_SUB = {
    'buyer-leads': function (c) { return 'Search every home for sale and get a local guide who knows ' + c.focus + ' street by street.'; },
    'win-listings': function (c) { return 'Find out what your home is worth today and sell it with a plan built for ' + c.market + '.'; },
    'build-brand': function (c) { return c.name + ' helps buyers and sellers with ' + c.focus + ' across ' + c.market + '.'; }
  };
  var CTA_LABEL = { 'buyer-leads': 'Search homes', 'win-listings': 'Get my home value', 'build-brand': 'Work with ' };

  function copyFor(role, i, tone) {
    var c = ctxOf(i), t = tone || i.tone || 'professional';
    switch (role) {
      case 'hero': case 'hero-agent':
        return {
          eyebrow: c.name + ' \u00b7 ' + c.market,
          headline: HERO[t](c),
          subheadline: HERO_SUB[c.goal](c),
          ctaLabel: c.goal === 'build-brand' ? CTA_LABEL[c.goal] + c.first : CTA_LABEL[c.goal]
        };
      case 'about-teaser':
        return {
          title: t === 'warm' ? 'Hi, I\u2019m ' + c.first : 'Meet ' + c.name,
          body: c.why ? c.why.slice(0, 220) : 'I help ' + (list(c.clients) || 'buyers and sellers') + ' make confident moves in ' + c.market + ', with clear advice from the first call to closing day.',
          ctaLabel: 'More about me'
        };
      case 'about':
        return {
          title: 'About ' + c.name,
          body: (c.why ? c.why + '\n\n' : '') + 'Based in ' + c.market + ', I focus on ' + c.focus + '. Every client gets a clear plan, honest numbers and fast answers.'
        };
      case 'cta':
        return {
          title: t === 'bold' ? 'Ready when you are.' : 'Thinking about your next move?',
          body: 'Tell me what you are looking for and I will reply the same day.',
          ctaLabel: 'Contact ' + c.first
        };
      case 'home-valuation':
        return { title: 'What is your home worth?', body: 'Get a no-obligation estimate for your ' + c.market + ' home.', ctaLabel: 'Get my estimate' };
      case 'property-search':
        return { title: 'Find your home in ' + c.market, subtitle: 'Search homes for sale and for rent.' };
      case 'neighborhoods':
        return { title: 'Neighborhoods I know best' };
      case 'testimonials':
        return { title: 'What clients say' };
      case 'stats':
        return { title: t === 'luxury' ? 'A focused practice' : 'At a glance' };
      case 'page-header:about':
        return { title: 'About ' + c.first, subtitle: 'Local knowledge, clear advice.' };
      case 'page-header:contact':
        return { title: 'Contact ' + c.first, subtitle: 'Questions about buying or selling in ' + c.market + '? Write or call.' };
      case 'contact-form':
        return { title: 'Send a message', ctaLabel: 'Send' };
      case 'faqs':
        return { title: 'Common questions' };
      default: return {};
    }
  }

  function shorten(v, maxWords) {
    var s = v.split(/(?<=[.!?])\s/)[0], words = s.split(' ');
    if (words.length <= maxWords) return s;
    var m = s.slice(words.slice(0, 4).join(' ').length).search(/,| and | with | so | across /);
    if (m >= 0) s = s.slice(0, words.slice(0, 4).join(' ').length + m);
    else s = words.slice(0, maxWords).join(' ');
    s = s.replace(/[,;:\s]+$/, '');
    return /[.!?]$/.test(v.trim()) && !/[.!?]$/.test(s) ? s + '.' : s;
  }
  /* Reescritura con instrucción (RewriteInputSchema: tone + instruction ≤ 500). Determinista. */
  function rewrite(fields, input) {
    var out = {}, ins = (input.instruction || '').toLowerCase();
    Object.keys(fields).forEach(function (k) {
      var v = fields[k];
      if (typeof v !== 'string') { out[k] = v; return; }
      if (/short|concise|brief/.test(ins)) {
        out[k] = shorten(v, k === 'headline' || k === 'title' ? 6 : 10);
      } else out[k] = v;
    });
    return out;
  }

  function MockProvider() {
    this.name = 'mock';
  }
  MockProvider.prototype.modelFor = function () { return 'mock-deterministic'; };
  MockProvider.prototype.generate = function (req) {
    var data;
    if (req.schemaName === 'section_copy') data = copyFor(req.input.role, req.input.answers, req.input.tone);
    else if (req.schemaName === 'section_rewrite') {
      var base = req.input.tone ? copyFor(req.input.role, req.input.answers, req.input.tone) : req.input.fields;
      var picked = {};
      Object.keys(req.input.fields).forEach(function (k) { picked[k] = k in base ? base[k] : req.input.fields[k]; });
      data = rewrite(picked, req.input);
    } else return Promise.reject(new Error('mock: unknown schema ' + req.schemaName));
    return new Promise(function (res) {
      setTimeout(function () { res({ data: data, provider: 'mock', model: 'mock-deterministic' }); }, req.latency == null ? 650 : req.latency);
    });
  };

  /* Contrato para el reemplazo real. No se instancia en el prototipo. */
  function ClaudeProvider() { this.name = 'claude'; }
  ClaudeProvider.prototype.modelFor = function () { return 'configured-by-worker'; };
  ClaudeProvider.prototype.generate = function () {
    return Promise.reject(new Error('ClaudeProvider: la llamada real vive en apps/ai-worker; el prototipo no se conecta.'));
  };

  NS.MockProvider = MockProvider;
  NS.ClaudeProvider = ClaudeProvider;
  NS.copyFor = copyFor;
})(window.IDXAI = window.IDXAI || {});
