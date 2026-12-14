// KELO Error Log — servidor (OVH, sin dependencias, cero tokens).
// POST /errores            recibe un error del cliente (JSON), lo guarda JSONL.
// GET  /errores/resumen    últimos errores en texto claro (para Muse/fundador).
// GET  /errores/KELO-ERR-XXXXXX   busca un código exacto.
// GET  /errores/salud      OK + conteo.
// Privacidad: redacta claves/tokens/correos otra vez en servidor; tope de tamaño.
import http from 'node:http';
import fs from 'node:fs';

const PORT = process.env.PORT || 8091;
const ARCHIVO = process.env.ERRORES_FILE || '/opt/kelo/errores/errores.jsonl';

function redactar(s) {
  return String(s ?? '')
    .replace(/([?&](?:k|key|token|clave|password|passwd|secret|auth|api[_-]?key)=)[^&\s"']+/gi, '$1[OCULTO]')
    .replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._\-+/=]+/g, '$1 [OCULTO]')
    .replace(/\b(?:ghp|gho|github_pat|sk|rk|pk)_[A-Za-z0-9_\-]{8,}/g, '[OCULTO]')
    .replace(/("(?:password|passwd|clave|token|secret|api[_-]?key|authorization)"\s*:\s*")[^"]*(")/gi, '$1[OCULTO]$2')
    .replace(/\b(password|passwd|clave|token|secret|api[_-]?key)\s*[:=]\s*[^\s"',;]+/gi, '$1=[OCULTO]')
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[correo]')
    .slice(0, 4000);
}
function leerTodos() {
  try {
    return fs.readFileSync(ARCHIVO, 'utf8').trim().split('\n').filter(Boolean)
      .map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  } catch { return []; }
}
function guardar(ev) {
  fs.mkdirSync(new URL('.', `file://${ARCHIVO}`).pathname, { recursive: true });
  fs.appendFileSync(ARCHIVO, JSON.stringify(ev) + '\n');
}
const servidor = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(obj)); };
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'Content-Type' }); return res.end(); }

  if (req.method === 'POST' && url.pathname === '/errores') {
    let cuerpo = '';
    req.on('data', (c) => { cuerpo += c; if (cuerpo.length > 32768) req.destroy(); });
    req.on('end', () => {
      try {
        const e = JSON.parse(cuerpo);
        const ev = {
          codigo: redactar(e.codigo).slice(0, 24) || 'KELO-ERR-SINCOD',
          recibidoET: new Date().toLocaleString('es-US', { timeZone: 'America/New_York' }) + ' ET',
          fechaET: redactar(e.fechaET).slice(0, 60), tipo: redactar(e.tipo).slice(0, 30),
          modulo: redactar(e.modulo).slice(0, 40), pantalla: redactar(e.pantalla).slice(0, 200),
          mensaje: redactar(e.mensaje), stack: redactar(e.stack), url: redactar(e.url).slice(0, 500),
          navegador: redactar(e.navegador).slice(0, 200), version: redactar(e.version).slice(0, 60),
          contexto: redactar(e.contexto).slice(0, 500),
        };
        guardar(ev);
        console.log(`[error] ${ev.codigo} ${ev.modulo} ${ev.mensaje.slice(0, 120)}`);
        json(201, { ok: true, codigo: ev.codigo });
      } catch { json(400, { ok: false, error: 'JSON inválido' }); }
    });
    return;
  }
  if (req.method === 'GET' && url.pathname === '/errores/salud') {
    return json(200, { ok: true, errores: leerTodos().length });
  }
  if (req.method === 'GET' && url.pathname === '/errores/resumen') {
    const n = Math.min(parseInt(url.searchParams.get('n') || '20', 10) || 20, 200);
    const ult = leerTodos().slice(-n).reverse();
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end(ult.length
      ? ult.map((e) => `${e.codigo} | ${e.fechaET || e.recibidoET} | ${e.modulo} | ${e.tipo} | ${e.mensaje}`).join('\n') + '\n'
      : 'Sin errores registrados.\n');
  }
  const m = url.pathname.match(/^\/errores\/(KELO-ERR-[A-Z0-9-]+)$/i);
  if (req.method === 'GET' && m) {
    const ev = leerTodos().filter((e) => e.codigo.toUpperCase() === m[1].toUpperCase()).pop();
    return ev ? json(200, ev) : json(404, { ok: false, error: 'Código no encontrado: ' + m[1] });
  }
  json(404, { ok: false, error: 'Ruta no existe' });
});
servidor.listen(PORT, () => console.log(`KELO Error Log escuchando en :${PORT} → ${ARCHIVO}`));
