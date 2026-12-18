/* Proveedores simulados: directorio de brokerages, directorio de agentes y feed MLS.
   Datos ficticios para el prototipo. Ninguna búsqueda sale del navegador. */
(function (NS) {
  var D = NS.DIR = {};
  function logo(a, b, dark, accent, light) {
    var ink = light ? '#ffffff' : dark, box = light ? accent : dark;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="56" viewBox="0 0 260 56">' +
      '<rect x="0" y="8" width="40" height="40" fill="' + box + '"/><text x="20" y="35" text-anchor="middle" font-family="Georgia,serif" font-size="20" fill="#fff">' + a.charAt(0) + b.charAt(0) + '</text>' +
      '<text x="52" y="27" font-family="Georgia,serif" font-size="19" fill="' + ink + '">' + a + '</text>' +
      '<text x="52" y="45" font-family="Arial,sans-serif" font-size="10" letter-spacing="2.4" fill="' + accent + '">' + b.toUpperCase() + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  D.BROKERAGES = [
    { id: 'crg', name: 'Coastal Realty Group', city: 'Miami Beach', state: 'FL', address: '1500 Bay Rd, Miami Beach, FL 33139', phone: '+1 (305) 555-0100', web: 'coastalrealtygroup.example', officeId: 'MIA-CRG-01', agents: 38,
      brand: { dark: '#0E3B43', accent: '#B84A2C', font: 'Classic serif' }, listings: [0, 1, 4, 7] },
    { id: 'crp', name: 'Coastal Realty Partners', city: 'Fort Lauderdale', state: 'FL', address: '200 E Las Olas Blvd, Fort Lauderdale, FL 33301', phone: '+1 (954) 555-0170', web: 'coastalrealtypartners.example', officeId: 'FLL-CRP-02', agents: 12,
      brand: { dark: '#13315C', accent: '#C9A227', font: 'Modern sans' }, listings: [] },
    { id: 'blp', name: 'Bayfront Luxury Properties', city: 'Miami', state: 'FL', address: '801 Brickell Ave, Miami, FL 33131', phone: '+1 (305) 555-0188', web: 'bayfrontluxury.example', officeId: 'MIA-BLP-07', agents: 21,
      brand: { dark: '#111111', accent: '#B08D57', font: 'Elegant serif' }, listings: [2, 4, 6] },
    { id: 'hkr', name: 'Harbor Key Realty', city: 'Miami', state: 'FL', address: '3301 NE 1st Ave, Miami, FL 33137', phone: '+1 (305) 555-0123', web: 'harborkeyrealty.example', officeId: 'MIA-HKR-03', agents: 9,
      brand: { dark: '#1F2A24', accent: '#A6553A', font: 'Clean sans' }, listings: [3, 5] }
  ];
  D.BROKERAGES.forEach(function (b) { var w = b.name.split(' '); b.logo = logo(w[0], w.slice(1).join(' '), b.brand.dark, b.brand.accent); b.logoLight = logo(w[0], w.slice(1).join(' '), b.brand.dark, b.brand.accent, true); });

  D.AGENTS = [
    { id: 'a1', name: 'Jane Rivera', brokerage: 'crg', mlsId: '3201457', title: 'Realtor®', phone: '+1 (305) 555-0142', email: 'jane.rivera@coastalrealtygroup.example', license: 'SL3401287', listings: [1, 4], languages: 'English, Spanish' },
    { id: 'a2', name: 'Jane Rivera', brokerage: 'blp', mlsId: '3305921', title: 'Luxury Advisor', phone: '+1 (305) 555-0197', email: 'jrivera@bayfrontluxury.example', license: 'SL3522904', listings: [2], languages: 'English' },
    { id: 'a3', name: 'Janet Rivera-Lopez', brokerage: 'hkr', mlsId: '3410098', title: 'Realtor®', phone: '+1 (305) 555-0131', email: 'janet@harborkeyrealty.example', license: 'SL3619045', listings: [3], languages: 'English, Spanish' },
    { id: 'a4', name: 'Carlos Mendez', brokerage: 'crg', mlsId: '3207780', title: 'Broker Associate', phone: '+1 (305) 555-0164', email: 'carlos.mendez@coastalrealtygroup.example', license: 'BK3307712', listings: [0, 7], languages: 'English, Spanish' },
    { id: 'a5', name: 'Ana Ruiz', brokerage: 'crp', mlsId: '3501244', title: 'Realtor®', phone: '+1 (954) 555-0119', email: 'ana.ruiz@coastalrealtypartners.example', license: 'SL3710388', listings: [], languages: 'English, Spanish, Portuguese' }
  ];

  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function score(name, q) {
    var n = norm(name), t = norm(q).split(' ').filter(function (x) { return x.length > 1; });
    if (!t.length) return 0;
    var hit = t.filter(function (w) { return n.indexOf(w) >= 0; }).length;
    return hit / t.length;
  }
  D.searchBrokerages = function (q) {
    return D.BROKERAGES.map(function (b) { return { b: b, s: score(b.name + ' ' + b.city, q) }; })
      .filter(function (x) { return x.s >= 0.5; }).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.b; }).slice(0, 4);
  };
  D.searchAgents = function (q, brokerageId) {
    return D.AGENTS.map(function (a) { var s = score(a.name, q); if (s && a.brokerage === brokerageId) s += 0.25; return { a: a, s: s }; })
      .filter(function (x) { return x.s >= 0.5; }).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.a; }).slice(0, 4);
  };
  D.brokerage = function (id) { return D.BROKERAGES.filter(function (b) { return b.id === id; })[0] || null; };

  /* Feed MLS simulado: solo las propiedades de muestra del prototipo. */
  D.TYPES = [['any', 'Any type'], ['Condominium', 'Condos'], ['Single Family Residence', 'Single-family homes'], ['Townhouse', 'Townhouses']];
  D.searchListings = function (f) {
    return NS.HOMES.map(function (h, i) { return i; }).filter(function (i) {
      var h = NS.HOMES[i];
      if (f.city && norm(h.city) !== norm(f.city)) return false;
      if (f.type && f.type !== 'any' && h.type !== f.type) return false;
      if (f.minPrice && h.price < f.minPrice) return false;
      if (f.maxPrice && h.price > f.maxPrice) return false;
      if (f.beds && h.beds < f.beds) return false;
      return true;
    });
  };
  D.CITIES = NS.HOMES.map(function (h) { return h.city; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
})(window.IDXAI = window.IDXAI || {});
