const { chromium } = require('playwright');
const { spawn } = require('child_process');
(async () => {
  const server = spawn('npx', ['http-server', 'dist-web', '-p', '8199', '-s'], { cwd: '/home/sandbox/kakebo', stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 2500));
  const browser = await chromium.launch();
  for (const [w, h, tag] of [[412, 892, '412'], [360, 740, '360']]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: 'dark' });
    page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 200)));
    await page.goto('http://127.0.0.1:8199', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    const plus = await page.$('[aria-label="Afegir moviment"]');
    if (plus) await plus.click();
    await page.waitForTimeout(1200);
    // escriu 23,50
    for (const k of ['2', '3', ',', '5', '0']) { const b = await page.$(`[aria-label="Tecla ${k}"]`); if (b) await b.click(); }
    await page.waitForTimeout(400);
    await page.screenshot({ path: `/tmp/shots/verif-${tag}-afegir-top.png` });
    // scroll al final del tot
    await page.evaluate(() => { window.scrollTo(0, document.body.scrollHeight); document.querySelectorAll('div').forEach(d => { if (d.scrollHeight > d.clientHeight) d.scrollTop = d.scrollHeight; }); });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `/tmp/shots/verif-${tag}-afegir-bottom.png` });
    // el botó de desar és visible i clicable?
    const btn = page.getByText('Afegeix la despesa', { exact: false }).last();
    const box = await btn.boundingBox().catch(() => null);
    console.log(tag, 'save-btn box:', JSON.stringify(box), 'viewport:', w, h);
    await page.close();
  }
  await browser.close();
  server.kill();
  console.log('DONE');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
