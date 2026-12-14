/**
 * Subir video a todos lados — puerta del botón de Business OS.
 *
 * Guía rápida (60 segundos):
 * - Qué hace: recibe el video elegido en el iPhone (cuerpo crudo, sin
 *   multipart), lo guarda en Supabase Storage (bucket kelo-videos, se crea
 *   solo si falta) y encola una fila por plataforma en la cola real
 *   kelo_publish_queue vía BufferMuse (Instagram/Threads/Facebook/YouTube)
 *   más filas tiktok/kelotok para el nodo de la PC y la bolsa interna.
 * - Rutas: POST /subir-video/queue (video crudo + cabecera
 *   x-kelo-meta: JSON en base64url con titulo, frase, plataformas,
 *   descripcion ya rellenada y tiktokSinDescripcion),
 *   GET /subir-video/queue?hash=<sha256> (estado por plataforma).
 * - Seguridad: exige el token Supabase del propietario/admin (el mismo de
 *   Business OS, sessionStorage kelo.office.access). Sin credenciales en
 *   el frontend ni en el repo; la service key vive solo en Render.
 * - Anti-duplicados: huella sha256 del archivo; BufferMuse ya deduplica
 *   por (video_hash + platform) y aquí se responde duplicado sin reencolar.
 * - Honestidad: canal sin configurar = fila fallida con el motivo exacto
 *   al publicar; TikTok/KeloTok quedan en cola para su consumidor.
 * - Pruebas: node --test tests/subir-video.test.mjs (fetch mockeado).
 */
import express from 'express';
import { createHash } from 'node:crypto';

export const PLATAFORMAS = ['youtube', 'tiktok', 'instagram', 'facebook', 'threads', 'kelotok'];
export const BUFFERMUSE = ['instagram', 'threads', 'facebook', 'youtube'];
export const MAX_BYTES = 300 * 1024 * 1024;
export const BUCKET = 'kelo-videos';

/** Huella anti-duplicados del archivo. */
export const huella = (buf) => createHash('sha256').update(buf).digest('hex');

/** Valida y normaliza la meta que manda el botón. Lanza Error claro. */
export function validarMeta(meta) {
  if (!meta || typeof meta !== 'object') throw Error('Falta la información del video');
  const titulo = String(meta.titulo || '').trim().slice(0, 100);
  if (!titulo) throw Error('Ponle un título al video');
  const plataformas = [...new Set((meta.plataformas || []).map((p) => String(p).toLowerCase()))]
    .filter((p) => PLATAFORMAS.includes(p));
  if (!plataformas.length) throw Error('Elige al menos una plataforma');
  return {
    titulo,
    frase: String(meta.frase || '').trim().slice(0, 200),
    plataformas,
    descripcion: String(meta.descripcion || '').slice(0, 4000),
    tiktokSinDescripcion: meta.tiktokSinDescripcion === true,
    nombreArchivo: String(meta.nombreArchivo || 'video.mp4').slice(0, 120),
  };
}

/** Descripción final por plataforma (TikTok puede ir sin descripción). */
export function descripcionDe(meta, plataforma) {
  if (plataforma === 'tiktok' && meta.tiktokSinDescripcion) return '';
  return meta.descripcion;
}

/**
 * Monta las rutas. Dependencias inyectadas desde server.mjs:
 * - lookupUser(token) -> usuario Supabase o null
 * - ownerId: id del propietario (COMPUTER_OWNER_ID); admin también pasa
 * - enqueue(body) -> filas BufferMuse (engine.enqueue)
 * - supabase: { url, key } service key solo en servidor
 * - fetchImpl para pruebas
 */
export function mountSubirVideo(app, { lookupUser, ownerId, enqueue, supabase, fetchImpl = fetch } = {}) {
  const sbHeaders = {
    apikey: supabase.key,
    ...(supabase.key.startsWith('sb_secret_') ? {} : { Authorization: 'Bearer ' + supabase.key }),
  };

  async function autorizado(req) {
    const token = String(req.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return false;
    const user = await lookupUser(token).catch(() => null);
    return Boolean(user && (user.id === ownerId || user.app_metadata?.kelo_admin === true));
  }

  async function asegurarBucket() {
    const r = await fetchImpl(supabase.url + '/storage/v1/bucket', {
      method: 'POST',
      headers: { ...sbHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok && r.status !== 409) throw Error('No se pudo preparar el almacén de videos (' + r.status + ')');
  }

  async function guardarVideo(hash, buf, contentType) {
    await asegurarBucket();
    const path = hash + '.mp4';
    const r = await fetchImpl(supabase.url + '/storage/v1/object/' + BUCKET + '/' + path, {
      method: 'POST',
      headers: { ...sbHeaders, 'Content-Type': contentType || 'video/mp4', 'x-upsert': 'true' },
      body: buf,
      signal: AbortSignal.timeout(120000),
    });
    if (!r.ok) throw Error('No se pudo guardar el video (' + r.status + ')');
    return supabase.url + '/storage/v1/object/public/' + BUCKET + '/' + path;
  }

  async function encolarExtra(meta, hash, videoUrl) {
    // TikTok (nodo PC) y KeloTok (bolsa interna): filas en la misma cola.
    const extras = meta.plataformas.filter((p) => !BUFFERMUSE.includes(p));
    const filas = [];
    for (const platform of extras) {
      const r = await fetchImpl(supabase.url + '/rest/v1/kelo_publish_queue?on_conflict=video_hash,platform', {
        method: 'POST',
        headers: { ...sbHeaders, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify({
          video_hash: hash, platform, video_url: videoUrl,
          caption: descripcionDe(meta, platform), title: meta.titulo, status: 'queued', attempts: 0,
          ai_generated: true, scheduled_at: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw Error('Cola ' + platform + ' rechazó la fila (' + r.status + ')');
      const rows = await r.json().catch(() => []);
      filas.push({ platform, status: rows.length ? 'queued' : 'duplicate' });
    }
    return filas;
  }

  app.post('/subir-video/queue',
    express.raw({ type: ['video/*', 'application/octet-stream'], limit: MAX_BYTES }),
    async (req, res) => {
      try {
        if (!(await autorizado(req))) return res.status(401).json({ error: 'Entra a Business OS con tu cuenta para subir videos' });
        if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'No llegó el video' });
        let meta;
        try {
          meta = validarMeta(JSON.parse(Buffer.from(String(req.get('x-kelo-meta') || ''), 'base64url').toString('utf8')));
        } catch (e) { return res.status(400).json({ error: e.message }); }
        const hash = huella(req.body);
        const videoUrl = await guardarVideo(hash, req.body, req.get('content-type'));
        const channels = {};
        for (const p of meta.plataformas.filter((x) => BUFFERMUSE.includes(x))) {
          channels[p] = p === 'youtube'
            ? { title: meta.titulo, description: descripcionDe(meta, p) }
            : { caption: descripcionDe(meta, p) };
        }
        const queued = Object.keys(channels).length
          ? await enqueue({ videoUrl, videoHash: hash, caption: meta.descripcion, aiGenerated: true, channels })
          : [];
        const queueHash = createHash('sha256').update(hash).digest('hex'); // BufferMuse hashea el videoHash otra vez
        const extras = await encolarExtra(meta, queueHash, videoUrl);
        return res.status(201).json({ ok: true, hash, queueHash, videoUrl, queued, extras });
      } catch (e) { return res.status(502).json({ error: e.message }); }
    });

  app.get('/subir-video/queue', async (req, res) => {
    try {
      if (!(await autorizado(req))) return res.status(401).json({ error: 'no autorizado' });
      const hash = String(req.query.hash || '');
      if (!/^[a-f0-9]{64}$/.test(hash)) return res.status(400).json({ error: 'hash inválido' });
      const r = await fetchImpl(
        supabase.url + '/rest/v1/kelo_publish_queue?video_hash=eq.' + hash +
        '&select=platform,status,permalink,last_error,attempts&order=platform.asc',
        { headers: sbHeaders, signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw Error('No se pudo leer la cola (' + r.status + ')');
      return res.json({ filas: await r.json() });
    } catch (e) { return res.status(502).json({ error: e.message }); }
  });

  return { autorizado };
}
