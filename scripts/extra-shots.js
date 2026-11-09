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
  await page.mouse.click(371, 862); await page.waitForTimeout(900);
  await page.getByText('Configuració', { exact: true }).first().click(); await page.waitForTimeout(1200);
  await page.getByText('Personalitzat', { exact: true }).click(); await page.waitForTimeout(1200);
  await page.screenshot({ path: '/tmp/shots/dark-08-config-custom.png' }); console.log('shot custom');
  // categories: obre formulari nova categoria i selector d'icones
  await page.goto('http://127.0.0.1:8199', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  await page.mouse.click(371, 862); await page.waitForTimeout(900);
  await page.getByText('Categories i pressupostos', { exact: true }).first().click(); await page.waitForTimeout(1200);
  await page.getByText('Nova', { exact: true }).first().click(); await page.waitForTimeout(800);
  await page.getByText('Tria una altra icona', { exact: true }).click(); await page.waitForTimeout(800);
  await page.screenshot({ path: '/tmp/shots/dark-09-icon-picker.png', fullPage: false }); console.log('shot picker');
  await ctx.close(); await browser.close(); server.kill();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
