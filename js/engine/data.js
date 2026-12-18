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
 {skyTop:'#7fb6e6',skyBottom:'#dcecf8',ground:'#cfe6ee',wall:'#f4f2ee',trim:'#c9c3b8',glass:'#5d89a8',kind:'tower'},
 {skyTop:'#f2b27a',skyBottom:'#fbe3c7',ground:'#9ccfd8',wall:'#f7efe4',trim:'#b9a58f',glass:'#4f6f86',kind:'tower'},
 {skyTop:'#8cc3e8',skyBottom:'#e7f2fa',ground:'#b9d99a',wall:'#ffffff',trim:'#2f3a44',glass:'#3f6a86',kind:'house'},
 {skyTop:'#9aa9d6',skyBottom:'#e9e3f1',ground:'#a9d3dc',wall:'#ece7e1',trim:'#7a6f66',glass:'#55708c',kind:'tower'},
 {skyTop:'#69a9dc',skyBottom:'#d7eaf7',ground:'#8fd0d6',wall:'#fbf8f2',trim:'#a88d6c',glass:'#3c6a8a',kind:'villa'},
 {skyTop:'#f4a48d',skyBottom:'#fcdccf',ground:'#9ccad3',wall:'#f3f0ea',trim:'#8a8f96',glass:'#4b6b83',kind:'tower'},
 {skyTop:'#7dbbe0',skyBottom:'#e3f1f8',ground:'#b4d69a',wall:'#f6f1e9',trim:'#5a4a3c',glass:'#46708e',kind:'house'},
 {skyTop:'#a3c9e6',skyBottom:'#eef5fa',ground:'#a6d2da',wall:'#e9edf0',trim:'#56626e',glass:'#3e5f78',kind:'tower'}];
/* Variante "dusk" solo para la generación de imagen SIMULADA. */
var DUSK={skyTop:'#2a2f5c',skyBottom:'#c86f7a',ground:'#3f5f70',wall:'#efe6dc',trim:'#6c5a52',glass:'#f2c27a'};
function palm(x,base,h){return '<g transform="translate('+x+' '+base+')"><path d="M0 0 C 4 '+(-h*.4)+' 2 '+(-h*.75)+' 8 '+(-h)+'" stroke="#6b5a45" stroke-width="7" fill="none" stroke-linecap="round"/><g transform="translate(8 '+(-h)+')" fill="#3f8a5a"><path d="M0 0 C-30 -18 -52 -6 -64 12 C-40 -4 -20 -2 0 0Z"/><path d="M0 0 C30 -20 54 -8 64 10 C40 -4 20 -2 0 0Z"/><path d="M0 0 C-12 -30 -2 -48 10 -56 C4 -34 4 -16 0 0Z"/><path d="M0 0 C-26 4 -40 22 -44 40 C-28 18 -14 8 0 0Z"/><path d="M0 0 C26 4 42 20 46 38 C30 18 14 8 0 0Z"/></g></g>';}
function building(s){
 if(s.kind==='tower'){var w='';for(var r=0;r<9;r++)w+='<rect x="236" y="'+(92+r*26)+'" width="128" height="14" rx="2" fill="'+s.glass+'" opacity="'+(.75+(r%3)*.08)+'"/>';
  return '<rect x="222" y="70" width="156" height="262" fill="'+s.wall+'"/><rect x="222" y="70" width="156" height="10" fill="'+s.trim+'"/>'+w+'<rect x="378" y="150" width="70" height="182" fill="'+s.wall+'" opacity="0.85"/><rect x="152" y="180" width="70" height="152" fill="'+s.wall+'" opacity="0.8"/>';}
 if(s.kind==='house')return '<rect x="150" y="190" width="300" height="142" fill="'+s.wall+'"/><rect x="210" y="128" width="190" height="64" fill="'+s.wall+'"/><rect x="140" y="182" width="320" height="10" fill="'+s.trim+'"/><rect x="200" y="120" width="210" height="10" fill="'+s.trim+'"/><rect x="226" y="140" width="158" height="40" fill="'+s.glass+'"/><rect x="170" y="212" width="120" height="96" fill="'+s.glass+'"/><rect x="312" y="212" width="54" height="120" fill="'+s.trim+'" opacity="0.7"/><rect x="384" y="212" width="50" height="60" fill="'+s.glass+'"/>';
 return '<rect x="130" y="196" width="340" height="136" fill="'+s.wall+'"/><path d="M116 200 L300 132 L484 200Z" fill="'+s.trim+'"/><rect x="160" y="226" width="60" height="70" rx="30" fill="'+s.glass+'"/><rect x="270" y="226" width="60" height="106" rx="30" fill="'+s.glass+'"/><rect x="380" y="226" width="60" height="70" rx="30" fill="'+s.glass+'"/>';}
function sceneSvg(s,veil){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+s.skyTop+'"/><stop offset="1" stop-color="'+s.skyBottom+'"/></linearGradient><linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0.3" stop-color="#0b1620" stop-opacity="0"/><stop offset="1" stop-color="#0b1620" stop-opacity="'+(veil==null?.62:veil)+'"/></linearGradient></defs><rect width="600" height="400" fill="url(#s)"/><circle cx="500" cy="80" r="34" fill="#fff8e6" opacity="0.85"/>'+building(s)+'<rect y="332" width="600" height="68" fill="'+s.ground+'"/><rect x="170" y="352" width="260" height="20" rx="10" fill="#ffffff" opacity="0.45"/>'+palm(96,340,150)+palm(520,344,120)+'<rect width="600" height="400" fill="url(#v)"/></svg>';}
function uri(svg){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);}
var PHOTOS=SCENES.map(function(s){return uri(sceneSvg(s));});
NS.samplePhoto=function(i){return PHOTOS[((i%8)+8)%8];};
NS.PHOTO_COUNT=8;
NS.simulatedPhoto=function(i){var b=SCENES[((i%8)+8)%8],s={};for(var k in b)s[k]=b[k];for(var d in DUSK)s[d]=DUSK[d];return uri(sceneSvg(s,.45));};
NS.money=function(n){return '$'+n.toLocaleString('en-US');};
})(window.IDXAI=window.IDXAI||{});
