// Copyright 2026 KELO. Apache-2.0. Test harness: real Chromium + real gateway (embed mode) + office server + fixture site.
import { spawn } from 'node:child_process';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../../server/index.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const SECRET = 'e2e-secret-'.padEnd(48, 'x');

export async function startFixture() {
  const page = await readFile(join(here, 'fixture-page.html'));
  const server = http.createServer((req, res) => {
    if (req.url === '/second.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>Second</title><h1 id="title">Second page BETA</h1>'); return; }
    if (req.url === '/check.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>Check</title><h1 id="title"></h1><script>document.getElementById("title").textContent="secret="+localStorage.getItem("secret")+"; cookie="+document.cookie</script>'); return; }
    res.writeHead(200, { 'content-type': 'text/html' }); res.end(page);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { port: server.address().port, close: () => new Promise((r) => server.close(r)) };
}

export async function startGateway({ chromePath, port, extraEnv = {} }) {
  const gwDist = resolve(here, '../packages/gateway/dist/main.mjs');
  const env = { ...process.env, CHROME_PATH: chromePath, GATEWAY_HOST: '127.0.0.1', GATEWAY_PORT: String(port), KELO_EMBED_BROKER_SECRET: SECRET, KELO_UNSAFE_ALLOW_PRIVATE_NETWORK: '1', ...extraEnv };
  delete env.BROWSER_CDP_URL; delete env.NODE_ENV;
  const child = spawn('node', [gwDist], { env, cwd: resolve(here, '../packages/gateway'), stdio: ['ignore', 'pipe', 'pipe'] });
  const log = [];
  child.stdout.on('data', (d) => log.push(String(d))); child.stderr.on('data', (d) => log.push(String(d)));
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try { const r = await fetch(`http://127.0.0.1:${port}/healthz`); if (r.ok) break; } catch { /* starting */ }
    if (child.exitCode !== null) throw new Error(`gateway exited: ${log.join('')}`);
    await new Promise((r) => setTimeout(r, 300));
  }
  return { log, child, url: `http://127.0.0.1:${port}`, async stop() { child.kill('SIGTERM'); await new Promise((r) => child.once('exit', r)); } };
}

export async function startOffice({ gatewayUrl, staticDir, allowedOrigins = [] }) {
  const dataDir = await mkdtemp(join(tmpdir(), 'kelo-e2e-'));
  const server = await startServer({ port: 0, dataDir, staticDir, allowedOrigins, remoteBrowser: gatewayUrl ? { gatewayUrl, brokerSecret: SECRET } : {} });
  return { server, port: server.port, async stop() { await server.close(); await rm(dataDir, { recursive: true, force: true }); } };
}
