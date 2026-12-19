import { resolve } from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Served from the root of a-niche.com. An absolute base is what lets the
// prerendered /de/, /es/, /fr/ and /insights/<id>/ pages share one set of
// assets without rewriting paths per directory depth.
export default defineConfig({
  base: '/',
  plugins: [react()],
  build: {
    target: 'es2018',
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        insights: resolve(__dirname, 'insights/index.html'),
        journal: resolve(__dirname, 'labs/journal/index.html'),
        budgeter: resolve(__dirname, 'labs/budgeter/index.html'),
        gifting: resolve(__dirname, 'labs/gifting/index.html'),
        blindr: resolve(__dirname, 'labs/blindr/index.html'),
        a2aSales: resolve(__dirname, 'labs/a2a-sales/index.html'),
      },
    },
  },
});
