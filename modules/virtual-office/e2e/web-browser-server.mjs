// Starts the office server with the web-proxy forwarder ON for a local end-to-end run (never used in production).
// Usage: node e2e/web-browser-server.mjs <staticDir> [port]
import { resolve } from 'node:path';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { startServer } from '../server/index.mjs';
import { isPublicIp } from '../server/web-proxy.mjs';
const [staticDir, port = '3199'] = process.argv.slice(2);
const server = await startServer({ port: Number(port), host: '127.0.0.1', staticDir: resolve(staticDir), dataDir: await mkdtemp(`${tmpdir()}/kelo-wp-`), webProxy: { enabled: true, secret: 'e2e-secret-'.repeat(4), allowAny: true,
  // Only when E2E_ALLOW_BENCH_NET=1: some sandboxes resolve every public name to 198.18.0.1 (benchmark range, normally blocked).
  ...(process.env.E2E_ALLOW_BENCH_NET === '1' ? { isPublic: (ip) => ip.startsWith('198.18.') || isPublicIp(ip) } : {}) } });
console.log('office with forwarder on', server.port);
