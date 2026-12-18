const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const URL = 'file://' + path.resolve(__dirname, '../original/index.html');
const SHOTS = path.resolve(__dirname, '../evidence/scenarios');
const sizes = (process.argv.slice(2).length ? process.argv.slice(2) : ['1440x900']).map(s => s.split('x').map(Number));
fs.mkdirSync(SHOTS, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let total = 0, failed = 0;
  for (const [W, H] of sizes) {
    const tag = W + 'x' + H, results = [];
    const ok = (name, cond, info) => { results.push(name); total++; if (!cond) { failed++; console.log('   FAIL ' + name + (info !== undefined ? ' — ' + info : '')); } };
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(String(e)));
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(URL);
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await p.click('[data-start=ai]');
    await p.click('.opt[data-val="Miami Beach"]');
    await p.click('[data-pick=luxury]');
    await p.click('[data-pick=buyers]');
    await p.click('.gcard[data-val="buyer-leads"]');
    await p.click('.scard[data-val=bahia]');
    await p.waitForSelector('.rv', { timeout: 20000 });
    await p.waitForTimeout(500);

    const site = () => p.evaluate(() => JSON.parse(JSON.stringify(window.__idx.store.site)));
    const homeRoles = async () => (await site()).pages[0].sections.filter(s => !s.hidden).map(s => s.role);
    const pageKinds = async () => (await site()).pages.map(x => x.kind);
    const shot = n => p.screenshot({ path: `${SHOTS}/${tag}-${n}.png` });
    const openChat = async () => { if (!(await p.locator('#rvInput').isVisible()) || (W < 761 && !(await p.locator('#rv.is-chat-open').count()))) { await p.click('#asToggle'); await p.waitForTimeout(200); } };
    const idle = () => p.waitForFunction(() => !document.querySelector('#rvComposer.is-thinking'), null, { timeout: 8000 });
    const ask = async t => {
      await openChat();
      const n = await p.locator('#msgs .msg--a').count();
      await p.fill('#rvInput', t);
      await p.keyboard.press('Enter');
      await p.waitForFunction(k => document.querySelectorAll('#msgs .msg--a').length > k, n, { timeout: 8000 });
      await idle();
      return p.evaluate(() => [...document.querySelectorAll('#msgs .msg--a')].pop().innerText);
    };
    const apply = async () => { await p.click('#msgs [data-plan-apply]'); await idle(); await p.waitForTimeout(250); };
    const undo = async () => { await p.click('[data-bar=undo]'); await p.waitForTimeout(250); };
    const optionCount = () => p.locator('#ctx button').count();
    const pages0 = (await pageKinds()).length;

    // 1. International buyers: structural -> plan -> apply -> undo
    let txt = await ask('I want more international buyers');
    ok('1 International: proposes a short plan first', /Apply/.test(txt) && (await pageKinds()).length === pages0);
    await apply();
    let k = await pageKinds();
    ok('1 International: creates the International Buyers page', k.includes('international-buyers') && k.length === pages0 + 1, k.join());
    ok('1 International: page is linked in the menu', (await site()).navigation.some(n => /International/.test(n.label)));
    ok('1 International: switches the preview to the new page', (await p.textContent('#siteHost')).includes('from abroad'));
    await shot('01-international');
    await undo();
    ok('1 International: undo removes page and menu link', (await pageKinds()).length === pages0 && !(await site()).navigation.some(n => /International/.test(n.label)));

    // 2. Waterfront
    txt = await ask('Highlight waterfront properties');
    ok('2 Waterfront: proposes a plan', /Apply/.test(txt));
    await apply();
    let s = await site();
    const lst = s.pages[0].sections.find(x => x.role === 'listings');
    ok('2 Waterfront: listings filtered to waterfront homes', !!(lst && lst.content.filter && lst.content.filter.waterfront));
    ok('2 Waterfront: hero speaks about waterfront', /waterfront/i.test(s.pages[0].sections[0].content.headline));
    await shot('02-waterfront');
    await undo();
    s = await site();
    ok('2 Waterfront: undo restores the filter', !(s.pages[0].sections.find(x => x.role === 'listings').content.filter || {}).waterfront);

    // 3. Sellers
    txt = await ask('I want to attract homeowners who want to sell');
    ok('3 Sellers: proposes a plan', /Apply/.test(txt));
    await apply();
    let r = await homeRoles();
    ok('3 Sellers: valuation comes right after the hero', r[1] === 'home-valuation', r.join());
    ok('3 Sellers: hero CTA leads to valuation', /worth/i.test((await site()).pages[0].sections[0].content.ctaLabel || ''));
    await shot('03-sellers');
    await undo();
    ok('3 Sellers: undo restores the home', (await homeRoles())[1] !== 'home-valuation');

    // 4. Development: question with options + free text
    txt = await ask('Promote a new development');
    ok('4 Development: asks for the name', /called|name/i.test(txt));
    ok('4 Development: options are contextual help', (await optionCount()) >= 1);
    ok('4 Development: free text stays available', await p.locator('#rvInput').isEditable());
    txt = await ask('Harbor Point Residences');
    ok('4 Development: free-text answer leads to a plan', /Harbor Point Residences/.test(txt) && /Apply/.test(txt));
    await apply();
    s = await site();
    ok('4 Development: creates its page with the given name', s.pages.some(x => /Harbor Point/.test(x.title)), s.pages.map(x => x.title).join());
    ok('4 Development: home gets a teaser', s.pages[0].sections.some(x => x.role === 'developments'));
    await shot('04-development');
    await undo();
    ok('4 Development: undo removes page and teaser', !(await site()).pages.some(x => /Harbor Point/.test(x.title)) && !(await homeRoles()).includes('developments'));

    // 5. Campaign / open house
    txt = await ask('Create a campaign for an open house');
    ok('5 Open house: asks when', /when/i.test(txt));
    const opt = p.locator('#ctx button').first();
    await opt.click(); await idle();
    txt = await p.evaluate(() => [...document.querySelectorAll('#msgs .msg--a')].pop().innerText);
    ok('5 Open house: option answer leads to a plan', /Apply/.test(txt));
    await apply();
    s = await site();
    ok('5 Open house: campaign page with date', s.pages.some(x => x.sections.some(y => y.role === 'campaign' && y.content.when)));
    await shot('05-open-house');
    await undo();
    ok('5 Open house: undo removes the campaign', !(await site()).pages.some(x => x.sections.some(y => y.role === 'campaign')));

    // 6. Feature a listing: simple -> applied directly
    txt = await ask('Feature my new listing at 12 Coral Reef Way');
    s = await site();
    ok('6 Feature: applied directly (no plan)', !/Apply/.test(txt) && s.pages[0].sections[0].content.featured === 4, s.pages[0].sections[0].content.featured);
    ok('6 Feature: hero shows the property', (await p.textContent('#siteHost [data-role=hero]')).includes('12 Coral Reef Way'));
    await shot('06-feature');
    await undo();
    ok('6 Feature: undo restores the hero', (await site()).pages[0].sections[0].content.featured == null);

    // 7. New market
    txt = await ask('Focus my site on Fort Lauderdale');
    ok('7 Market: proposes a plan', /Apply/.test(txt));
    await apply();
    s = await site();
    ok('7 Market: hero and SEO use the new market', /Fort Lauderdale/.test(s.pages[0].sections[0].content.headline + s.pages[0].sections[0].content.eyebrow) && s.answers.mainMarket === 'Fort Lauderdale');
    ok('7 Market: no invented neighborhoods for an unknown market', !s.pages[0].sections.some(x => x.role === 'neighborhoods' && !x.hidden));
    await shot('07-market');
    await undo();
    ok('7 Market: undo restores Miami Beach', (await site()).answers.mainMarket === 'Miami Beach');

    // Extra: real review + landing page
    txt = await ask('Add a client review');
    ok('Review: asks for the client words', /review|words|quote/i.test(txt));
    await ask('"Jane found our condo in two weeks." — Ana and Luis');
    ok('Review: added with the real quote, not sample', (await site()).pages.some(x => x.sections.some(y => y.role === 'testimonials' && JSON.stringify(y.content).includes('two weeks'))));
    await undo();
    txt = await ask('Create a page for luxury condos in Brickell');
    ok('Landing: plan for the page', /Apply/.test(txt));
    await apply();
    ok('Landing: page created', (await site()).pages.length === pages0 + 1);
    await undo();

    // Context: section selected stays as context; simple command applies directly
    await p.click('#siteHost [data-role=hero] .s-h1');
    await p.keyboard.press('Escape');
    txt = await ask('Make it shorter');
    ok('Context: selected section stays as chat context', (await p.textContent('#ctx')).includes('Hero'));
    ok('Context: pending plans never block free text', (await p.locator('#rvInput').isEditable()));
    // Suggestions adapt
    await p.keyboard.press('Escape');
    await p.click('#siteHost .s-footer, #siteHost footer').catch(() => {});
    const sug = await p.evaluate(() => [...document.querySelectorAll('#ctx button')].map(b => b.textContent).join('|'));
    ok('Suggestions are business goals, max 3', sug.split('|').filter(Boolean).length <= 3, sug);

    ok('No console or page errors', errors.length === 0, errors.join(' / '));
    console.log(`${tag} scenarios ${results.length - failed}/${results.length} pass`);
    failed = 0;
    await ctx.close();
  }
  await browser.close();
})().catch(e => { console.log('CRASH ' + e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
