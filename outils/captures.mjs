// Captures « après » section par section (desktop 1440 px, mobile 390 px), et en mouvement réduit.
// Utilise le navigateur Edge déjà installé : aucun navigateur téléchargé.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const url = process.argv[2] || 'http://localhost:8854/';
const sortie = new URL('../_captures/apres/', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
mkdirSync(sortie, { recursive: true });
const navigateur = await chromium.launch({ channel: 'msedge', headless: true });
const erreurs = [];

const cas = [
  { nom: 'desktop', vp: { width: 1440, height: 900 }, mobile: false },
  { nom: 'mobile', vp: { width: 390, height: 844 }, mobile: true },
];
for (const c of cas) {
  for (const calme of [false, true]) {
    const ctx = await navigateur.newContext({ viewport: c.vp, isMobile: c.mobile, hasTouch: c.mobile, deviceScaleFactor: 1, reducedMotion: calme ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') erreurs.push(`${c.nom}${calme ? '-calme' : ''}: ${m.text()}`); });
    page.on('pageerror', (e) => erreurs.push(`${c.nom}${calme ? '-calme' : ''}: ${e.message}`));
    await page.route(/kaspersky-labs/, (r) => r.abort());
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2600);
    const suffixe = calme ? '-mouvement-reduit' : '';
    if (calme) {
      await page.screenshot({ path: `${sortie}${c.nom}${suffixe}-pleine-page.png`, fullPage: true });
    } else {
      const sections = ['.hero', '#services', '#methode', '#realisations', '#contact', '.pied'];
      for (const [i, s] of sections.entries()) {
        await page.evaluate((sel) => { const el = document.querySelector(sel); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - (sel === '.hero' ? 0 : 20)); }, s);
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${sortie}${c.nom}-${i + 1}-${s.replace(/[#.]/g, '')}.png` });
        if (s === '#realisations' && !c.mobile) {
          await page.mouse.wheel(0, 1200); await page.waitForTimeout(1600);
          await page.screenshot({ path: `${sortie}${c.nom}-${i + 1}b-realisations-defilement.png` });
        }
      }
    }
    await ctx.close();
  }
}
await navigateur.close();
console.log(erreurs.length ? 'ERREURS :\n' + erreurs.join('\n') : 'Aucune erreur dans la console.');
