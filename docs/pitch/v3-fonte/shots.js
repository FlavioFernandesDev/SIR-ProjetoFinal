const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const exe = process.env.HOME + '/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
  const b = await chromium.launch({ executablePath: exe });
  const p = await b.newPage({ viewport: { width: 500, height: 960 }, deviceScaleFactor: 3 });
  for (const s of ['feed', 'report', 'detail']) {
    await p.goto('file://' + path.resolve('mockup.html') + '?s=' + s);
    await p.waitForLoadState('networkidle'); await p.evaluate(() => document.fonts.ready);
    await p.locator('#phone').screenshot({ path: `assets/phone-${s}.png`, omitBackground: true });
  }
  await b.close(); console.log('done');
})();
