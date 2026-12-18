const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + path.resolve(__dirname, '../original/index.html'));
  await p.waitForTimeout(500);
  await p.screenshot({ path: '/tmp/s1.png' });
  await p.click('[data-start="ai"]');
  await p.waitForTimeout(500);
  await p.screenshot({ path: '/tmp/s2.png' });
  console.log('errors', errs);
  await b.close();
})();
