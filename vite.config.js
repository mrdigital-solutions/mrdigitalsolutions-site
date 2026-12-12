import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

/* Intègre la feuille de style dans index.html au build : un aller-retour réseau bloquant en moins. */
const cssIntegree = () => ({
  name: 'css-integree',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const html = Object.values(bundle).find((f) => f.fileName === 'index.html');
    const css = Object.values(bundle).filter((f) => f.fileName.endsWith('.css'));
    if (!html) return;
    let src = String(html.source);
    for (const f of css) {
      const balise = new RegExp(`<link rel="stylesheet"[^>]*href="/${f.fileName}"[^>]*>`);
      if (balise.test(src)) { src = src.replace(balise, () => `<style>${f.source}</style>`); delete bundle[f.fileName]; }
    }
    html.source = src;
  },
});

export default defineConfig({
  plugins: [tailwindcss(), cssIntegree()],
  build: { target: 'es2020', cssMinify: true, assetsInlineLimit: 0 },
});
