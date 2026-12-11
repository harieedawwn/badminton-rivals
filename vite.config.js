import { defineConfig } from 'vite';

// GitHub Pages serves from /<repo>/; the deploy workflow sets BASE.
export default defineConfig({
  base: process.env.BASE || './',
  build: { target: 'es2020', chunkSizeWarningLimit: 700 },
  server: { host: true },
  test: { include: ['tests/**/*.test.js'] },
});
