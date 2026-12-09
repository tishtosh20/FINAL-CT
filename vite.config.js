import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: { main: 'index.html', fish: 'fish.html', brain: 'brain.html' },
    },
  },
});
