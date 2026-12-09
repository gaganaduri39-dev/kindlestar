// Vite settings. base './' keeps every path relative, so the built game runs from
// any folder or host (Railway, GitHub Pages, itch.io zip). Phaser is bundled in:
// nothing is loaded from a CDN at runtime.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1700 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
