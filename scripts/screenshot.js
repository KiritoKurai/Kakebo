// Captures de pantalla de la demo web de Kakebo (dark + light) amb Playwright.
const { chromium } = require('playwright');
const { execSync, spawn } = require('child_process');

const OUT = '/tmp/shots';
const BASE = 'http://127.0.0.1:8199';

async function snap(page, name) {
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log('shot', name);
}

async function clickText(page, text) {
  try {
    await page.getByText(text, { exact: true }).first().click({ timeout: 4000 });
    return true;
  } catch (e) {
    console.log('NO-CLICK', text);
    return false;
  }
}

(async () => {
  execSync(`mkdir -p ${OUT}`);
  const server = spawn('npx', ['http-server', 'dist-web', '-p', '8199', '-s'], { cwd: '/home/sandbox/kakebo', stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 2500));
  const browser = await chromium.launch();

  for (const scheme of ['dark', 'light']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: scheme });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 300)));
    page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE-ERR', m.text().slice(0, 300)); });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await snap(page, `${scheme}-01-resum`);
    await clickText(page, 'Moviments'); await snap(page, `${scheme}-02-moviments`);
    await clickText(page, 'Dades'); await snap(page, `${scheme}-03-estadistiques`);
    await clickText(page, 'Resum');
    // Obre el modal d'afegir (botó central +)
    const plus = await page.$('[aria-label="Afegir moviment"]');
    if (plus) { await plus.click(); } else { await clickText(page, '+'); }
    await snap(page, `${scheme}-04-afegir`);
    // escriu un import al teclat numèric si hi és
    for (const k of ['2', '3', ',', '5', '0']) { const b = await page.$(`[aria-label="Tecla ${k}"]`); if (b) await b.click(); }
    await snap(page, `${scheme}-04b-afegir-import`);
    // Més: menú i subpantalles (els tabs amaguen etiquetes a Afegir: clica per coordenades)
    const TAB_MES = { x: 351, y: 820 };
    await page.mouse.click(TAB_MES.x, TAB_MES.y); await snap(page, `${scheme}-06-mes-menu`);
    for (const [label, name] of [["Objectius d’estalvi", 'objectius'], ['Fixos i subscripcions', 'fixos'], ['Categories i pressupostos', 'categories'], ['Comptes i bosses', 'comptes'], ['Configuració', 'config']]) {
      await page.goto(BASE, { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
      await page.mouse.click(TAB_MES.x, TAB_MES.y); await page.waitForTimeout(900);
      const ok = await clickText(page, label);
      if (ok) { await snap(page, `${scheme}-07-${name}`); }
    }
    await ctx.close();
  }
  await browser.close();
  server.kill();
  console.log('DONE');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
