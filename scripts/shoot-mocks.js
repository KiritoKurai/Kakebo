const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const files = ['mock-fluid'];
  for (const f of files) {
    const page = await browser.newPage({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 2 });
    await page.goto('file:///tmp/' + f + '.html');
    await page.waitForTimeout(400);
    await page.locator('.phone').screenshot({ path: `/tmp/shots/prop-${f}.png` });
    console.log('shot', f);
    await page.close();
  }
  await browser.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
