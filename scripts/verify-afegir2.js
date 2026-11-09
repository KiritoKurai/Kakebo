// Verifica: botó Desar completament visible en scroll final + Concepte visible.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
(async () => {
  const server = spawn('npx', ['http-server', 'dist-web', '-p', '8199', '-s'], { cwd: '/home/sandbox/kakebo', stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 2500));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 200)));
  await page.goto('http://127.0.0.1:8199', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const plus = await page.$('[aria-label="Afegir moviment"]');
  await plus.click(); await page.waitForTimeout(1000);
  // Concepte visible sense tocar res?
  const concepte = await page.$('[aria-label="Concepte del moviment"]');
  console.log('CONCEPTE_VISIBLE_ABANS_SCROLL:', !!concepte && await concepte.isVisible());
  // scroll al final
  await page.mouse.move(206, 500);
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 600); await page.waitForTimeout(120); }
  await page.waitForTimeout(600);
  const btn = await page.getByText('Afegeix la despesa', { exact: true });
  const bb = await btn.boundingBox();
  console.log('SAVE_BOX:', JSON.stringify(bb));
  console.log('VIEWPORT_H: 892');
  // la barra flotant comença ~y=812 (892-10-70); marge real:
  const tabbar = await page.$('[aria-label="Resum"]');
  const tb = tabbar ? await tabbar.boundingBox() : null;
  console.log('TABBAR_TOP:', tb ? tb.y : 'n/a');
  await page.screenshot({ path: '/tmp/shots/dark-04c-afegir-scroll-final.png' });
  console.log('shot final scroll');
  await ctx.close(); await browser.close(); server.kill();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
