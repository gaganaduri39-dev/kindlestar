// Vite settings. base: './' makes every asset path relative, so the built game
// works from any folder: itch.io, GitHub Pages, or a USB stick.
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    assetsInlineLimit: 0, // keep fonts/sprites as separate files (cached by the browser)
    chunkSizeWarningLimit: 1600, // Phaser itself is ~1.2 MB minified
  },
  test: { environment: 'node' },
});
