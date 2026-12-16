// KELO Library · Edge Function siempre despierta (orden fundador 2026-12-13:
// ningún clic visible espera a Render dormido). Sustituye a Render en:
//   GET  ?action=open&t=TOKEN        píxel de apertura 1×1 (GIF siempre)
//   GET  ?action=kick                espectadores Kick keloenglish (caché 45 s)
//   GET  ?action=youtube             suma espectadores de todos los directos YouTube @keloenglish (caché 60 s)
//   POST {action:'track',token}      clic descarga/video firmado -> registra
//   POST {action:'delivery-download',token}  descarga desde enlace de entrega
//   POST {action:'unsubscribe',token}        baja firmada -> optout
// Seguridad: HMAC-SHA256 con el secreto compartido de la tabla privada
// kelo_library_secret (generado por SQL, leído con service role, caché en
// memoria). Nadie copia ni pega claves: el motor firmante lee la misma
// tabla. Env LIBRARY_SECRET, si existe, solo verifica tokens viejos.
// Sin secreto no registra nada. Destinos de lista fija: sin open-redirect.
// Deploy: Supabase Dashboard -> Edge Functions -> kelo-library, Verify JWT
// OFF (el píxel y el beacon no llevan sesión). Sin secretos que pegar.
const env = (n: string) => Deno.env.get(n) || '';
const SUPABASE_URL = env('SUPABASE_URL');
const SERVICE = env('SUPABASE_SERVICE_ROLE_KEY');
const ENV_SECRET = env('LIBRARY_SECRET');
let tableSecret: string | null = null, tableSecretAt = 0;
async function secrets(): Promise<string[]> {
  if (!tableSecret || Date.now() - tableSecretAt > 300000) {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/kelo_library_secret?select=secret&limit=1`,
        { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` },
          signal: AbortSignal.timeout(8000) });
      if (r.ok) { const rows = await r.json().catch(() => null);
        const v = Array.isArray(rows) ? rows[0]?.secret : null;
        if (typeof v === 'string' && v.length >= 16) tableSecret = v; }
    } catch { /* se queda el último bueno o el de entorno */ }
    tableSecretAt = Date.now();
  }
  return [tableSecret, ENV_SECRET].filter((v, i, a): v is string =>
    !!v && v.length >= 16 && a.indexOf(v) === i);
}
const BOOKS = new Set(['el-codigo-del-ingles', 'el-mapa-completo', 'el-secreto-del-ingles-rapido']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const cors = {
  'Access-Control-Allow-Origin': 'https://kelffren.github.io',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const GIF = Uint8Array.from(atob('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'), c => c.charCodeAt(0));

const b64urlToBytes = (s: string) => {
  const b = s.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(b + '='.repeat((4 - b.length % 4) % 4)), c => c.charCodeAt(0));
};
async function verifyToken(token: unknown): Promise<any | null> {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  for (const secret of await secrets()) {
    try {
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
      const ok = await crypto.subtle.verify('HMAC', key, b64urlToBytes(sig),
        new TextEncoder().encode(payload));
      if (ok) return JSON.parse(new TextDecoder().decode(b64urlToBytes(payload)));
    } catch { /* prueba el siguiente secreto */ }
  }
  return null;
}
async function rest(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`,
      'Content-Type': 'application/json', ...(init.headers || {}) },
    signal: AbortSignal.timeout(8000),
  });
  const t = await r.text();
  return { ok: r.ok, status: r.status, data: t ? JSON.parse(t) : null };
}
/** Inserta o incrementa contador único por clave (mismo criterio que Render). */
async function bump(table: string, row: Record<string, unknown>, conflict: string,
    countCol: string, lastCol: string) {
  const ins = await rest(`${table}?on_conflict=${conflict}`, {
    method: 'POST', body: JSON.stringify({ ...row, [countCol]: 1 }),
    headers: { Prefer: 'resolution=ignore-duplicates,return=representation' } });
  if (Array.isArray(ins.data) && ins.data.length) return;
  const q = conflict.split(',').map(k => `${k}=eq.${encodeURIComponent(String(row[k]))}`).join('&');
  const cur = await rest(`${table}?${q}&select=${countCol}&limit=1`);
  await rest(`${table}?${q}`, { method: 'PATCH',
    body: JSON.stringify({ [countCol]: (cur.data?.[0]?.[countCol] || 1) + 1, [lastCol]: row[lastCol] }),
    headers: { Prefer: 'return=minimal' } });
}
const nowIso = () => new Date().toISOString();
async function recordDownload(email: string, book: string) {
  const at = nowIso();
  await bump('library_sequence_clicks',
    { email, kind: 'descarga', step: 0, book, first_clicked_at: at, last_clicked_at: at },
    'email,kind,step,book', 'clicks', 'last_clicked_at');
  await rest(`library_leads?email=eq.${encodeURIComponent(email)}&book=eq.${encodeURIComponent(book)}&downloaded_at=is.null`,
    { method: 'PATCH', body: JSON.stringify({ downloaded_at: at }), headers: { Prefer: 'return=minimal' } });
}

let kickCache: any = null, kickAt = 0;
async function kickStatus() {
  if (kickCache && Date.now() - kickAt < 45000) return kickCache;
  try {
    const r = await fetch('https://kick.com/api/v2/channels/keloenglish',
      { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('kick_' + r.status);
    const d = await r.json();
    const live = d?.livestream && typeof d.livestream === 'object' ? d.livestream : null;
    kickCache = { ok: true, enVivo: !!live,
      espectadores: live && Number.isFinite(+live.viewer_count) ? +live.viewer_count : null,
      seguidores: Number.isFinite(+d?.followers_count) ? +d.followers_count : null,
      titulo: live ? String(live.session_title || '').slice(0, 140) || null : null,
      canal: 'keloenglish', actualizado: nowIso() };
    kickAt = Date.now();
  } catch { /* último dato bueno o null honesto */ }
  return kickCache;
}

let ytCache: any = null, ytAt = 0;
/* Suma TODOS los directos públicos del canal (orden fundador 2026-12-15
   23:12 ET: «unifica todos los directos de youtube en el conteo»). */
async function youtubeStatus() {
  if (ytCache && Date.now() - ytAt < 60000) return ytCache;
  try {
    const h = { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en-US' };
    const r = await fetch('https://www.youtube.com/@keloenglish/streams',
      { headers: h, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('yt_' + r.status);
    const t = await r.text();
    const ids = [...new Set([...t.matchAll(
      /"badgeStyle":"THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE","animationActivationTargetId":"([\w-]{11})"/g)]
      .map(m => m[1]))].slice(0, 10);
    let espectadores = 0, contados = 0;
    await Promise.all(ids.map(async id => {
      try {
        const w = await fetch('https://www.youtube.com/watch?v=' + id,
          { headers: h, signal: AbortSignal.timeout(8000) });
        if (!w.ok) return;
        const m = (await w.text()).match(/"text":"([\d,]+) watching now"/);
        if (m) { espectadores += +m[1].replace(/,/g, ''); contados++; }
      } catch { /* ese directo no suma, no inventa */ }
    }));
    ytCache = { ok: true, enVivo: ids.length > 0,
      espectadores: ids.length ? espectadores : null,
      directos: ids.length, contados,
      canal: 'keloenglish', actualizado: nowIso() };
    ytAt = Date.now();
  } catch { /* último dato bueno o null honesto */ }
  return ytCache;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const url = new URL(req.url);
  const action = url.searchParams.get('action') || '';
  try {
    if (req.method === 'GET' && action === 'open') {
      const d = await verifyToken(url.searchParams.get('t'));
      if (d?.purpose === 'track' && d.kind === 'apertura' && EMAIL_RE.test(d.email || '') &&
          Number.isInteger(d.step) && d.step >= 1 && d.step <= 7) {
        const at = nowIso();
        await bump('library_sequence_opens',
          { email: d.email, step: d.step, first_opened_at: at, last_opened_at: at },
          'email,step', 'opens', 'last_opened_at').catch(() => {});
      }
      return new Response(GIF, { headers: { ...cors, 'Content-Type': 'image/gif',
        'Cache-Control': 'no-store, no-cache, must-revalidate, private', Pragma: 'no-cache', Expires: '0' } });
    }
    if (req.method === 'GET' && action === 'youtube') {
      const y = await youtubeStatus();
      return y ? json(y) : json({ ok: false, error: 'youtube_sin_dato' });
    }
    if (req.method === 'GET' && action === 'kick') {
      const k = await kickStatus();
      return k ? json(k) : json({ ok: false, error: 'kick_sin_dato' });
    }
    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const d = await verifyToken(body.token);
      if (!d) return json({ ok: false, error: 'token_invalido' }, 410);
      if (body.action === 'unsubscribe') {
        if (d.purpose !== 'secuencia-baja' || !EMAIL_RE.test(d.email || ''))
          return json({ ok: false, error: 'token_invalido' }, 410);
        const r = await rest('library_sequence_optouts?on_conflict=email', {
          method: 'POST', body: JSON.stringify({ email: d.email, source: 'enlace_correo' }),
          headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' } });
        return r.ok ? json({ ok: true }) : json({ ok: false, error: 'no_registrado' }, 503);
      }
      if (body.action === 'track' && d.purpose === 'track' && EMAIL_RE.test(d.email || '')) {
        if (d.kind === 'descarga' && BOOKS.has(d.book)) {
          await recordDownload(d.email, d.book); return json({ ok: true });
        }
        if (d.kind === 'video' && Number.isInteger(d.step) && d.step >= 1 && d.step <= 7) {
          const at = nowIso();
          await bump('library_sequence_clicks',
            { email: d.email, kind: 'video', step: d.step, book: '', first_clicked_at: at, last_clicked_at: at },
            'email,kind,step,book', 'clicks', 'last_clicked_at');
          return json({ ok: true });
        }
      }
      if (body.action === 'delivery-download' && BOOKS.has(d.book) &&
          EMAIL_RE.test(d.email || '') && typeof d.exp === 'number' && d.exp > Date.now()) {
        await recordDownload(d.email, d.book); return json({ ok: true });
      }
      return json({ ok: false, error: 'token_invalido' }, 410);
    }
    return json({ ok: false, error: 'accion_invalida' }, 400);
  } catch { return json({ ok: false, error: 'no_disponible' }, 503); }
});
