import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages hosts this project at tishtosh20.github.io/FINAL-CT/.
  base: '/FINAL-CT/',
  build: {
    rollupOptions: {
      // Each Three.js iframe needs its own generated HTML entry point.
      input: { main: 'index.html', fish: 'fish.html', brain: 'brain.html' },
    },
  },
});
