const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ROOT = 'file://' + path.resolve(__dirname, '..');
const SHOTS = path.resolve(__dirname, '../evidence/lab');
fs.mkdirSync(SHOTS, { recursive: true });
const args = process.argv.slice(2);
const models = args.filter(a => !/x/.test(a)).length ? args.filter(a => !/\dx\d/.test(a)) : ['wizard', 'assisted', 'conversational'];
const sizes = (args.filter(a => /\dx\d/.test(a)).length ? args.filter(a => /\dx\d/.test(a)) : ['1440x900']).map(s => s.split('x').map(Number));

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let failedAll = 0;
  for (const [W, H] of sizes) for (const model of models) {
    const tag = `${W}x${H}-${model}`, res = [];
    let failed = 0;
    const ok = (n, c, info) => { res.push(n); if (!c) { failed++; console.log(`   FAIL [${tag}] ${n}` + (info !== undefined ? ' — ' + info : '')); } };
    const ctx = await browser.newContext({ viewport: { width: W, height: H } });
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(String(e)));
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('dialog', d => d.accept());
    const mobile = W <= 760;
    const st = () => p.evaluate(() => window.IDXAI.LAB.APP.st());
    const shot = n => p.screenshot({ path: `${SHOTS}/${tag}-${n}.png` });
    const click = async sel => { await p.locator(sel).first().scrollIntoViewIfNeeded(); await p.click(sel); };
    const next = async () => { await click('[data-act=next]'); await p.waitForTimeout(150); };
    const overflow = () => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

    await p.goto(`${ROOT}/${model}/index.html`);
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await p.waitForTimeout(500);
    ok('Direct URL loads the model', await p.locator('#app').count() === 1);
    ok('Lab tab links back to the Prototype Lab', (await p.getAttribute('.labbar__back', 'href')) === './');

    if (model === 'conversational') {
      await shot('01-start');
      ok('Chat opens with a question and options', await p.locator('.m--a').count() >= 1 && await p.locator('#chatLog [data-act]').count() > 0);
      const say = async t => { await p.fill('#chatIn', t); await p.keyboard.press('Enter'); await p.waitForTimeout(900); };
      await say('I\u2019m a team in Fort Lauderdale, we sell waterfront homes and condos to buyers and international clients');
      let s = await st();
      ok('Free text fills business type, market, specialties and audiences', s.business.type === 'team' && s.business.market === 'Fort Lauderdale' && s.business.specialties.includes('waterfront') && s.business.audiences.includes('international'), JSON.stringify(s.business));
      ok('Does not ask again what it understood', !(await p.locator('.m--a').last().textContent()).includes('Where do you mainly work'));
      await click('#chatLog .m--a:last-of-type [data-act=goal][value="buyer-leads"]');
      await p.waitForTimeout(900);
      ok('Template step shows visual template cards in the chat', await p.locator('#chatLog .tpl').count() >= 2);
      await shot('02-templates');
      await click('#chatLog [data-act=tpl-pick][data-v=palma]');
      await p.waitForTimeout(900);
      ok('Template choice changes the preview', (await st()).template === 'palma' && await p.locator('#frame .site').count() === 1);
      await click('#chatLog [data-act=pers][data-v=friendly]');
      await p.waitForTimeout(300);
      await click('#chatLog [data-act=chat-ok]');
      await p.waitForTimeout(900);
      s = await st();
      ok('Personality sets a matching style', s.personality === 'friendly' && ['coastline', 'terracotta', 'sage-clay', 'palm-grove'].includes(s.style), s.style);
      await shot('03-brand');
      await click('#chatLog [data-act=chat-ok]');
      await p.waitForTimeout(900);
      ok('Pages confirmed', (await st()).chatStep === 'details');
      await click('#chatLog [data-act=chat-ok]');
      await p.waitForTimeout(1600);
      ok('Content drafted from the profile', ((await st()).edits['home:hero:headline'] || '').length > 0);
      await shot('04-content');
      await click('#chatLog [data-act=chat-edit-step][data-v=business]');
      await p.waitForTimeout(500);
      ok('Earlier answers can be edited without restarting', await p.locator('#chatLog .m--a:last-of-type [data-act=biz-type]').count() > 0);
      await click('#chatLog .m--a:last-of-type [data-act=chat-ok]');
      await p.waitForTimeout(900);
      ok('After editing, returns to the first unfinished step', ['content', 'setup'].includes((await st()).chatStep), (await st()).chatStep);
      await click('#chatLog [data-act=open-editor]');
      await p.waitForTimeout(400);
      ok('Chat opens the content editor and preview', await p.locator('.ovl .ce').count() === 1);
      await p.fill('.ovl [data-key="home:hero:headline"]', 'Fort Lauderdale on the water');
      await click('.ovl [data-x]');
      ok('Edits from the editor reach the site', (await st()).edits['home:hero:headline'] === 'Fort Lauderdale on the water');
      await click('#chatLog .m--a:last-of-type [data-act=chat-ok]');
      await p.waitForTimeout(900);
      ok('Moves on to setup', (await st()).chatStep === 'setup');
      await shot('05-setup');
      // setup in chat
      for (let i = 0; i < 8 && (await st()).publish.status !== 'published'; i++) {
        const last = '#chatLog .m--a:last-of-type ';
        if (await p.locator(last + 'input[value=later]').count()) { await p.click(last + 'input[value=later]'); }
        else if (await p.locator(last + '[data-act=ssl]').count()) { await click(last + '[data-act=ssl]'); await p.waitForTimeout(1300); }
        else if (await p.locator(last + '[data-act=idx]').count()) { await click(last + '[data-act=idx]'); await p.waitForTimeout(1100); }
        else if (await p.locator(last + '[data-act=seo-ai]').count()) { await click(last + '[data-act=seo-ai]'); await p.waitForTimeout(200); await click('#chatLog .m--a:last-of-type [data-act=seo-save]'); }
        else if (await p.locator(last + '[data-act=publish]').count()) { await click(last + '[data-act=publish]'); await p.waitForTimeout(3000); }
        await p.waitForTimeout(700);
      }
      ok('Conversation reaches publication', (await st()).publish.status === 'published');
      await shot('06-published');
    } else {
      if (model === 'assisted') {
        ok('Starts with the business profile', (await st()).step === 'business');
        ok('Continue is blocked until required answers', await p.locator('[data-act=next]').isDisabled());
        await click('[data-act=biz-type][data-v=agent]');
        await click('[data-act=biz-spec][data-v=luxury]');
        await click('[data-act=biz-aud][data-v=buyers]');
        await click('[data-act=biz-aud][data-v=international]');
        await click('[data-act=goal][value="buyer-leads"]');
        await shot('01-business');
        await next();
        ok('Recommends a template from the profile', await p.locator('.tpl [data-act=tpl-pick][data-v=nocturno]').count() === 1 && (await p.textContent('.ai-note')).includes('Nocturno'));
        await click('[data-act=chat-open]');
        await p.waitForTimeout(400);
        ok('Continue in chat opens without repeating answered questions', await p.locator('#drawer').count() === 1 && (await st()).chatStep === 'template');
        await p.fill('#chatIn', 'Use your suggestion');
        await p.keyboard.press('Enter');
        await p.waitForTimeout(500);
        ok('A choice made in the chat updates the wizard state', (await st()).template === 'nocturno' && (await st()).chatStep === 'brand');
        await shot('01c-chat');
        await click('[data-act=chat-close]');
        await p.waitForTimeout(300);
        ok('Back to wizard continues at the same point', (await st()).step === 'brand' && await p.locator('#drawer').count() === 0);
        await click('[data-act=goto][data-v=template]');
        if (await p.locator('.ai-note [data-act=tpl-pick]').count()) await click('.ai-note [data-act=tpl-pick]');
      } else {
        ok('Starts with the template, no profile questions', (await st()).step === 'template');
        ok('Continue is blocked until a template is picked', await p.locator('[data-act=next]').isDisabled());
        await click('[data-act=tpl-preview][data-v=palma]');
        await p.waitForTimeout(300);
        ok('Template preview opens with its pages', await p.locator('.ovl [data-pv=about]').count() === 1);
        await click('.ovl [data-pv=about]');
        await shot('01b-template-preview');
        await click('.ovl [data-x]');
        await click('[data-act=tpl-pick][data-v=nocturno]');
      }
      await shot('02-template');
      ok('Template selected', (await st()).template === 'nocturno');
      await next();
      if (model === 'assisted') { await click('[data-act=pers][data-v=luxury]'); ok('Personality picks a matching style', (await st()).style === 'midnight', (await st()).style); }
      await click('[data-act=style][data-v=gallery-white]');
      const fontBefore = await p.evaluate(() => getComputedStyle(document.querySelector('#frame .site')).getPropertyValue('--c-accent'));
      ok('Style changes the preview', fontBefore.trim().toUpperCase() === '#B08D57', fontBefore);
      await click('details.mix summary');
      await p.selectOption('#mix-font', 'studio');
      ok('Mix your own changes fonts', await p.evaluate(() => getComputedStyle(document.querySelector('#frame .site')).getPropertyValue('--f-head').includes('Manrope')));
      await shot('03-brand');
      await next();
      await p.check('#pg-sold');
      await p.uncheck('#pg-about');
      let nav = await p.evaluate(() => [...document.querySelectorAll('#frame .s-nav a')].map(a => a.textContent).join('|'));
      ok('Deselected page leaves the menu, selected page joins it', !nav.includes('About') && nav.includes('Sold Properties'), nav);
      ok('Coming-soon pages cannot be selected', await p.locator('.prow.is-soon input:not([disabled])').count() === 0);
      await p.check('#pg-about');
      await shot('04-pages');
      await next();
      await p.fill('#pf-email', 'not-an-email');
      await next();
      ok('Details form validates email', (await st()).step === 'details' && await p.locator('#er-email').count() === 1);
      await p.fill('#pf-email', 'jane@janerivera.com');
      await next();
      if (model === 'assisted') {
        ok('Content step with Help me write', await p.locator('[data-act=assist]').count() > 0);
        await click('[data-act=assist]');
        await p.waitForTimeout(900);
        ok('Help me write opens with context and options', await p.locator('#assist .alt').count() >= 2 && (await p.textContent('#assist .assist__ctx')).includes('Home'));
        await click('#assist .alt');
        await shot('05-assist');
        await click('[data-act=assist-accept]');
        ok('Accepted text goes into the site', ((await st()).edits['home:hero:headline'] || '').length > 0);
      } else {
        ok('Wizard has no AI controls', await p.locator('[data-act=assist], .btn--ai, .ai-note').count() === 0);
      }
      await p.fill('[data-key="home:hero:headline"]', 'Edited headline');
      ok('Field edits update the preview', (await p.textContent('#frame')).includes('Edited headline'));
      await shot('06-content');
      await next();
      ok('Publish blocked until required tasks are done', await p.locator('[data-act=publish]').isDisabled());
      if (model === 'assisted') ok('AI guides to the next task', await p.locator('.ai-note').count() === 1);
      if (!(await p.locator('input[value=existing]').count())) await click('[data-act=task][data-v=domain]');
      await p.check('input[value=existing]');
      await p.fill('#domIn', 'janeriverahomes.com');
      await click('[data-act=dom-check]');
      await p.waitForTimeout(1300);
      ok('Domain check reports a recoverable error first', (await st()).setup.domain.status === 'error' && await p.locator('.dns').count() === 1);
      if (model === 'assisted') ok('AI explains the error and offers an action', (await p.textContent('.ai-note')).includes('DNS'));
      await click('[data-act=dom-check]');
      await p.waitForTimeout(1300);
      ok('Retry connects the domain', (await st()).setup.domain.status === 'done');
      for (const k of ['ssl', 'idx']) {
        if (!(await p.locator(`[data-act=${k}]`).count())) await click(`[data-act=task][data-v=${k}]`);
        await click(`[data-act=${k}]`);
        await p.waitForTimeout(1300);
      }
      ok('SSL issued for the custom domain', (await st()).setup.ssl.status === 'done');
      if (!(await p.locator('#seoD').count())) await click('[data-act=task][data-v=seo]');
      await p.fill('#seoD', 'short');
      await click('[data-act=seo-save]');
      ok('SEO validates the description', (await st()).setup.seo.status !== 'done');
      await p.fill('#seoD', 'Jane Rivera helps buyers find luxury homes and condos across Miami Beach, Florida.');
      await click('[data-act=seo-save]');
      ok('Required tasks complete', (await p.evaluate(() => window.IDXAI.LAB.blockers(window.IDXAI.LAB.APP.st()))).length === 0);
      await shot('07-setup');
      await click('[data-act=publish]');
      await p.waitForTimeout(3000);
      ok('Publishing leads to the dashboard', (await st()).step === 'dashboard' && (await st()).publish.status === 'published');
      await shot('08-dashboard');
      await p.reload();
      await p.waitForTimeout(400);
      ok('State persists after reload', (await st()).step === 'dashboard');
      await click('[data-act=dash][data-v=content]');
      await p.fill('[data-key="home:hero:headline"]', 'Changed after publishing');
      await click('[data-act=dash][data-v=overview]');
      ok('Later edits are marked as unpublished changes', (await st()).publish.dirty === true && await p.locator('.msgbox--warn').count() === 1);
    }
    const v = await ctx.newPage();
    await v.goto(`${ROOT}/view/index.html?m=${model}`);
    await v.waitForTimeout(400);
    const live = await v.textContent('#frame');
    ok('Published site opens and is navigable', live.length > 200 && await v.locator('#frame [data-nav]').count() > 2);
    ok('Published version does not include unpublished drafts', !live.includes('Changed after publishing'));
    if (mobile) { await v.click('#frame [data-burger]'); ok('Mobile menu opens on the published site', await v.locator('#frame [data-nav=contact]').isVisible()); }
    await v.click('#frame [data-nav=contact]');
    ok('Published site navigates to Contact', (await v.textContent('#frame')).includes('Send'));
    await v.screenshot({ path: `${SHOTS}/${tag}-09-live.png` });
    ok('No horizontal overflow', !(await overflow()));
    ok('No console errors', errors.length === 0, errors.join(' / '));
    console.log(`${tag} ${res.length - failed}/${res.length} pass`);
    failedAll += failed;
    await ctx.close();
  }
  await browser.close();
  process.exitCode = failedAll ? 1 : 0;
})().catch(e => { console.log('CRASH ' + e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
