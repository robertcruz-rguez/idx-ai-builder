/* Datos de referencia copiados del repositorio de producción (agent-site-cms-dev). Ver docs/03-mapping.md. */
(function(NS){
NS.PRESET_DATA={"bahia":{"palette":{"darkest":"#0F1E2E","dark":"#2F4A63","accent":"#C08A3E","light":"#E3E9EE","lightest":"#FAFBFC"},"colorSchemes":{"accent":{"body":"darkest","border":"lightest","button":"darkest","buttonText":"lightest","heading":"darkest","link":"darkest","surface":"lightest"},"dark":{"body":"light","border":"darkest","button":"lightest","buttonText":"darkest","heading":"lightest","link":"lightest","surface":"darkest"},"darkest":{"body":"light","border":"dark","button":"accent","buttonText":"lightest","heading":"lightest","link":"accent","surface":"dark"},"light":{"body":"dark","border":"lightest","button":"accent","buttonText":"lightest","heading":"darkest","link":"accent","surface":"lightest"},"lightest":{"body":"dark","border":"light","button":"accent","buttonText":"lightest","heading":"darkest","link":"accent","surface":"light"}},"page":{"colorScheme":"lightest"},"heading":{"font":"DM Serif Display","weight":400,"lineHeight":1.15},"label":{"font":"Figtree","weight":700,"ls":0.12,"upper":true},"paragraph":{"font":"Figtree","weight":400,"lineHeight":1.6},"h1":56,"h2":40,"p1":18,"button":{"fill":"fill","radius":6,"size":"m"},"imageRadius":6,"section":"regular","fontPack":"editorial"},"nocturno":{"palette":{"darkest":"#0C0C10","dark":"#2B2B34","accent":"#C9A96E","light":"#DEDBD4","lightest":"#F6F5F2"},"colorSchemes":{"accent":{"body":"darkest","border":"lightest","button":"darkest","buttonText":"lightest","heading":"darkest","link":"darkest","surface":"lightest"},"dark":{"body":"light","border":"darkest","button":"lightest","buttonText":"darkest","heading":"lightest","link":"lightest","surface":"darkest"},"darkest":{"body":"light","border":"dark","button":"accent","buttonText":"darkest","heading":"lightest","link":"accent","surface":"dark"},"light":{"body":"dark","border":"lightest","button":"accent","buttonText":"darkest","heading":"darkest","link":"dark","surface":"lightest"},"lightest":{"body":"dark","border":"light","button":"accent","buttonText":"darkest","heading":"darkest","link":"dark","surface":"light"}},"page":{"colorScheme":"darkest"},"heading":{"font":"Cormorant Garamond","weight":500,"lineHeight":1.15},"label":{"font":"Jost","weight":500,"ls":0.2,"upper":true},"paragraph":{"font":"Jost","weight":400,"lineHeight":1.6},"h1":56,"h2":40,"p1":18,"button":{"fill":"outline","radius":0,"size":"m"},"imageRadius":0,"section":"spacious","fontPack":"gallery"},"palma":{"palette":{"darkest":"#14281D","dark":"#355E3B","accent":"#C9A227","light":"#E4EBDD","lightest":"#FAFAF5"},"colorSchemes":{"accent":{"body":"darkest","border":"lightest","button":"darkest","buttonText":"lightest","heading":"darkest","link":"darkest","surface":"lightest"},"dark":{"body":"light","border":"darkest","button":"lightest","buttonText":"darkest","heading":"lightest","link":"lightest","surface":"darkest"},"darkest":{"body":"light","border":"dark","button":"accent","buttonText":"darkest","heading":"lightest","link":"accent","surface":"dark"},"light":{"body":"dark","border":"lightest","button":"accent","buttonText":"darkest","heading":"darkest","link":"dark","surface":"lightest"},"lightest":{"body":"dark","border":"light","button":"accent","buttonText":"darkest","heading":"darkest","link":"dark","surface":"light"}},"page":{"colorScheme":"lightest"},"heading":{"font":"Playfair Display","weight":500,"lineHeight":1.15},"label":{"font":"Montserrat","weight":600,"ls":0.12,"upper":true},"paragraph":{"font":"Lora","weight":400,"lineHeight":1.6},"h1":56,"h2":40,"p1":18,"button":{"fill":"fill","radius":2,"size":"m"},"imageRadius":6,"section":"regular","fontPack":"classic"},"skyline":{"palette":{"darkest":"#111827","dark":"#374151","accent":"#2563EB","light":"#E5E7EB","lightest":"#F9FAFB"},"colorSchemes":{"accent":{"body":"lightest","border":"lightest","button":"darkest","buttonText":"lightest","heading":"lightest","link":"darkest","surface":"lightest"},"dark":{"body":"light","border":"darkest","button":"lightest","buttonText":"darkest","heading":"lightest","link":"lightest","surface":"darkest"},"darkest":{"body":"light","border":"dark","button":"accent","buttonText":"lightest","heading":"lightest","link":"accent","surface":"dark"},"light":{"body":"dark","border":"lightest","button":"accent","buttonText":"lightest","heading":"darkest","link":"accent","surface":"lightest"},"lightest":{"body":"dark","border":"light","button":"accent","buttonText":"lightest","heading":"darkest","link":"accent","surface":"light"}},"page":{"colorScheme":"lightest"},"heading":{"font":"Manrope","weight":700,"lineHeight":1.15},"label":{"font":"Inter","weight":600,"ls":0.12,"upper":true},"paragraph":{"font":"Inter","weight":400,"lineHeight":1.6},"h1":56,"h2":40,"p1":18,"button":{"fill":"fill","radius":6,"size":"l"},"imageRadius":6,"section":"regular","fontPack":"studio"}};
NS.PRESET_META={
  bahia:{name:'Bahía',tags:['luxury','classic'],colors:'bayfront',layout:'editorial',buttons:'soft-rounded'},
  nocturno:{name:'Nocturno',tags:['luxury'],colors:'midnight',layout:'gallery',buttons:'gallery'},
  palma:{name:'Palma',tags:['classic','friendly'],colors:'palm-grove',layout:'classic',buttons:'estate'},
  skyline:{name:'Skyline',tags:['modern'],colors:'skyline',layout:'studio',buttons:'bold'}
};
NS.AGENT={name:'Jane Rivera',firstName:'Jane',lastName:'Rivera',email:'jane@example.com',phone:'+1 (305) 555-0142',
  office:'1500 Bay Rd, Miami Beach, FL 33139',city:'Miami Beach',state:'FL',zip:'33139',photoUrl:null,isSample:true};
NS.FOCUS=[['luxury','Luxury'],['waterfront','Waterfront'],['condos','Condos'],['first-time-buyers','First-time buyers'],['investors','Investors'],['pre-construction','Pre-construction'],['team','Team']];
NS.CLIENTS=[['buyers','Buyers'],['sellers','Sellers'],['international','International'],['families','Families']];
NS.GOALS=[
  ['buyer-leads','Get buyer leads','Search and listings first','Quick search, featured listings and neighborhoods lead the home page.'],
  ['win-listings','Win listings','Home valuation and recent sales first','A valuation offer, your stats and recent sales build seller trust.'],
  ['build-brand','Build my brand','About you and testimonials first','Your story, results and reviews lead the home page.']];
NS.TONES=[['professional','Professional'],['warm','Warm'],['luxury','Luxury'],['bold','Bold']];
NS.TONE_TAGS={luxury:['luxury','classic'],professional:['classic','modern','minimal'],warm:['friendly','classic'],bold:['modern','minimal']};
NS.FOCUS_TAGS={luxury:['luxury'],waterfront:['luxury','modern'],condos:['modern','minimal'],'pre-construction':['modern','minimal'],investors:['modern','minimal'],'first-time-buyers':['friendly'],team:[]};
/* Roles sin candidatas publicadas en catálogo según docs/pending/cr-02-ai-recipes.md §4 (2026-12-08). */
NS.UNPUBLISHED_ROLES=['listings','property-search','home-valuation'];
/* Recetas: packages/ai/src/recipes/*.ts (roles por slot). */
NS.RECIPES={
 'buyer-leads':{version:2,header:'hdr-topbar-logo-left-menu-call-email-login',footer:'ftr-three-columns-legal',pages:{
   home:['hero','listings','property-search','neighborhoods','about-teaser','testimonials','cta'],
   about:['page-header','about','testimonials','cta'],contact:['page-header','contact-form','contact-info']}},
 'win-listings':{version:1,header:'hdr-topbar-logo-left-menu-call-email-login',footer:'ftr-three-columns-legal',pages:{
   home:['hero-agent','home-valuation','stats','listings:sold','testimonials','about-teaser','cta'],
   about:['page-header','about','stats','testimonials','cta'],contact:['page-header','contact-form','contact-info','faqs']}},
 'build-brand':{version:1,header:'hdr-topbar-logo-left-menu-call-email-login',footer:'ftr-three-columns-legal',pages:{
   home:['hero-agent','about-teaser','stats','testimonials','press','video','cta'],
   about:['page-header','about','press','testimonials','faqs','cta'],contact:['page-header','contact-form','contact-info']}}
};
/* Muestras de cms-elements/src/idx/sampleFixtures.ts (direcciones ficticias; fotos = ilustraciones SVG). */
NS.HOMES=[
 {price:1250000,beds:3,baths:2,sqft:1840,street:'1450 Harbor View Dr #3105',city:'Miami',zip:'33131',type:'Condominium'},
 {price:895000,beds:2,baths:2,sqft:1210,street:'820 Seabreeze Ln #1402',city:'Miami Beach',zip:'33139',type:'Condominium',oldPrice:949000},
 {price:2450000,beds:4,baths:4,sqft:3120,street:'37 Palmetto Grove Ct',city:'Miami',zip:'33145',type:'Single Family Residence'},
 {price:649000,beds:1,baths:1,sqft:860,street:'310 Bayview Ter #2204',city:'Miami',zip:'33137',type:'Condominium'},
 {price:3890000,beds:5,baths:5,sqft:4600,street:'12 Coral Reef Way',city:'Miami Beach',zip:'33140',type:'Single Family Residence'},
 {price:1090000,beds:3,baths:3,sqft:1990,street:'2900 Mangrove Cir #1405',city:'Miami',zip:'33138',type:'Condominium',oldPrice:1150000},
 {price:1675000,beds:4,baths:3,sqft:2680,street:'4415 Sunset Palm Ave',city:'Miami',zip:'33133',type:'Townhouse'},
 {price:529000,beds:0,baths:1,sqft:610,street:'155 Lighthouse Row #907',city:'Miami',zip:'33127',type:'Condominium'}];
var SCENES=[
 {skyTop:'#9cc3e4',skyBottom:'#e6eef4',wall:'#eef0f1',shade:'#c9d0d6',glass:'#6f8fa8',ground:'water',kind:'tower'},
 {skyTop:'#e9b48c',skyBottom:'#f6e3d0',wall:'#f3ece4',shade:'#d4c5b6',glass:'#6d7f93',ground:'water',kind:'tower'},
 {skyTop:'#a9c8e2',skyBottom:'#eef3f6',wall:'#f7f6f3',shade:'#d9d6cf',glass:'#4d6f88',ground:'lawn',kind:'house'},
 {skyTop:'#aab4d4',skyBottom:'#ebe7ef',wall:'#e9e6e2',shade:'#c4bfb8',glass:'#5f7690',ground:'plaza',kind:'tower'},
 {skyTop:'#8fb9de',skyBottom:'#e3edf4',wall:'#f8f5ef',shade:'#ddd3c4',glass:'#476a85',ground:'water',kind:'villa'},
 {skyTop:'#e8a993',skyBottom:'#f6ded3',wall:'#f1ede8',shade:'#cfc8c0',glass:'#5a6f84',ground:'water',kind:'tower'},
 {skyTop:'#9ec4e0',skyBottom:'#edf3f6',wall:'#f4efe7',shade:'#d6cbbb',glass:'#4f6e86',ground:'lawn',kind:'house'},
 {skyTop:'#b2cbe0',skyBottom:'#f0f3f6',wall:'#e8ecef',shade:'#c3cbd2',glass:'#4c6479',ground:'plaza',kind:'tower'},
 {skyTop:'#86b2d8',skyBottom:'#e1ecf3',wall:'#f2f3f3',shade:'#cdd3d8',glass:'#4d7394',ground:'water',kind:'waterfront'},
 {skyTop:'#a7bdd4',skyBottom:'#eceff2',wall:'#e9ebec',shade:'#c6cacd',glass:'#5b7388',ground:'plaza',kind:'development'},
 {skyTop:'#d9b9a0',skyBottom:'#f4e9df',wall:'#f6f1ea',shade:'#d8cbbb',glass:'#56708a',ground:'water',kind:'villa'}];
/* Variante "dusk" solo para la generación de imagen SIMULADA. */
var DUSK={skyTop:'#2c3459',skyBottom:'#c98a7c',wall:'#e9e0d6',shade:'#b9a99b',glass:'#e9b877'};
function palm(x,base,h,c){c=c||'#2e4a3c';return '<g transform="translate('+x+' '+base+')" fill="'+c+'"><path d="M-2 0 C 2 '+(-h*.4)+' 0 '+(-h*.75)+' 5 '+(-h)+' L9 '+(-h)+' C 5 '+(-h*.75)+' 7 '+(-h*.4)+' 3 0Z"/><g transform="translate(7 '+(-h)+')"><path d="M0 0 C-26 -14 -46 -6 -58 10 C-36 -2 -18 -1 0 0Z"/><path d="M0 0 C26 -16 48 -6 58 8 C36 -2 18 -1 0 0Z"/><path d="M0 0 C-10 -26 -2 -42 9 -50 C4 -30 4 -14 0 0Z"/><path d="M0 0 C-22 4 -36 18 -40 34 C-25 16 -12 7 0 0Z"/><path d="M0 0 C22 4 37 17 41 32 C27 16 13 7 0 0Z"/></g></g>';}
function windows(x,y,w,h,rows,cols,c){var o='',gw=(w-(cols+1)*6)/cols,gh=(h-(rows+1)*7)/rows;for(var r=0;r<rows;r++)for(var k=0;k<cols;k++)o+='<rect x="'+(x+6+k*(gw+6)).toFixed(1)+'" y="'+(y+7+r*(gh+7)).toFixed(1)+'" width="'+gw.toFixed(1)+'" height="'+gh.toFixed(1)+'" fill="url(#g)" opacity="'+(.82+((r+k)%3)*.06).toFixed(2)+'"/>';return o;}
function building(s){
 if(s.kind==='tower'||s.kind==='waterfront'||s.kind==='development'){
  var tall=s.kind==='waterfront'?52:70,o='<rect x="214" y="'+tall+'" width="172" height="'+(330-tall)+'" fill="url(#w)"/>'+windows(214,tall+8,172,320-tall,11,4)+'<rect x="214" y="'+tall+'" width="172" height="6" fill="'+s.shade+'"/>';
  o+='<rect x="386" y="150" width="78" height="180" fill="'+s.shade+'"/>'+windows(386,156,78,170,7,2)+'<rect x="150" y="186" width="64" height="144" fill="'+s.wall+'" opacity=".92"/>'+windows(150,192,64,134,6,2);
  if(s.kind==='development')o+='<path d="M300 '+(tall-2)+' V20 M300 24 H470 M300 24 L250 60 M440 24 V70" stroke="#3a4651" stroke-width="3" fill="none"/><rect x="214" y="'+tall+'" width="172" height="46" fill="'+s.skyBottom+'" opacity=".55"/>';
  return o;}
 if(s.kind==='house')return '<rect x="140" y="196" width="320" height="134" fill="url(#w)"/><rect x="206" y="132" width="200" height="66" fill="url(#w)"/><rect x="130" y="188" width="340" height="8" fill="'+s.shade+'"/><rect x="196" y="124" width="220" height="8" fill="'+s.shade+'"/><rect x="224" y="144" width="164" height="42" fill="url(#g)"/><rect x="160" y="216" width="130" height="92" fill="url(#g)"/><rect x="306" y="216" width="56" height="114" fill="'+s.shade+'"/><rect x="378" y="216" width="66" height="60" fill="url(#g)"/>';
 return '<rect x="112" y="210" width="376" height="120" fill="url(#w)"/><rect x="170" y="150" width="250" height="62" fill="url(#w)"/><rect x="102" y="202" width="396" height="8" fill="'+s.shade+'"/><rect x="160" y="142" width="270" height="8" fill="'+s.shade+'"/><rect x="186" y="162" width="218" height="40" fill="url(#g)"/><rect x="130" y="228" width="340" height="80" fill="url(#g)"/><rect x="130" y="266" width="340" height="3" fill="'+s.wall+'"/>';}
function ground(s){
 if(s.ground==='water')return '<rect y="330" width="600" height="70" fill="#5d86a3"/><rect y="330" width="600" height="70" fill="url(#r)"/><rect y="330" width="600" height="3" fill="#ffffff" opacity=".5"/><rect x="120" y="348" width="140" height="2" fill="#fff" opacity=".35"/><rect x="330" y="364" width="180" height="2" fill="#fff" opacity=".28"/>';
 if(s.ground==='lawn')return '<rect y="330" width="600" height="70" fill="#7f9c72"/><rect x="230" y="330" width="140" height="70" fill="#d9d3c6"/>';
 return '<rect y="330" width="600" height="70" fill="#cfcbc3"/><rect y="330" width="600" height="2" fill="#fff" opacity=".6"/>';}
function sceneSvg(s,veil){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+s.skyTop+'"/><stop offset="1" stop-color="'+s.skyBottom+'"/></linearGradient><linearGradient id="w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="'+s.wall+'"/><stop offset="1" stop-color="'+s.shade+'"/></linearGradient><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".35" stop-color="'+s.glass+'"/><stop offset="1" stop-color="'+s.glass+'" stop-opacity=".9"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+s.skyBottom+'" stop-opacity=".55"/><stop offset="1" stop-color="#2e5671" stop-opacity=".2"/></linearGradient><radialGradient id="sun" cx=".82" cy=".18" r=".35"><stop offset="0" stop-color="#fff8ea" stop-opacity=".55"/><stop offset="1" stop-color="#fff8ea" stop-opacity="0"/></radialGradient><linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0.45" stop-color="#0b1620" stop-opacity="0"/><stop offset="1" stop-color="#0b1620" stop-opacity="'+(veil==null?.5:veil)+'"/></linearGradient></defs><rect width="600" height="400" fill="url(#s)"/><rect width="600" height="400" fill="url(#sun)"/><path d="M0 330 V262 H40 V240 H78 V270 H110 V226 H140 V330Z M470 330 V250 H500 V232 H540 V258 H572 V244 H600 V330Z" fill="'+s.shade+'" opacity=".45"/>'+building(s)+ground(s)+palm(80,334,150)+palm(118,336,110)+palm(528,336,128)+'<rect width="600" height="400" fill="url(#v)"/></svg>';}
function uri(svg){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);}
var PHOTOS=SCENES.map(function(s){return uri(sceneSvg(s));});
NS.PHOTO_COUNT=SCENES.length;
NS.samplePhoto=function(i){var n=SCENES.length;return PHOTOS[((i%n)+n)%n];};
NS.simulatedPhoto=function(i){var b=SCENES[((i%8)+8)%8],s={};for(var k in b)s[k]=b[k];for(var d in DUSK)s[d]=DUSK[d];return uri(sceneSvg(s,.4));};
/* Escenas por tipo de propiedad (muestras ilustradas; no hay fotografía licenciada disponible en IDXBoost). */
NS.SCENE_FOR={luxury:4,residential:2,condos:0,developments:9,team:3,waterfront:8,valuation:6,international:10};
NS.HOME_SCENE=[0,1,4,3,10,5,6,7];
NS.money=function(n){return '$'+n.toLocaleString('en-US');};
})(window.IDXAI=window.IDXAI||{});
