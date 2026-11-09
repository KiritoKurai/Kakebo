const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 2,
    recordVideo: { dir: '/tmp/vid', size: { width: 412, height: 892 } } });
  const page = await ctx.newPage();
  await page.goto('file:///tmp/mock-orbit-motion.html');
  await page.waitForTimeout(6000);
  await ctx.close();
  await browser.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
