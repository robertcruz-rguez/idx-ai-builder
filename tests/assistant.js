const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ROOT = 'file://' + path.resolve(__dirname, '..', 'index.html');
const SHOTS = process.env.SHOTS || '';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (extra ? ' — ' + extra : '')); }
}

async function fresh(ctx, query) {
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(String(e)));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(ROOT + (query || ''));
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  p.errors = errors;
  return p;
}
async function idle(p) { await p.waitForFunction(() => !window.__idx.S.busy, null, { timeout: 8000 }); await p.waitForTimeout(60); }
async function say(p, text) { await idle(p); await p.fill('#rvInput', text); await p.keyboard.press('Enter'); await p.waitForTimeout(80); await idle(p); }
async function chip(p, label) { await idle(p); await p.locator('#ctx .sug', { hasText: label }).first().click(); await p.waitForTimeout(80); await idle(p); }
const step = p => p.evaluate(() => window.__idx.S.setupFlow && window.__idx.S.setupFlow.step);
const lastMsg = p => p.evaluate(() => { const m = window.__idx.S.msgs; return m[m.length - 1].t; });
const progress = p => p.locator('.setup-progress__top span').textContent();
const site = p => p.evaluate(() => window.__idx.store.site);
async function generated(p) { await p.waitForFunction(() => window.__idx.S.setupFlow && window.__idx.S.setupFlow.generated, null, { timeout: 8000 }); await idle(p); }

(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const [w, h, tag] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    console.log('\n[' + tag + ']');

    let p = await fresh(ctx);
    ok('entry: both labels present', (await p.textContent('.start__cards')).includes('Launch your site') && (await p.textContent('.start__cards')).includes('Help me create my site'));
    await p.locator('.pick.is-disabled').click();
    ok('entry: second card does nothing', (await p.evaluate(() => window.__idx.S.screen)) === 'start' && await p.locator('.pick.is-disabled[aria-disabled=true]').count() === 1);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${tag}-01-start.png` });
    await p.click('[data-start=ai]');
    ok('progress starts at 0', (await progress(p)).trim() === '0 of 4 completed');
    ok('preview hidden until confirmed', await p.locator('.pv-pending').count() === 1 && await p.locator('#siteHost .s-hdr').count() === 0);
    ok('no theme, save or preview actions before generation', await p.locator('#bar [data-bar]').count() === 0);
    ok('asks for name first', (await step(p)) === 'name');
    await say(p, 'Jane');
    ok('rejects a single name', (await lastMsg(p)).includes('first and last name'));
    await say(p, 'Jane Rivera');
    ok('directory match shown for confirmation', (await step(p)) === 'confirm-match' && (await lastMsg(p)).includes('Is this you'));
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${tag}-02-match.png` });
    await chip(p, 'Yes');
    ok('complete record skips to photo', (await step(p)) === 'photo' && (await progress(p)).trim() === '1 of 4 completed');
    await chip(p, 'Use this photo');
    ok('listings question offered with three sources', (await step(p)) === 'listings' && await p.locator('#ctx .sug').count() === 3);
    await chip(p, 'Brokerage listings');
    ok('summary before generation', (await step(p)) === 'summary' && (await p.evaluate(() => window.__idx.S.msgs.slice(-1)[0].steps.join('|'))).includes('Coastal Realty Group'));
    ok('nothing generated before confirmation', !(await p.evaluate(() => window.__idx.S.setupFlow.generated)));
    await chip(p, 'Create my website');
    await generated(p);
    let s = await site(p);
    ok('site uses the confirmed agent', s.profile.name === 'Jane Rivera' && s.profile.source === 'directory');
    ok('brokerage reaches the site', s.brokerage && s.brokerage.name === 'Coastal Realty Group' && (await p.textContent('#siteHost .s-logo')).includes('Coastal Realty Group'));
    ok('brokerage branding preset applied', s.meta.stylePreset === 'bahia');
    ok('directory photo rendered', await p.locator('#siteHost .s-hero__fig img[src^="data:image/svg"], #siteHost .s-portrait--photo img').count() > 0);
    ok('listing source attached', s.listingSource.homes.length === 8);
    ok('progress complete', await p.evaluate(() => Object.values(window.__idx.S.setupFlow.done).every(Boolean)));
    ok('no theme button after generation', await p.locator('#bar [data-bar=theme]').count() === 0 && await p.locator('#bar [data-bar=create]').count() === 1);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${tag}-03-draft.png` });
    await say(p, 'change my phone to 305 555 0000');
    ok('chat edits profile after setup', (await site(p)).profile.phone === '305 555 0000', await lastMsg(p));
    await say(p, 'use the nocturno style');
    ok('visual style stays locked', (await site(p)).meta.stylePreset === 'bahia' && (await lastMsg(p)).includes('can’t be changed'));
    await say(p, 'undo');
    ok('undo reverts profile edit', (await site(p)).profile.phone === '+1 (305) 555-0142');
    await p.reload(); await p.waitForTimeout(200);
    ok('resume card for finished draft', (await p.textContent('.start__resume')).includes('Website draft'));
    await p.click('[data-start=resume]'); await p.waitForTimeout(200);
    ok('resume keeps brokerage and site', (await site(p)).brokerage.name === 'Coastal Realty Group' && (await p.evaluate(() => window.__idx.S.setupFlow.step)) === 'complete');
    ok('no overflow', !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
    ok('no console errors', p.errors.length === 0, p.errors.join(' | '));
    await p.close();

    p = await fresh(ctx);
    await p.click('[data-start=ai]');
    await say(p, 'Marco Diaz');
    await chip(p, 'Yes');
    ok('incomplete record asks only for phone', (await step(p)) === 'field:phone');
    await say(p, '123');
    ok('invalid phone rejected', (await step(p)) === 'field:phone' && (await lastMsg(p)).includes('valid'));
    await say(p, '(786) 555-0101');
    ok('no headshot offers upload or skip', (await step(p)) === 'photo' && await p.locator('#ctx .sug', { hasText: 'Skip for now' }).count() === 1);
    await chip(p, 'Skip for now');
    await chip(p, 'My listings');
    ok('own listings empty explained', (await step(p)) === 'listings' && (await lastMsg(p)).includes('no active listings'));
    await p.reload(); await p.waitForTimeout(200);
    ok('resume card for setup in progress', (await p.textContent('.start__resume')).includes('Setup in progress'));
    await p.click('[data-start=resume]'); await p.waitForTimeout(200);
    ok('resume returns to pending step', (await step(p)) === 'listings' && (await progress(p)).trim() === '2 of 4 completed' && await p.locator('#ctx .sug').count() === 2);
    await chip(p, 'Brokerage listings');
    await chip(p, 'Create my website');
    await generated(p);
    s = await site(p);
    ok('phone entered by agent used', s.profile.phone === '(786) 555-0101' && s.profile.photoUrl === null);
    ok('initials shown without photo', await p.locator('#siteHost .s-portrait span').count() > 0 || await p.locator('#siteHost .s-avatar').count() > 0);
    await p.close();

    p = await fresh(ctx);
    await p.click('[data-start=ai]');
    await say(p, 'John Smith');
    ok('not found is stated, no fabricated record', (await step(p)) === 'not-found' && (await lastMsg(p)).includes('couldn’t find'));
    await chip(p, 'Continue with my details');
    ok('manual path asks email', (await step(p)) === 'field:email');
    await say(p, 'john@example.com');
    await say(p, '+1 305 555 0199');
    const png = path.join(require('os').tmpdir(), 'idx-test-photo.png');
    fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR42mP8z8Dwn4GBgYGJgYEBAA0OAQHpYp1zAAAAAElFTkSuQmCC', 'base64'));
    await idle(p);
    const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('#ctx .sug', { hasText: 'Upload a photo' }).click()]);
    await chooser.setFiles(png);
    await p.waitForFunction(() => window.__idx.S.setupFlow.step === 'listings', null, { timeout: 5000 });
    ok('uploaded photo stored', (await p.evaluate(() => window.__idx.S.setupFlow.agent.photoSource)) === 'upload');
    await chip(p, 'Custom filter');
    await say(p, 'Orlando');
    ok('unknown market rejected', (await step(p)) === 'market' && (await lastMsg(p)).includes('Orlando'));
    await say(p, 'Miami');
    await say(p, '999');
    ok('unknown MLS ID rejected', (await step(p)) === 'mls' && (await lastMsg(p)).includes('didn’t match'));
    await say(p, '3012457');
    ok('valid filter resolves real count', (await step(p)) === 'summary' && (await p.evaluate(() => window.__idx.S.setupFlow.listing.homes.length)) === 1);
    await chip(p, 'Change my details');
    await chip(p, 'Phone');
    await say(p, '+1 305 555 0123');
    ok('correction returns to summary', (await step(p)) === 'summary' && (await p.evaluate(() => window.__idx.S.setupFlow.agent.phone)) === '+1 305 555 0123');
    await chip(p, 'Create my website');
    await generated(p);
    s = await site(p);
    ok('manual profile and upload in site', s.profile.name === 'John Smith' && s.profile.source === 'agent' && /^data:image\/jpeg/.test(s.profile.photoUrl));
    ok('filtered listings in site', s.listingSource.homes.length === 1 && (await p.textContent('#siteHost')).includes('MLS ID 3012457'));
    await p.close();

    p = await fresh(ctx);
    await p.click('[data-start=ai]');
    await say(p, 'Laura Chen');
    ok('several matches offered', (await step(p)) === 'pick' && await p.locator('#ctx .sug').count() === 3);
    await chip(p, 'Laura Chen-Ortiz');
    ok('picked record shown', (await step(p)) === 'confirm-match' && (await lastMsg(p)).includes('Is this you'));
    await say(p, 'No, that is not me');
    ok('rejecting a match does not use it', (await step(p)) === 'not-found' && !(await p.evaluate(() => window.__idx.S.setupFlow.agent)));
    await p.close();

    p = await fresh(ctx, '?fail=directory');
    await p.click('[data-start=ai]');
    await say(p, 'Jane Rivera');
    ok('directory failure visible', (await step(p)) === 'lookup-error' && (await progress(p)).trim() === '0 of 4 completed');
    await chip(p, 'Try again');
    ok('retry keeps failing honestly', (await step(p)) === 'lookup-error');
    await p.close();

    p = await fresh(ctx, '?fail=mls');
    await p.click('[data-start=ai]');
    await say(p, 'Jane Rivera'); await chip(p, 'Yes'); await chip(p, 'Use this photo'); await chip(p, 'Brokerage listings');
    ok('MLS failure visible, listings not marked done', (await step(p)) === 'listings-error' && !(await p.evaluate(() => window.__idx.S.setupFlow.done.listings)));
    await p.close();

    p = await fresh(ctx, '?fail=generate');
    await p.click('[data-start=ai]');
    await say(p, 'Jane Rivera'); await chip(p, 'Yes'); await chip(p, 'Use this photo'); await chip(p, 'Brokerage listings'); await chip(p, 'Create my website');
    ok('generation failure keeps answers', (await step(p)) === 'generate-error' && !(await p.evaluate(() => window.__idx.S.setupFlow.generated)) && (await p.evaluate(() => window.__idx.S.setupFlow.agent.name)) === 'Jane Rivera');
    ok('no draft actions after failure', await p.locator('#bar [data-bar]').count() === 0);
    await p.close();

    await ctx.close();
  }
  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
