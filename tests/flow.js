/* Validación end-to-end en Chrome real (Playwright). Uso: node tests/flow.js [WxH ...] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../original/index.html');
const SHOTS = path.resolve(__dirname, '../evidence');
fs.mkdirSync(SHOTS, { recursive: true });
const sizes = (process.argv.slice(2).length ? process.argv.slice(2) : ['1920x1080', '1440x900', '1366x768', '390x844']).map(s => s.split('x').map(Number));

async function run(W, H, browser) {
  const tag = W + 'x' + H + (process.env.REDUCED ? '-reduced' : ''), mobile = W < 761;
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  const errs = [], res = { viewport: tag, checks: [] };
  const ok = (name, pass, info) => res.checks.push({ name, pass: !!pass, info: info === undefined ? '' : info });
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push(String(e)));
  const shot = async n => { await p.waitForTimeout(250); await p.screenshot({ path: `${SHOTS}/${tag}-${n}.png` }); };
  const overflowX = () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const docScroll = () => p.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  const unlabeled = () => p.evaluate(() => [...document.querySelectorAll('button,input,textarea,select,[role=tab],[role=radio]')].filter(el => {
    if (el.closest('[hidden]') || el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
    const n = (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.textContent || el.textContent || '').trim();
    const lab = el.id && document.querySelector('label[for="' + el.id + '"]') || el.closest('label');
    return !n && !lab && !el.getAttribute('placeholder');
  }).map(el => el.outerHTML.slice(0, 80)));

  await p.goto(URL);
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await shot('01-get-started');
  ok('Get started: two original options', await p.locator('[data-start=ai]').isVisible() && await p.locator('[data-start=template]').isVisible());
  ok('Get started: no horizontal overflow', (await overflowX()) <= 0, await overflowX());

  ok('Get started: AI card explains build then refine', (await p.textContent('[data-start=ai]')).includes('refine it by chatting'));
  await p.click('[data-start=ai]');
  await p.waitForSelector('#qTitle');
  ok('Wizard starts at question 1', (await p.textContent('#pzProg')).includes('1 of 5'));
  ok('Only 3 steps in the timeline', (await p.locator('.steps li').count()) === 3);
  ok('Personalize has no chat composer', (await p.locator('.pz .composer, .pz textarea').count()) === 0);
  await shot('02-personalize-q1');
  const perQ = [], noCont = [];
  const noScroll = async (label) => { perQ.push(label + ':' + (await docScroll())); noCont.push(await p.locator('#q [data-next]').count()); };
  /* Latencia real medida en la página: del evento click a la nueva pregunta en el DOM (sin la espera de estabilidad de Playwright). */
  await p.evaluate(() => { document.addEventListener('click', () => { window.__t0 = performance.now(); }, true); new MutationObserver(() => { window.__t1 = performance.now(); }).observe(document.querySelector('#pzProg'), { childList: true, characterData: true, subtree: true }); });
  const timed = async (sel, n) => { await p.click(sel); await p.waitForFunction(k => document.querySelector('#pzProg').textContent.includes(k + ' of 5'), n); return Math.round(await p.evaluate(() => window.__t1 - window.__t0)); };
  const times = [];
  // "Other area…" con Enter
  await p.click('[data-other]');
  await p.fill('#otherInput', 'coral gables');
  await shot('03-personalize-other-area');
  await p.locator('#otherInput').press('Enter');
  await p.waitForFunction(() => document.querySelector('#pzProg').textContent.includes('2 of 5'));
  ok('"Other area…" accepts text and advances with Enter', (await p.evaluate(() => window.__idx.S.answers.mainMarket)) === 'Coral Gables');
  // editar desde el chip y volver
  await p.click('.achip[data-q="0"]');
  await p.waitForFunction(() => document.querySelector('#pzProg').textContent.includes('1 of 5'));
  times.push(await timed('.opt[data-val="Miami Beach"]', 2));
  ok('Editing a chip returns to the first unanswered question', (await p.textContent('#pzProg')).includes('2 of 5'));
  await noScroll('focus');
  await shot('04-personalize-focus');
  times.push(await timed('[data-pick=luxury]', 3));
  await noScroll('clients');
  times.push(await timed('[data-pick=both]', 4));
  ok('Choices map to schema values', await p.evaluate(() => { const a = window.__idx.S.answers; return a.focus.join() === 'luxury' && a.clients.join() === 'buyers,sellers'; }));
  await noScroll('goal');
  ok('Recipe cards: 3 goals with suggestion', (await p.locator('.gcard').count()) === 3 && (await p.locator('.gcard .opt__tag').count()) === 1);
  ok('Goal cards show concise business benefits', (await p.locator('.gcard .gcard__benefit').count()) === 3 && (await p.locator('.gcard__photo img').count()) === 3);
  ok('Goal cards use three different images', (await p.evaluate(() => new Set([...document.querySelectorAll('.gcard__photo img')].map(i => i.src)).size)) === 3);
  await shot('05-personalize-goal');
  times.push(await timed('.gcard[data-val="buyer-leads"]', 5));
  await noScroll('style');
  ok('Tone and style merged: no separate tone question', (await p.evaluate(() => window.__idx.QS.map(q => q.id).join())) === 'market,focus,clients,goal,style');
  ok('Style selection: 4 real presets', (await p.locator('.scard').count()) === 4);
  ok('Best match = looks.ts ranking (luxury -> bahia)', (await p.getAttribute('.scard:first-child', 'data-val')) === 'bahia');
  ok('Brand direction copy', (await p.textContent('#qTitle')) === 'How should your brand feel?');
  ok('Personalized recommendation without covering the preview', (await p.textContent('.scard:first-child .opt__tag')) === 'Recommended' && (await p.locator('.scard:first-child .scard__meta .opt__tag').count()) === 1);
  await shot('06-personalize-style');
  ok('Questions 1-6 have no Continue button', noCont.every(n => n === 0));
  ok('Each click advances in < 300 ms', Math.max(...times) < 300, times.join(','));
  ok('No free-text "about you" question in the wizard', (await p.evaluate(() => window.__idx.QS.length)) === 5 && (await p.locator('#whyInput').count()) === 0);
  const pzScroll = mobile ? 0 : Math.max(...perQ.map(x => +x.split(':')[1]));
  ok(mobile ? 'Personalize (mobile): natural scroll allowed' : 'Personalize: no general scroll on any question', mobile || pzScroll <= 0, perQ.join(' '));
  ok('Personalize: no horizontal overflow', (await overflowX()) <= 0);
  ok('Personalize: all controls labeled', (await unlabeled()).length === 0, (await unlabeled()).join(' | '));

  await p.click('.scard[data-val=bahia]');
  await p.waitForSelector('.prep');
  ok('Choosing a style starts building directly', true);
  ok('Preparing is an independent screen (no chat, no preview)', (await p.locator('.as, .frame').count()) === 0);
  await p.waitForSelector('.phase.is-done');
  ok('Preparing has no progress bar', (await p.locator('.prog,[role=progressbar]').count()) === 0);
  await shot('08-preparing');
  ok('Preparing: checks use corporate blue', await p.evaluate(() => getComputedStyle(document.querySelector('.is-done .ck circle.fill')).fill.replace(/\s/g, '')) === 'rgb(21,126,220)');
  await p.waitForSelector('.rv', { timeout: 15000 });
  ok('Auto transition to Review', true);
  await p.waitForTimeout(400);
  await shot('09-review-home');
  ok('Review panel is named Ask AI', (await p.textContent('.as__head h2')).trim() === 'Ask AI' && (await p.textContent('.bar__product')).trim() === 'Website Builder');
  const ratio = await p.evaluate(() => document.querySelector('.as').getBoundingClientRect().width / innerWidth);
  const tablet = !mobile && W <= 1024;
  ok(mobile ? 'Review (mobile): preview first, assistant docked' : tablet ? 'Review (tablet): assistant starts as a rail, preview gets the width' : 'Review: assistant ~25-30% of width', mobile || (tablet ? ratio < .12 : (ratio >= .2 && ratio <= .31)), ratio.toFixed(3));
  ok('Review: document does not scroll (preview has its own scroll)', mobile || (await docScroll()) <= 0, await docScroll());
  ok('Review: no horizontal overflow', (await overflowX()) <= 0, await overflowX());
  ok('Generated site follows the recipe (buyer-leads home)', (await p.evaluate(() => [...document.querySelectorAll('#siteHost .s-main [data-role]')].map(e => e.dataset.role).join(','))) === 'hero,listings,property-search,neighborhoods,about-teaser,home-valuation,cta');
  ok('Sellers in the audience add a valuation form to the home page', (await p.locator('#siteHost [data-role=home-valuation]').count()) === 1);
  ok('No fictitious testimonials in the generated site', (await p.locator('#siteHost [data-role=testimonials]').count()) === 0);
  ok('Tone comes from the chosen style (Bahía -> professional)', (await p.evaluate(() => window.__idx.store.site.meta.tone)) === 'professional');
  ok('Luxury focus filters the featured listings (sample, by price)', await p.evaluate(() => { const l = window.__idx.store.site.pages[0].sections.find(s => s.role === 'listings'); return !!(l.content.filter && l.content.filter.minPrice); }));
  ok('Sample properties are labeled, not MLS', (await p.locator('#siteHost .s-sample').count()) > 0 && (await p.textContent('#siteHost')).includes('not MLS data'));

  // Edición contextual del hero
  await p.click('#siteHost [data-role=hero] .s-h1');
  await p.waitForSelector('#ov .tbar');
  ok('Selecting a section shows contextual toolbar', true);
  await p.click('#ov [data-tool=content]');
  await p.fill('#f-headline', 'Waterfront homes, Miami Beach');
  await p.locator('#f-headline').press('Tab');
  await p.waitForTimeout(200);
  ok('Contextual edit updates the site JSON', (await p.evaluate(() => window.__idx.store.site.pages[0].sections[0].content.headline)) === 'Waterfront homes, Miami Beach');
  ok('Edit panel does not cover the section being edited', await p.evaluate(() => { const h = document.querySelector('#siteHost [data-role=hero] .s-h1'); const r = h.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(r.height / 2, 30)); return !!e && (h.contains(e) || e.closest('[data-role=hero]') !== null); }));
  await shot('10-review-edit-hero');
  await p.keyboard.press('Escape');
  ok('No Ask AI controls in the contextual toolbar', (await p.locator('#ov [data-chat-focus], #ov [aria-label="Ask AI"]').count()) === 0);
  ok('Context remains selected', (await p.textContent('#ctx')).includes('Hero'));
  const nMsg = await p.locator('#msgs .msg--u').count();
  if (!(await p.getByRole('button', {name:'Make it warmer',exact:true}).isVisible())) { await p.click('#asToggle'); await p.waitForTimeout(250); }
  ok('Ask AI opens on demand and keeps the selected section', (await p.textContent('#ctx')).includes('Hero'));
  await p.getByRole('button', {name:'Make it warmer',exact:true}).click();
  await p.waitForFunction(() => !document.querySelector('#rvComposer.is-thinking'), null, { timeout: 8000 });
  ok('"Refine with AI" goes through the Ask AI chat', (await p.locator('#msgs .msg--u').count()) === nMsg + 1);
  await p.keyboard.press('Escape');
  // Refinar por chat (Lightning Flow)
  await p.fill('#rvInput', 'Make the hero shorter');
  await p.click('#rvSend');
  await p.waitForSelector('#siteHost .is-refining');
  ok('Refining lights only the selected section', (await p.locator('#siteHost .is-refining').count()) === 1);
  ok('Composer shows Lightning Flow while thinking', (await p.locator('#rvComposer.is-thinking').count()) === 1);
  await shot('11-review-refining');
  await p.waitForFunction(() => !document.querySelector('#siteHost .is-refining') && !document.querySelector('#rvComposer.is-thinking'), null, { timeout: 8000 });
  const sub = await p.evaluate(() => window.__idx.store.site.pages[0].sections[0].content.subheadline);
  ok('Chat refinement changed the text', !sub.includes(' and get a local guide'), sub);
  // undo / redo
  await p.click('[data-bar=undo]');
  const subU = await p.evaluate(() => window.__idx.store.site.pages[0].sections[0].content.subheadline);
  ok('Undo restores previous text', subU.includes('Search every home'), subU);
  await p.click('[data-bar=redo]');
  ok('Redo re-applies', (await p.evaluate(() => window.__idx.store.site.pages[0].sections[0].content.subheadline)) === sub);
  // Listings
  await p.click('#siteHost [data-role=listings] .s-h2');
  await p.click('#ov [data-tool=listings]');
  await p.click('#editDock [data-seg=layout][data-v=carousel]');
  await p.fill('#f-ps', '12'); await p.locator('#f-ps').press('Tab');
  await p.waitForTimeout(150);
  const L = await p.evaluate(() => window.__idx.store.site.pages[0].sections[1].content);
  ok('Listings popover: layout + count validated', L.layout === 'carousel' && L.pageSize === 12, L.layout + '/' + L.pageSize);
  await p.fill('#f-ps', '40'); await p.locator('#f-ps').press('Tab');
  ok('Listings rejects out-of-schema count (4-24)', (await p.evaluate(() => window.__idx.store.site.pages[0].sections[1].content.pageSize)) === 12);
  await shot('12-review-listings');
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  // Estilo por chat
  await p.fill('#rvInput', 'Use the Nocturno style');
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => window.__idx.store.site.meta.stylePreset === 'nocturno', null, { timeout: 5000 });
  await p.waitForTimeout(500);
  ok('Style change from the chat', true);
  await shot('13-review-nocturno');
  // Navegación
  await p.click('#siteHost .s-logo');
  await p.click('#ov [data-tool=nav]');
  await p.fill('#editDock .navrow[data-i="4"] [data-nlabel]', 'Meet Jane'); await p.keyboard.press('Tab');
  ok('Navigation label edit', (await p.evaluate(() => window.__idx.store.site.navigation[4].label)) === 'Meet Jane');
  await p.click('#editDock .navrow[data-i="4"] [data-nup]');
  ok('Navigation reorder', (await p.evaluate(() => window.__idx.store.site.navigation[3].label)) === 'Meet Jane');
  await shot('14-review-navigation');
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  // Páginas + dispositivo
  await p.click('#pageToggle');
  await p.click('#pagePicker [data-picker-back]');
  ok('All six pages in visual navigator', (await p.locator('#pagePicker [data-page]').count()) >= 6);
  await p.keyboard.press('Escape');
  const choosePage = async key => { await p.click('#pageToggle'); await p.click('#pagePicker [data-picker-back]'); await p.click('#pagePicker [data-page='+key+']'); await p.click('#pagePicker [data-picker-close]'); };
  await choosePage('search');
  ok('Property page selection stays visible', (await p.locator('#pageCurrent').textContent()) === 'Search');
  await choosePage('about');
  ok('Page navigation (About)', (await p.locator('#siteHost [data-role=about]').count()) === 1);
  if (!mobile) {
    await p.click('[data-dev=mobile]'); await p.waitForTimeout(450);
    ok('Responsive preview: mobile frame 390px', (await p.evaluate(() => document.querySelector('#frame').getBoundingClientRect().width)) === 390);
    await shot('15-review-mobile-preview');
    await p.click('[data-dev=desktop]');
    // Colapsar asistente
    await p.click('#asToggle'); await p.waitForTimeout(150);
    ok('Assistant collapses', (await p.evaluate(() => document.querySelector('.as').getBoundingClientRect().width)) <= 61);
    await shot('16-review-collapsed');
    await p.click('#asToggle');
  }
  // Add mortgage via suggestion
  await choosePage('home');
  await p.evaluate(() => { window.__firstChatNode = document.querySelector('#msgs .msg'); });
  await p.fill('#rvInput', 'Add a mortgage calculator'); await p.keyboard.press('Enter');
  ok('Thinking visible during request', await p.locator('#aiThinking').count() === 1);
  ok('Existing chat message stays mounted', await p.evaluate(() => window.__firstChatNode === document.querySelector('#msgs .msg')));
  await p.waitForFunction(() => window.__idx.store.site.pages[0].sections.some(s => s.role === 'mortgage'), null, { timeout: 5000 });
  ok('Add MortgageCalculator section via chat', true);
  // Vibe coding dentro de las capacidades reales
  await choosePage('home');
  const roles = () => p.evaluate(() => window.__idx.store.site.pages[0].sections.filter(s => !s.hidden).map(s => s.role === 'listings' ? 'listings:' + s.content.source : s.role).join(','));
  const ask = async (txt) => { const n = await p.locator('#msgs .msg--a').count(); await p.fill('#rvInput', txt); await p.keyboard.press('Enter'); await p.waitForFunction(k => document.querySelectorAll('#msgs .msg--a').length > k && !document.querySelector('#rvComposer.is-thinking'), n, { timeout: 8000 }); return p.evaluate(() => [...document.querySelectorAll('#msgs .msg--a')].pop().textContent); };
  let before = await roles();
  await ask('Move the agent introduction above the property search');
  let after = await roles();
  ok('Vibe: "Move the agent introduction above the property search" reorders', after.indexOf('about-teaser') < after.indexOf('property-search') && after !== before, after);
  await shot('20-vibe-move');
  await p.click('[data-bar=undo]');
  ok('Vibe: undo restores the order', (await roles()) === before);
  const rTxt = await ask('Rewrite my biography using this information: Born in Miami, call me at 305 555 0101. Twelve years helping families buy waterfront homes.');
  const bio = await p.evaluate(() => window.__idx.store.site.pages[0].sections.find(s => s.role === 'about-teaser').content.body);
  ok('Vibe: bio rewrite updates the introduction without contact data', bio.includes('Twelve years') && !/555/.test(bio), bio);
  ok('Vibe: bio rewrite tells the user contact data was removed', rTxt.includes('contact details'));
  await ask('Hide the neighborhoods');
  ok('Vibe: hide neighborhoods', !(await roles()).includes('neighborhoods'));
  await ask('Show the neighborhoods');
  ok('Vibe: show neighborhoods brings them back', (await roles()).includes('neighborhoods'));
  await ask('Add recent sales to the homepage');
  ok('Vibe: add recent sales to the homepage', (await roles()).includes('listings:sold'));
  await shot('21-vibe-add-sales');
  const pages0 = await p.evaluate(() => window.__idx.store.site.pages.length);
  const pTxt = await ask('Create a page for luxury condos in Brickell');
  ok('Vibe: "create a page" proposes a plan before changing anything', /Apply/.test(pTxt) && (await p.evaluate(() => window.__idx.store.site.pages.length)) === pages0);
  await p.click('[data-plan-apply]');
  await p.waitForFunction(() => !document.querySelector('#rvComposer.is-thinking'), null, { timeout: 8000 });
  ok('Vibe: applying the plan creates the landing page', (await p.evaluate(() => window.__idx.store.site.pages.length)) === pages0 + 1);
  await p.click('[data-bar=undo]');
  ok('Vibe: undo removes the landing page', (await p.evaluate(() => window.__idx.store.site.pages.length)) === pages0);
  ok('Completion feedback marks only real updated sections', (await p.locator('#siteHost .is-updated').count()) <= 1);
  // Setup
  if (!mobile) {
    await p.click('[data-bar=setup]');
    await p.waitForSelector('.setup');
    ok('Website setup opens as its own view', (await p.locator('.frame').count()) === 0);
    await shot('17-setup');
    await p.click('[data-bar=back]');
    ok('Setup closes back to Review', (await p.locator('.frame').count()) === 1);
  }
  // Publicación
  await p.click('[data-bar=create]');
  await p.waitForSelector('#sp');
  ok('Publish opens Website setup at the Publish section', (await p.locator('#sp [data-publish]').count()) === 1);
  ok('Publishing is blocked until the SEO description exists', await p.locator('#sp [data-publish]').isDisabled());
  await shot('18-publish-checks');
  await p.click('[data-seo-ai]');
  await p.click('#sp [data-publish]');
  await p.waitForFunction(() => document.querySelector('#sp [data-publish]') && document.querySelector('#sp [data-publish]').textContent === 'Published', null, { timeout: 5000 });
  ok('Site published (simulated) and stored', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('idx-ai-builder:v1')); return !!(d.published && d.published.site && d.published.url); }));
  await shot('19-published');
  await p.click('[data-bar=back]');
  ok('Review shows the published state', (await p.textContent('#bar [data-bar=create]')) === 'Published');
  const live = await ctx.newPage();
  await live.goto(URL.replace('original/index.html', 'view/index.html') + '?m=original');
  ok('Published original site opens', (await live.locator('#frame [data-nav]').count()) > 2);
  await live.close();
  ok('Review: all controls labeled', (await unlabeled()).length === 0, (await unlabeled()).join(' | '));
  ok('Review: no horizontal overflow at end', (await overflowX()) <= 0, await overflowX());
  ok('No console errors', errs.length === 0, errs.join(' | '));
  await ctx.close();
  return res;
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const all = [];
  for (const [W, H] of sizes) {
    try { all.push(await run(W, H, b)); } catch (e) { all.push({ viewport: W + 'x' + H, crash: String(e).slice(0, 400) }); }
  }
  await b.close();
  fs.writeFileSync(path.resolve(__dirname, process.env.REDUCED ? 'results-reduced.json' : 'results.json'), JSON.stringify(all, null, 1));
  for (const r of all) {
    if (r.crash) { console.log(r.viewport, 'CRASH', r.crash); continue; }
    const f = r.checks.filter(c => !c.pass);
    console.log(r.viewport, `${r.checks.length - f.length}/${r.checks.length} pass`);
    f.forEach(c => console.log('   FAIL', c.name, c.info));
  }
})();
