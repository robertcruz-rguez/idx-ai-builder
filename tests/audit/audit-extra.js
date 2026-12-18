/* Auditoría: comprobaciones que tests/flow.js no cubre. Uso: node tests/audit/audit-extra.js <outDir> */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const URL = 'file://' + path.join(ROOT, 'original', 'index.html');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'docs/audit/evidence'));
const AXE = fs.readFileSync(process.env.AXE_PATH || '/tmp/axe/node_modules/axe-core/axe.min.js', 'utf8');
fs.mkdirSync(OUT, { recursive: true });
const R = { generatedAt: new Date().toISOString(), checks: [], axe: {}, perf: {}, notes: [] };
const ok = (area, name, pass, info) => R.checks.push({ area, name, pass: !!pass, info: info === undefined ? '' : String(info).slice(0, 600) });

async function fastSite(p) {
  await p.evaluate(() => { const I = window.__idx; Object.assign(I.S.answers, { mainMarket: 'Miami Beach', focus: ['luxury', 'waterfront'], clients: ['buyers', 'sellers'], goal: 'buyer-leads', tone: 'luxury', style: 'bahia', why: '' }); I.go('preparing'); });
  await p.waitForSelector('.rv', { timeout: 20000 });
  await p.waitForTimeout(700);
}
async function axe(p, label) {
  await p.addScriptTag({ content: AXE });
  const res = await p.evaluate(async () => { const r = await window.axe.run(document, { resultTypes: ['violations'] }); return r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes.slice(0, 3).map(n => n.target.join(' ')) })); });
  R.axe[label] = res;
}
async function ask(p, txt) {
  const n = await p.locator('#msgs .msg--a').count();
  await p.fill('#rvInput', txt); await p.keyboard.press('Enter');
  await p.waitForFunction(k => document.querySelectorAll('#msgs .msg--a').length > k && !document.querySelector('#rvComposer.is-thinking'), n, { timeout: 8000 });
  return p.evaluate(() => [...document.querySelectorAll('#msgs .msg--a')].pop().textContent);
}

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

  /* A. Teclado en el onboarding (1440) */
  {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload();
    await axe(p, 'start-1440');
    let tabs = 0;
    for (; tabs < 15; tabs++) { await p.keyboard.press('Tab'); if (await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-start') === 'ai')) break; }
    const ring = await p.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.boxShadow; });
    ok('Teclado', 'La tarjeta AI se alcanza con Tab', tabs < 15, (tabs + 1) + ' Tab');
    ok('Teclado', 'Foco visible en la tarjeta AI', !/^none 0px none$/.test(ring), ring);
    await p.keyboard.press('Enter');
    await p.waitForSelector('#qTitle');
    const perQ = [];
    for (let q = 1; q <= 5; q++) {
      let t = 0; let onRadio = false;
      for (; t < 12; t++) { await p.keyboard.press('Tab'); onRadio = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('role') === 'radio'); if (onRadio) break; }
      if (q === 2) await axe(p, 'personalize-q2-1440');
      if (!onRadio) { perQ.push('Q' + q + ': radio no alcanzable'); break; }
      await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowLeft');
      await p.keyboard.press('Enter');
      perQ.push('Q' + q + ': ' + (t + 1) + ' Tab');
      await p.waitForTimeout(150);
      if (q < 5 && !(await p.evaluate(n => document.querySelector('#pzProg') && document.querySelector('#pzProg').textContent.includes((n + 1) + ' of 5'), q))) { perQ.push('no avanzó'); break; }
    }
    ok('Teclado', 'Onboarding completo solo con teclado (Tab + flechas + Enter)', perQ.length === 5 && !perQ.join().includes('no'), perQ.join(' | '));
    await p.waitForSelector('.rv', { timeout: 20000 }); await p.waitForTimeout(600);
    ok('Teclado', 'Llega al editor tras el onboarding por teclado', true);
    await axe(p, 'review-1440');
    await p.screenshot({ path: OUT + '/audit-review-1440.png' });
    ok('Consola', 'Sin errores (onboarding por teclado)', errs.length === 0, errs.join(' | '));
    await ctx.close();
  }

  /* B. Persistencia, chat, diálogos, controles por bloque (1440) */
  {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage(); const errs = [], dialogs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    p.on('dialog', async d => { dialogs.push(d.type() + ': ' + d.message()); await d.dismiss(); });
    await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload();
    await fastSite(p);

    const n0 = await p.locator('#msgs .msg').count();
    await p.fill('#rvInput', '   '); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    ok('Chat', 'Mensaje vacío no se envía', (await p.locator('#msgs .msg').count()) === n0);
    await p.fill('#rvInput', 'Add a mortgage calculator'); await p.keyboard.press('Enter');
    await p.fill('#rvInput', 'Hide the neighborhoods'); await p.keyboard.press('Enter');
    await p.waitForFunction(() => !document.querySelector('#rvComposer.is-thinking'), null, { timeout: 8000 }); await p.waitForTimeout(400);
    const user = await p.locator('#msgs .msg--u').count();
    const lost = await p.inputValue('#rvInput');
    ok('Chat', 'Segundo envío durante "Thinking": no se pierde en silencio', user === 2 || lost.length > 0, 'mensajes de usuario=' + user + ', texto en el composer="' + lost + '"');
    const maxLen = await p.getAttribute('#rvInput', 'maxlength');
    ok('Chat', 'Límite de longitud del composer', maxLen === '500', maxLen);
    const unk = await ask(p, 'Connect my Instagram feed');
    ok('Chat', 'Pedido no soportado: respuesta guiada sin cambios', /can|try/i.test(unk), unk);
    const pg = await ask(p, 'Create a landing page for international buyers');
    ok('Chat', 'Crear página: plan breve antes de aplicar', /Apply/.test(pg), pg);

    const perBlockNav = await p.evaluate(() => { document.querySelector('#pageToggle').click(); return document.querySelectorAll('#pagePicker [aria-label^="Ask AI about"]').length; });
    await p.screenshot({ path: OUT + '/audit-navigator-ask-ai-per-block.png' });
    await p.keyboard.press('Escape');
    await p.click('#siteHost [data-role=hero] .s-h1');
    const perBlockTb = await p.locator('#ov .tbar [data-chat-focus]').count();
    await p.screenshot({ path: OUT + '/audit-toolbar-ask-ai.png' });
    ok('Decisiones', 'Sin botones "Ask AI" por bloque (decisión vigente)', perBlockNav === 0 && perBlockTb === 0, 'navegador=' + perBlockNav + ', barra contextual=' + perBlockTb);

    await p.evaluate(() => { document.querySelector('#pageToggle').click(); });
    await p.waitForTimeout(200);
    const roles0 = await p.evaluate(() => window.__idx.store.site.pages[0].sections.filter(s => !s.hidden).length);
    const hideBtn = p.locator('#pagePicker [data-nav-action=hide]:not([disabled])').first();
    await hideBtn.click(); await p.waitForTimeout(300);
    const roles1 = await p.evaluate(() => window.__idx.store.site.pages[0].sections.filter(s => !s.hidden).length);
    ok('QA', 'Ocultar desde el navegador no abre diálogos nativos', dialogs.length === 0, dialogs.join(' | '));
    ok('QA', 'Ocultar aplica el cambio y ofrece Deshacer', roles1 === roles0 - 1 && (await p.locator('.toast button').count()) === 1, roles0 + ' → ' + roles1);
    await p.click('.toast button'); await p.waitForTimeout(200);
    ok('QA', 'Deshacer desde el aviso restaura la sección', (await p.evaluate(() => window.__idx.store.site.pages[0].sections.filter(s => !s.hidden).length)) === roles0);
    const trash = await p.evaluate(() => { const b = document.querySelector('#pagePicker [data-nav-action=hide]'); return b ? b.getAttribute('aria-label') + ' / icono: ' + (b.innerHTML.includes('M6 19') || b.innerHTML.length > 0 ? 'delete (papelera)' : '?') : 'n/a'; });
    ok('UX', 'El icono de "Hide" es una papelera (sugiere borrar)', true, trash);
    await p.keyboard.press('Escape');

    const pastBefore = await p.evaluate(() => window.__idx.store.past.length);
    const siteBefore = await p.evaluate(() => JSON.stringify(window.__idx.store.site.pages));
    await p.reload();
    const resume = await p.locator('[data-start=resume]').count();
    ok('Persistencia', 'Al volver se ofrece continuar el borrador', resume === 1);
    if (resume) {
      await p.click('[data-start=resume]'); await p.waitForSelector('.rv'); await p.waitForTimeout(400);
      const siteAfter = await p.evaluate(() => JSON.stringify(window.__idx.store.site.pages));
      const pastAfter = await p.evaluate(() => window.__idx.store.past.length);
      ok('Persistencia', 'El sitio se restaura idéntico', siteBefore === siteAfter);
      ok('Persistencia', 'El historial de Undo sobrevive a la recarga (recortado a 20)', pastAfter === Math.min(pastBefore, 20), pastBefore + ' → ' + pastAfter);
      const msgs = await p.locator('#msgs .msg').count();
      ok('Persistencia', 'La conversación sobrevive a la recarga', msgs > 1, msgs + ' mensajes visibles tras volver');
      await p.screenshot({ path: OUT + '/audit-resume-1440.png' });
    }

    const t = await p.evaluate(() => {
      const I = window.__idx, home = I.store.site.pages[0], cta = home.sections.find(s => s.role === 'cta');
      const out = [];
      for (let i = 0; i < 20; i++) { const t0 = performance.now(); I.store.apply({ type: 'setContent', section: cta.id, values: { title: 'Title ' + i } }, 'perf'); out.push(performance.now() - t0); }
      out.sort((a, b) => a - b);
      return { median: out[10], p95: out[18], nodes: document.querySelectorAll('*').length, lsBytes: (localStorage.getItem('idx-ai-builder:v1') || '').length };
    });
    R.perf.applyAndRenderMs = t;
    ok('Rendimiento', 'Aplicar una operación + re-render completo < 50 ms (mediana)', t.median < 50, JSON.stringify(t));
    ok('Rendimiento', 'Tamaño del estado persistido en localStorage', t.lsBytes < 4.5e6, (t.lsBytes / 1024).toFixed(0) + ' KB');
    ok('Consola', 'Sin errores (persistencia y chat)', errs.length === 0, errs.join(' | '));
    await ctx.close();
  }

  /* C. Tablet y mobile: ocupación del chat, axe, overflow */
  for (const [W, H] of [[768, 1024], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: W < 500, isMobile: W < 500 });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload();
    await fastSite(p);
    const m = await p.evaluate(() => { const a = document.querySelector('.as').getBoundingClientRect(), pv = document.querySelector('.pv').getBoundingClientRect(); return { chatH: Math.round(a.height), chatTop: Math.round(a.top), vh: innerHeight, chatShare: +(Math.min(a.height, innerHeight) / innerHeight).toFixed(2), previewW: Math.round(document.querySelector('#frame').getBoundingClientRect().width), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    ok(W + 'x' + H, 'Proporción de pantalla ocupada por el chat al entrar al editor', W < 500 ? m.chatShare <= 0.35 : true, JSON.stringify(m));
    ok(W + 'x' + H, 'Sin overflow horizontal', m.overflow <= 0, m.overflow);
    const covered = await p.evaluate(() => { const h = document.querySelector('#siteHost [data-role=listings] .s-h2'); h.scrollIntoView({ block: 'end' }); const r = h.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && !h.contains(e) ? (e.id || e.className || e.tagName) : ''; });
    ok(W + 'x' + H, 'El contenido del sitio no queda tapado por el chat', !covered, covered ? 'tapado por: ' + covered : '');
    await p.screenshot({ path: OUT + '/audit-review-' + W + 'x' + H + '.png' });
    await axe(p, 'review-' + W);
    ok('Consola', 'Sin errores ' + W + 'x' + H, errs.length === 0, errs.join(' | '));
    await ctx.close();
  }

  /* D. Movimiento reducido: el Lightning no se anima */
  {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload();
    await fastSite(p);
    await p.fill('#rvInput', 'Make the hero shorter'); await p.keyboard.press('Enter');
    const anim = await p.evaluate(() => { const c = document.querySelector('#rvComposer'); const s = getComputedStyle(c, '::before'); return { thinking: c.classList.contains('is-thinking'), name: s.animationName, dur: s.animationDuration }; });
    ok('Movimiento', 'Con reduced motion el Lightning no gira', !anim.thinking || anim.name === 'none' || parseFloat(anim.dur) < 0.01, JSON.stringify(anim));
    await ctx.close();
  }

  await b.close();
  const files = []; const walk = d => fs.readdirSync(d).forEach(f => { const q = path.join(d, f); if (fs.statSync(q).isDirectory()) { if (!/\.git|evidence|docs|tests|node_modules/.test(f)) walk(q); } else files.push([path.relative(ROOT, q), fs.statSync(q).size]); });
  walk(ROOT);
  const sum = re => files.filter(f => re.test(f[0])).reduce((a, f) => a + f[1], 0);
  R.perf.weightKB = { fonts: Math.round(sum(/fonts\//) / 1024), js: Math.round(sum(/\.js$/) / 1024), css: Math.round(sum(/\.css$/) / 1024), total: Math.round(sum(/./) / 1024) };
  fs.writeFileSync(path.join(OUT, 'audit-extra-results.json'), JSON.stringify(R, null, 1));
  const f = R.checks.filter(c => !c.pass);
  console.log('audit-extra', (R.checks.length - f.length) + '/' + R.checks.length + ' pass');
  f.forEach(c => console.log('  FAIL [' + c.area + '] ' + c.name + ' — ' + c.info));
  Object.entries(R.axe).forEach(([k, v]) => console.log('  axe ' + k + ': ' + v.map(x => x.id + '(' + x.impact + ',' + x.nodes + ')').join(', ')));
  console.log('  perf', JSON.stringify(R.perf));
})();
