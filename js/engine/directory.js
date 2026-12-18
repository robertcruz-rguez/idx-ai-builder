(function (NS) {
  function headshot(initials, a, b) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><circle cx="200" cy="190" r="86" fill="#ffffff" fill-opacity=".86"/><path d="M60 500c10-120 70-180 140-180s130 60 140 180z" fill="#ffffff" fill-opacity=".86"/><text x="200" y="208" font-family="Arial,sans-serif" font-size="56" font-weight="700" text-anchor="middle" fill="' + b + '">' + initials + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  NS.BROKERAGE = {
    id: 'crg',
    name: 'Coastal Realty Group',
    office: '1500 Bay Rd, Miami Beach, FL 33139',
    officeMlsId: 'CRG-MIA',
    preset: 'bahia',
    markets: ['Miami', 'Miami Beach'],
    isDemo: true
  };

  NS.DIRECTORY = [
    { id: 'jr', name: 'Jane Rivera', email: 'jane@coastalrealty.example', phone: '+1 (305) 555-0142', city: 'Miami Beach', mlsId: '3012457', photoUrl: headshot('JR', '#2F4A63', '#0F1E2E'), listings: [1, 4, 6] },
    { id: 'md', name: 'Marco Diaz', email: 'marco@coastalrealty.example', phone: '', city: 'Miami', mlsId: '3019981', photoUrl: null, listings: [] },
    { id: 'lc', name: 'Laura Chen', email: 'laura.chen@coastalrealty.example', phone: '+1 (305) 555-0177', city: 'Miami', mlsId: '3020114', photoUrl: headshot('LC', '#C08A3E', '#5A3A12'), listings: [0, 5] },
    { id: 'lo', name: 'Laura Chen-Ortiz', email: 'laura.chenortiz@coastalrealty.example', phone: '+1 (786) 555-0193', city: 'Miami', mlsId: '3020876', photoUrl: null, listings: [3, 7] }
  ];

  function failing(kind) {
    try { return new RegExp('(^|[?&])fail=[^&]*\\b' + kind + '\\b').test(location.search); } catch (e) { return false; }
  }
  function later(fn, ms) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () { try { resolve(fn()); } catch (err) { reject(err); } }, NS.reducedMotion ? 60 : ms);
    });
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function copy(r) { var o = {}; for (var k in r) o[k] = Array.isArray(r[k]) ? r[k].slice() : r[k]; return o; }

  NS.Directory = {
    source: 'Coastal Realty Group agent directory (demo data)',
    search: function (name) {
      return later(function () {
        if (failing('directory')) throw new Error('The directory service did not respond.');
        var q = norm(name).split(' ').filter(Boolean);
        if (!q.length) return { status: 'empty', matches: [] };
        var matches = NS.DIRECTORY.filter(function (r) {
          var n = norm(r.name).split(' ');
          return q.every(function (w) { return n.some(function (p) { return p.indexOf(w) === 0; }); });
        }).map(copy);
        return { status: matches.length ? (matches.length > 1 ? 'multiple' : 'found') : 'empty', matches: matches };
      }, 700);
    }
  };

  NS.REQUIRED_PROFILE = [['email', 'email address'], ['phone', 'phone number']];
  NS.validField = function (k, v) {
    v = String(v || '').trim();
    if (k === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    if (k === 'phone') return v.replace(/\D/g, '').length >= 10;
    if (k === 'name') return v.split(/\s+/).length >= 2 && v.length <= 60;
    return v.length > 0;
  };

  NS.Listings = {
    source: 'Simulated MLS feed (demo data)',
    homesOf: function (mlsId) {
      if (mlsId === NS.BROKERAGE.officeMlsId) return NS.HOMES.map(function (h, i) { return i; });
      var a = NS.DIRECTORY.filter(function (r) { return r.mlsId === mlsId; })[0];
      return a ? a.listings.slice() : null;
    },
    resolve: function (req) {
      return later(function () {
        if (failing('mls')) throw new Error('The MLS service did not respond.');
        if (req.type === 'brokerage') {
          var all = NS.Listings.homesOf(NS.BROKERAGE.officeMlsId);
          return { status: 'ok', homes: all, label: NS.BROKERAGE.name + ' listings', detail: 'office MLS ID ' + NS.BROKERAGE.officeMlsId };
        }
        if (req.type === 'own') {
          var own = req.mlsId ? NS.Listings.homesOf(req.mlsId) : null;
          if (own === null) return { status: 'not-found', reason: 'no-id' };
          if (!own.length) return { status: 'empty', reason: 'no-listings' };
          return { status: 'ok', homes: own, label: 'Your listings', detail: 'agent MLS ID ' + req.mlsId };
        }
        var market = NS.BROKERAGE.markets.filter(function (m) { return norm(m) === norm(req.market); })[0];
        if (!market) return { status: 'not-found', reason: 'market', markets: NS.BROKERAGE.markets.slice() };
        var base = NS.Listings.homesOf(String(req.mlsId || '').trim().toUpperCase()) || NS.Listings.homesOf(String(req.mlsId || '').trim());
        if (base === null) return { status: 'not-found', reason: 'mls-id' };
        var homes = base.filter(function (i) { return NS.HOMES[i].city === market; });
        if (!homes.length) return { status: 'empty', reason: 'no-match', market: market };
        return { status: 'ok', homes: homes, label: market + ' listings', detail: 'MLS ID ' + req.mlsId + ' · ' + market };
      }, 800);
    }
  };
})(window.IDXAI = window.IDXAI || {});
