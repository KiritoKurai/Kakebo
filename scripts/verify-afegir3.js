// QA del selector de categoria compacte a Afegir (412x892 i 360x740).
const { chromium } = require('playwright');
const { execSync, spawn } = require('child_process');
const OUT = '/tmp/shots';
const BASE = 'http://127.0.0.1:8199';

(async () => {
  execSync(`mkdir -p ${OUT}`);
  const server = spawn('npx', ['http-server', 'dist-web', '-p', '8199', '-s'], { cwd: '/home/sandbox/kakebo', stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 2500));
  const browser = await chromium.launch();

  for (const vp of [{ w: 412, h: 892, tag: '412' }, { w: 360, h: 740, tag: '360' }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 2, colorScheme: 'dark' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 200)));
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1800);
    const plus = await page.$('[aria-label="Afegir moviment"]');
    await plus.click();
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/qa-${vp.tag}-afegir-plegat.png` });
    // obre el selector de categoria
    const sel = await page.$('[aria-label*="Tria una categoria"], [aria-label^="Categoria,"]');
    if (sel) {
      await sel.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${OUT}/qa-${vp.tag}-afegir-obert.png` });
      const pill = await page.$('[aria-label="Categoria Restaurants"]');
      if (pill) { await pill.click(); await page.waitForTimeout(500); }
    } else { console.log(vp.tag, 'NO SELECTOR TROBAT'); }
    // escriu import i va al final del scroll
    for (const k of ['1', '2', ',', '5', '0']) { const b = await page.$(`[aria-label="Tecla ${k}"]`); if (b) await b.click(); }
    await page.evaluate(() => { const s = document.querySelector('[data-testid="scrollview"], div'); window.scrollTo(0, 99999); const sv = Array.from(document.querySelectorAll('div')).filter(d => d.scrollHeight > d.clientHeight + 50); sv.forEach(d => d.scrollTop = d.scrollHeight); });
    await page.waitForTimeout(700);
    const save = await page.getByText('Afegeix la', { exact: false }).first();
    const box = save ? await save.boundingBox() : null;
    console.log(vp.tag, 'SAVE_BOX:', JSON.stringify(box), 'VIEWPORT_H:', vp.h);
    const keypad9 = await page.$('[aria-label="Tecla 9"]');
    const kbox = keypad9 ? await keypad9.boundingBox() : null;
    console.log(vp.tag, 'KEY9_BOX:', JSON.stringify(kbox));
    await page.screenshot({ path: `${OUT}/qa-${vp.tag}-afegir-final.png` });
    await ctx.close();
  }
  await browser.close();
  server.kill();
})();
