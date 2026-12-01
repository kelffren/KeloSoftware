import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: { outDir: '../../site/oficina', emptyOutDir: true },
  server: { port: 5173, strictPort: true, proxy: { '/ws': { target: 'ws://127.0.0.1:3001', ws: true }, '/health': 'http://127.0.0.1:3001', '/config': 'http://127.0.0.1:3001', '/api': 'http://127.0.0.1:3001' } },
});
