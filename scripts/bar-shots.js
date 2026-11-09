// Captura Resum complet + retall de la barra inferior per comparar variants.
// Ús: node scripts/bar-shots.js <etiqueta>
const { chromium } = require('playwright');
const { execSync, spawn } = require('child_process');

const OUT = '/tmp/shots';
const BASE = 'http://127.0.0.1:8199';
const tag = process.argv[2] || 'bar';

(async () => {
  execSync(`mkdir -p ${OUT}`);
  const server = spawn('npx', ['http-server', 'dist-web', '-p', '8199', '-s'], { cwd: '/home/sandbox/kakebo', stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 2500));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 2, colorScheme: 'dark' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 300)));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${OUT}/${tag}-resum.png` });
  await page.screenshot({ path: `${OUT}/${tag}-barra.png`, clip: { x: 0, y: 612, width: 412, height: 280 } });
  console.log('done', tag);
  await browser.close();
  server.kill();
})();
