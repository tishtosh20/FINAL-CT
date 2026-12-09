import { defineConfig } from 'vite';

export default defineConfig({
  base: '/FINAL-CT/',
  build: {
    rollupOptions: {
      input: { main: 'index.html', fish: 'fish.html', brain: 'brain.html' },
    },
  },
});
