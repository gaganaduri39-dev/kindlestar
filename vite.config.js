// Vite settings.
//
// base: './' makes every asset path relative, so the built game works from any
// folder: itch.io, GitHub Pages, or a USB stick.
//
// `npm run build`          → dist/           Phaser bundled in (the judge/deploy build; no internet needed)
// `npm run build:preview`  → dist-preview/   Phaser loaded from a CDN (small build for quick shareable previews)
import { defineConfig } from 'vite';

const PHASER_VERSION = '3.90.0';

export default defineConfig(({ mode }) => {
  const preview = mode === 'preview-cdn';
  return {
    base: './',
    build: {
      target: 'es2020',
      outDir: preview ? 'dist-preview' : 'dist',
      assetsInlineLimit: 0, // keep fonts/sprites as separate files
      chunkSizeWarningLimit: 1600, // Phaser itself is ~1.2 MB minified
      minify: !preview, // the preview build stays readable
      rollupOptions: preview
        ? { external: ['phaser'], output: { format: 'iife', globals: { phaser: 'Phaser' } } }
        : {},
    },
    plugins: preview
      ? [{
          name: 'phaser-from-cdn',
          transformIndexHtml: (html) => html
            .replace('<head>', `<head>\n    <script src="https://cdn.jsdelivr.net/npm/phaser@${PHASER_VERSION}/dist/phaser.min.js" onerror="var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/phaser/${PHASER_VERSION}/phaser.min.js';document.head.appendChild(s)"></script>`)
            .replace('type="module" crossorigin', 'defer'),
        }]
      : [],
    test: { environment: 'node' },
  };
});
