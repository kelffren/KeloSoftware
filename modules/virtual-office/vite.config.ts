import { defineConfig } from 'vite';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
export default defineConfig({
  base: './',
  plugins: [{
    name: 'kelo-offline-cache',
    closeBundle() {
      const dir = resolve('../../site/oficina');
      const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && f.name !== 'office-sw.js').map(f => './' + resolve(f.parentPath, f.name).slice(dir.length + 1).replaceAll('\\', '/')).sort();
      const hash = createHash('sha256');
      for (const file of files) { hash.update(file); hash.update(readFileSync(resolve(dir,file))); }
      const version = hash.digest('hex').slice(0,16);
      writeFileSync(resolve(dir,'office-sw.js'), `const CACHE = 'kelo-office-${version}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('kelo-office-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), scope = new URL(self.registration.scope);
  if(e.request.method !== 'GET' || u.origin !== scope.origin || !u.pathname.startsWith(scope.pathname)) return;
  const path = './' + u.pathname.slice(scope.pathname.length);
  if(e.request.mode === 'navigate' && !u.searchParams.has('online') && u.searchParams.get('offline') !== '0') {
    e.respondWith(fetch(e.request).catch(() => caches.open(CACHE).then(c => c.match('./index.html')))); return;
  }
  if(e.request.mode !== 'navigate' && FILES.includes(path)) e.respondWith(caches.open(CACHE).then(c => c.match(path)).then(r => r || fetch(e.request)));
});`);
    }
  }],
  build: { outDir: '../../site/oficina', emptyOutDir: true },
  server: { port: 5173, strictPort: true, proxy: { '/ws': { target: 'ws://127.0.0.1:3001', ws: true }, '/health': 'http://127.0.0.1:3001', '/config': 'http://127.0.0.1:3001', '/api': 'http://127.0.0.1:3001' } },
});
