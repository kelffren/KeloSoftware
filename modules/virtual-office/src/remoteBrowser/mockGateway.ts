/** Simulated gateway for "modo demo": used when no online gateway is available (GitHub Pages is
    static and cannot run Chromium). It mimics the handshake (request -> token) with test data.
    The demo token is random and local: it grants nothing and is never sent anywhere. */

export const DEMO_LABEL = 'modo demo';

export type DemoPageId = 'inicio' | 'video';

export const DEMO_PAGES: Record<DemoPageId, { url: string; title: string }> = {
  inicio: { url: 'demo://kelo/inicio', title: 'Página de prueba' },
  video: { url: 'demo://kelo/video', title: 'Transmisión de prueba' },
};

export type MockSession = { demo: true; token: string; expiresAt: number };

const randomToken = () => {
  const bytes = new Uint8Array(12);
  (globalThis.crypto ?? { getRandomValues: (a: Uint8Array) => a.map(() => Math.floor(Math.random() * 256)) }).getRandomValues(bytes);
  return 'demo.' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
};

/** Simulated `browser:open` -> `browser:session` round trip. */
export function requestMockSession(delayMs = 350, now = () => Date.now()): Promise<MockSession> {
  return new Promise(resolve => setTimeout(() => resolve({ demo: true, token: randomToken(), expiresAt: now() + 600_000 }), delayMs));
}

/** Errors that mean "there is no usable gateway here" and so switch to demo mode.
    `busy`/`full` mean a real gateway exists, so they stay real errors. */
export const shouldFallbackToDemo = (code: string) => code === 'disabled' || code === 'misconfigured' || code === 'unavailable';

/** Self-contained test page rendered in a sandboxed iframe (scripts only, no network, no same-origin). */
export function buildDemoDoc(page: DemoPageId): string {
  const body = page === 'inicio'
    ? `<h1 id="demo-title">Navegador KELO · demostración</h1><p>Esta es una página de prueba simulada. No hay un Chromium real detrás.</p><p>Contador: <b id="tick">0</b></p><p><input placeholder="Escribe aquí" aria-label="Campo de prueba"> <button id="btn">Pulsa</button> <span id="out"></span></p>`
    : `<h1 id="demo-title">Transmisión de prueba</h1><p>Patrón animado que representa un stream en vivo.</p><canvas id="c" width="320" height="180"></canvas>`;
  const script = page === 'inicio'
    ? `let n=0;setInterval(()=>{document.getElementById('tick').textContent=++n},1000);let c=0;document.getElementById('btn').onclick=()=>{document.getElementById('out').textContent='pulsado '+(++c)+' veces'}`
    : `const g=document.getElementById('c').getContext('2d');let f=0;setInterval(()=>{f++;g.fillStyle='hsl('+(f*7%360)+',80%,45%)';g.fillRect(0,0,320,180);g.fillStyle='#fff';g.font='36px sans-serif';g.fillText('EN VIVO '+f,50,100)},60)`;
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'"><style>body{font:15px system-ui;margin:16px;background:#fffbe6;color:#222}canvas{border:2px solid #333}</style>${body}<script>${script}</script>`;
}
