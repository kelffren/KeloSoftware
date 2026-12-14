// Prueba real: cliente (stubs de navegador) captura errores de 3 módulos,
// los envía al servidor local y se buscan por código. Redacción incluida.
import fs from 'node:fs';
import vm from 'node:vm';

const BASE = 'http://127.0.0.1:18091';
const codigoCliente = fs.readFileSync(new URL('../../site/kelo-error-log.js', import.meta.url), 'utf8');

function cliente(modulo, pathname) {
  const listeners = {};
  const store = {};
  const sandbox = {
    console, setTimeout, Date, JSON, Error, Blob: class { constructor(p) { this.p = p; } },
    location: { pathname, hash: '', href: 'https://kelffren.github.io/KeloSoftware' + pathname + '?token=SECRETO123' },
    navigator: { userAgent: 'PruebaKELO/1.0', sendBeacon: (url, blob) => { fetch(url, { method: 'POST', body: blob.p[0], headers: { 'Content-Type': 'application/json' } }); return true; } },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    document: { documentElement: { dataset: { version: 'prueba-20261213' } } },
    fetch: globalThis.fetch,
  };
  sandbox.window = sandbox;
  sandbox.addEventListener = (t, fn) => { (listeners[t] ??= []).push(fn); };
  sandbox.KELO_ERROR_ENDPOINT = BASE + '/errores';
  sandbox.KELO_MODULO = modulo;
  vm.createContext(sandbox);
  vm.runInContext(codigoCliente, sandbox);
  return { sandbox, listeners };
}

const casos = [
  ['meet', '/meet/', (c) => c.listeners.error.forEach((f) => f({ message: 'Cannot read properties of undefined (reading "getTracks")', error: new Error('getTracks de undefined'), filename: 'meet.js', lineno: 412, colno: 9, target: c.sandbox }))],
  ['curso', '/curso/dia-1', (c) => c.listeners.unhandledrejection.forEach((f) => f({ reason: new Error('Fallo guardando progreso clave=NO-DEBE-SALIR') }))],
  ['business-os', '/business/cobros', (c) => c.sandbox.KELOError.registrar('HTTP 401 creando sala (prueba) con Bearer abcdefgh12345678', 'crear reunión')],
];
const codigos = [];
for (const [mod, path, disparar] of casos) {
  const c = cliente(mod, path);
  disparar(c);
  const ev = c.sandbox.KELOError.ultimo();
  codigos.push(ev.codigo);
  console.log(`CLIENTE ${mod}: ${ev.codigo} | ${ev.tipo} | ${ev.mensaje}`);
  if (/SECRETO123|NO-DEBE-SALIR|abcdefgh12345678/.test(JSON.stringify(ev))) { console.error('FALLO: secreto sin redactar'); process.exit(1); }
}
await new Promise((r) => setTimeout(r, 600));
console.log('\n--- GET /errores/resumen ---');
console.log(await (await fetch(BASE + '/errores/resumen?n=10')).text());
for (const cod of codigos) {
  const ev = await (await fetch(`${BASE}/errores/${cod}`)).json();
  console.log(`BUSCAR ${cod}: módulo=${ev.modulo} mensaje="${ev.mensaje.slice(0, 70)}"`);
  if (!ev.codigo) { console.error('FALLO buscando ' + cod); process.exit(1); }
}
console.log('\nPRUEBA PASS: 3 módulos, códigos localizables, secretos redactados.');
