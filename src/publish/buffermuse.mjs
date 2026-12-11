/**
 * BufferMuse — programador propio de KELO, tipo Buffer, con APIs oficiales.
 *
 * Guía rápida (60 segundos):
 * - Qué hace: una sola llamada encola un video para Instagram Reels,
 *   Threads, Facebook Page Reels y YouTube Shorts, cada canal con su copy
 *   nativo y su horario. Un «tick» periódico publica lo vencido, reintenta
 *   con backoff y guarda el enlace publicado. Es el motor de la orden
 *   «publícalo en todos lados» sin depender de Buffer (TikTok queda fuera:
 *   su API exige auditoría para publicar en público).
 * - Dónde vive: se monta en server.mjs con mountBufferMuse(app, ...).
 *   Rutas: GET /publish/health (público, sin secretos), GET /publish/panel,
 *   POST /publish/queue, GET /publish/queue, POST /publish/queue/:id/cancel,
 *   POST /publish/tick (scheduler) y callbacks OAuth de YouTube/Threads.
 *   Todo lo que escribe exige el secreto admin (Bearer o x-publish-secret).
 * - Cola: tabla Supabase kelo_publish_queue (docs/sql/kelo_publish_queue.sql)
 *   con anti-duplicados único (video_hash + platform). Si Supabase o la
 *   tabla faltan, cae a memoria del proceso y health lo dice (límite
 *   honesto: un reinicio de Render olvida la cola en memoria).
 * - Inerte sin credenciales: cada canal sin env vars se reporta en health
 *   como no configurado y sus publicaciones fallan con error claro, sin
 *   tocar ManyMuse, PvP, Meet, Library ni WhatsApp.
 * - Secretos: nunca en el repo ni en logs. Tokens de YouTube/Threads
 *   obtenidos por OAuth se guardan sellados (AES-256-GCM, patrón ManyMuse)
 *   vía tokenStore que inyecta server.mjs; el resto va en Render Environment.
 * - Pruebas: node --test tests/buffermuse.test.mjs (fetch mockeado).
 * - Guía del fundador: docs/BUFFERMUSE.md.
 */
import express from 'express';
import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

/** Canales soportados en el MVP (cuentas propias, sin App Review). */
export const PLATFORMS = ['instagram', 'threads', 'facebook', 'youtube'];

/** Reintentos máximos antes de marcar failed (backoff en BACKOFF_MS). */
export const MAX_ATTEMPTS = 5;
export const BACKOFF_MS = [60_000, 300_000, 900_000, 3_600_000];

/**
 * YouTube se sube con antelación y queda privado con publishAt: así el
 * Short sale a la hora exacta aunque el tick llegue tarde. El resto de
 * canales publica al vencer su horario.
 */
export const LEAD_MS = { youtube: 6 * 3600_000 };

const THREADS_TEXT_LIMIT = 500;
const YOUTUBE_TITLE_LIMIT = 100;
const MAX_VIDEO_BYTES = 300 * 1024 * 1024;

/** Comparación de secretos en tiempo constante. */
export function secretsEqual(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Huella anti-duplicados. Si producción pasa videoHash (hash del archivo)
 * se usa ese; si no, hash de la URL (detecta re-encolar el mismo enlace,
 * no el mismo archivo servido desde otra URL).
 */
export function videoHashOf({ videoUrl = '', videoHash = '', caption = '' } = {}) {
  const seed = videoHash || videoUrl || caption;
  return createHash('sha256').update(String(seed)).digest('hex');
}

/**
 * Lee la configuración desde env vars. Reutiliza las de ManyMuse para
 * Instagram (INSTAGRAM_*) salvo override PUBLISH_INSTAGRAM_*.
 * Nunca devuelve valores en health: solo nombres de lo que falta.
 */
export function configFromEnv(env = {}) {
  const pick = (name) => String(env[name] || '').trim();
  const config = {
    adminSecret: pick('PUBLISH_ADMIN_SECRET') || pick('ADMIN_KEY'),
    tickSecret: pick('PUBLISH_TICK_SECRET'),
    supabaseUrl: pick('SUPABASE_URL'),
    supabaseKey: pick('SUPABASE_SERVICE_KEY'),
    instagram: {
      token: pick('PUBLISH_INSTAGRAM_TOKEN') || pick('INSTAGRAM_ACCESS_TOKEN'),
      userId: pick('PUBLISH_INSTAGRAM_USER_ID') || pick('INSTAGRAM_USER_ID'),
      apiHost: pick('INSTAGRAM_API_HOST') || 'graph.facebook.com',
      apiVersion: pick('INSTAGRAM_API_VERSION') || 'v27.0',
    },
    threads: {
      token: pick('THREADS_ACCESS_TOKEN'),
      userId: pick('THREADS_USER_ID'),
      appId: pick('THREADS_APP_ID'),
      appSecret: pick('THREADS_APP_SECRET'),
      redirectUri: pick('THREADS_REDIRECT_URI') ||
        'https://kelo-software-inbox.onrender.com/publish/threads/callback',
    },
    facebook: {
      pageId: pick('FACEBOOK_PAGE_ID'),
      pageToken: pick('FACEBOOK_PAGE_ACCESS_TOKEN'),
      apiVersion: pick('FACEBOOK_API_VERSION') || pick('INSTAGRAM_API_VERSION') || 'v27.0',
    },
    youtube: {
      clientId: pick('YOUTUBE_CLIENT_ID'),
      clientSecret: pick('YOUTUBE_CLIENT_SECRET'),
      refreshToken: pick('YOUTUBE_REFRESH_TOKEN'),
      redirectUri: pick('YOUTUBE_REDIRECT_URI') ||
        'https://kelo-software-inbox.onrender.com/publish/youtube/callback',
      categoryId: pick('YOUTUBE_CATEGORY_ID') || '27', // 27 = Education
    },
  };
  config.channels = {
    instagram: channelStatus([
      ['INSTAGRAM_ACCESS_TOKEN o PUBLISH_INSTAGRAM_TOKEN', config.instagram.token],
      ['INSTAGRAM_USER_ID o PUBLISH_INSTAGRAM_USER_ID', config.instagram.userId],
    ]),
    threads: channelStatus([
      ['THREADS_USER_ID', config.threads.userId],
      ['THREADS_ACCESS_TOKEN (o conectar por OAuth)', config.threads.token || config.threads.appId],
    ]),
    facebook: channelStatus([
      ['FACEBOOK_PAGE_ID', config.facebook.pageId],
      ['FACEBOOK_PAGE_ACCESS_TOKEN', config.facebook.pageToken],
    ]),
    youtube: channelStatus([
      ['YOUTUBE_CLIENT_ID', config.youtube.clientId],
      ['YOUTUBE_CLIENT_SECRET', config.youtube.clientSecret],
      ['YOUTUBE_REFRESH_TOKEN (o conectar por OAuth)', config.youtube.refreshToken || config.youtube.clientId],
    ]),
  };
  return config;
}

function channelStatus(pairs) {
  const missing = pairs.filter(([, value]) => !value).map(([name]) => name);
  return { configured: missing.length === 0, missing };
}

/** Error de publicación con pista de si merece reintento. */
export class PublishError extends Error {
  constructor(message, { retryable = true, status = 0 } = {}) {
    super(message);
    this.retryable = retryable;
    this.status = status;
  }
}

async function readJson(response) {
  const text = await response.text().catch(() => '');
  try { return text ? JSON.parse(text) : {}; } catch { return { raw: text.slice(0, 300) }; }
}

function platformError(platform, response, json) {
  const message = json?.error?.message || json?.error_description ||
    (typeof json?.error === 'string' ? json.error : '') ||
    `${platform} HTTP ${response.status}`;
  // 4xx de validación/permiso no se arregla reintentando igual; 429/5xx sí.
  const retryable = response.status === 429 || response.status >= 500;
  return new PublishError(`${platform}: ${message}`, { retryable, status: response.status });
}

/** Llamada JSON genérica a una API oficial; lanza PublishError si rechaza. */
async function apiJson(fetchImpl, platform, url, { method = 'GET', headers = {}, body, form } = {}) {
  const response = await fetchImpl(url, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    ...(form ? { body: new URLSearchParams(form).toString() } : {}),
    signal: AbortSignal.timeout(60_000),
  });
  const json = await readJson(response);
  if (!response.ok) throw platformError(platform, response, json);
  return json;
}

const sleepDefault = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Adaptadores por plataforma. Cada publish(item) devuelve
 * { externalId, permalink } tras verificar la publicación, o lanza
 * PublishError. item: fila de la cola (video_url, caption, title, ...).
 */
export function createAdapters({ config, fetchImpl = fetch, tokenStore, sleep = sleepDefault, pollMs = 5000, pollTries = 36, log = console }) {
  const ig = config.instagram;
  const igBase = `https://${ig.apiHost}/${ig.apiVersion}`;
  const fbBase = `https://graph.facebook.com/${config.facebook.apiVersion}`;
  const threadsBase = 'https://graph.threads.net/v1.0';

  async function instagram(item) {
    if (!ig.token || !ig.userId) throw new PublishError('instagram: canal no configurado', { retryable: false });
    const headers = { Authorization: `Bearer ${ig.token}` };
    const container = await apiJson(fetchImpl, 'instagram', `${igBase}/${ig.userId}/media`, {
      method: 'POST', headers,
      body: { media_type: 'REELS', video_url: item.video_url, caption: item.caption || '', share_to_feed: true },
    });
    if (!container.id) throw new PublishError('instagram: Meta no devolvió contenedor');
    // Meta procesa el video en segundo plano: publicar antes de FINISHED
    // devuelve error, así que se espera el estado del contenedor.
    for (let attempt = 0; attempt < pollTries; attempt++) {
      const state = await apiJson(fetchImpl, 'instagram',
        `${igBase}/${container.id}?fields=status_code,status`, { headers });
      if (state.status_code === 'FINISHED') break;
      if (state.status_code === 'ERROR' || state.status_code === 'EXPIRED') {
        throw new PublishError(`instagram: contenedor ${state.status_code} ${state.status || ''}`.trim(), { retryable: false });
      }
      if (attempt === pollTries - 1) throw new PublishError('instagram: el contenedor no terminó de procesar');
      await sleep(pollMs);
    }
    const published = await apiJson(fetchImpl, 'instagram', `${igBase}/${ig.userId}/media_publish`, {
      method: 'POST', headers, body: { creation_id: container.id },
    });
    if (!published.id) throw new PublishError('instagram: media_publish sin id');
    let permalink = '';
    try {
      const media = await apiJson(fetchImpl, 'instagram', `${igBase}/${published.id}?fields=permalink`, { headers });
      permalink = media.permalink || '';
    } catch (e) { log.warn?.('[buffermuse] permalink IG no leído:', e.message); }
    return { externalId: published.id, permalink };
  }

  async function threadsToken() {
    const stored = tokenStore ? await tokenStore.load('publish:threads').catch(() => null) : null;
    if (stored?.token) {
      // Token largo de 60 días: refrescar si tiene más de 7 días guardado
      // (Meta exige que el token tenga al menos 24 h para refrescarlo).
      const ageMs = Date.now() - (stored.savedAt || 0);
      if (stored.savedAt && ageMs > 7 * 24 * 3600_000) {
        try {
          const refreshed = await apiJson(fetchImpl, 'threads',
            `${threadsBase}/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(stored.token)}`);
          if (refreshed.access_token) {
            await tokenStore.save('publish:threads', { token: refreshed.access_token, userId: stored.userId || config.threads.userId });
            return refreshed.access_token;
          }
        } catch (e) { log.warn?.('[buffermuse] refresco Threads falló, uso el token guardado:', e.message); }
      }
      return stored.token;
    }
    return config.threads.token;
  }

  async function threads(item) {
    const token = await threadsToken();
    const userId = config.threads.userId;
    if (!token || !userId) throw new PublishError('threads: canal no configurado', { retryable: false });
    const headers = { Authorization: `Bearer ${token}` };
    const text = String(item.caption || '').slice(0, THREADS_TEXT_LIMIT);
    const container = await apiJson(fetchImpl, 'threads', `${threadsBase}/${userId}/threads`, {
      method: 'POST', headers,
      body: item.video_url
        ? { media_type: 'VIDEO', video_url: item.video_url, text }
        : { media_type: 'TEXT', text },
    });
    if (!container.id) throw new PublishError('threads: Meta no devolvió contenedor');
    if (item.video_url) await sleep(Math.min(pollMs, 30_000)); // Meta pide ~30 s de proceso
    const published = await apiJson(fetchImpl, 'threads', `${threadsBase}/${userId}/threads_publish`, {
      method: 'POST', headers, body: { creation_id: container.id },
    });
    if (!published.id) throw new PublishError('threads: threads_publish sin id');
    let permalink = '';
    try {
      const post = await apiJson(fetchImpl, 'threads', `${threadsBase}/${published.id}?fields=permalink`, { headers });
      permalink = post.permalink || '';
    } catch (e) { log.warn?.('[buffermuse] permalink Threads no leído:', e.message); }
    return { externalId: published.id, permalink };
  }

  async function facebook(item) {
    const { pageId, pageToken } = config.facebook;
    if (!pageId || !pageToken) throw new PublishError('facebook: canal no configurado (falta identificar la página KELO)', { retryable: false });
    const headers = { Authorization: `Bearer ${pageToken}` };
    // Reels de Page en 3 fases: start → subir a rupload → finish.
    const start = await apiJson(fetchImpl, 'facebook', `${fbBase}/${pageId}/video_reels`, {
      method: 'POST', headers, body: { upload_phase: 'start' },
    });
    const videoId = start.video_id;
    if (!videoId) throw new PublishError('facebook: start sin video_id');
    const uploadUrl = start.upload_url ||
      `https://rupload.facebook.com/video-upload/${config.facebook.apiVersion}/${videoId}`;
    // Subida desde URL pública (file_url): Meta descarga el archivo.
    // Ojo: rupload usa el esquema «OAuth», no «Bearer».
    const upload = await fetchImpl(uploadUrl, {
      method: 'POST',
      headers: { Authorization: `OAuth ${pageToken}`, file_url: item.video_url },
      signal: AbortSignal.timeout(120_000),
    });
    const uploadJson = await readJson(upload);
    if (!upload.ok || uploadJson.success === false) throw platformError('facebook', upload, uploadJson);
    const finish = await apiJson(fetchImpl, 'facebook', `${fbBase}/${pageId}/video_reels`, {
      method: 'POST', headers,
      body: { upload_phase: 'finish', video_id: videoId, video_state: 'PUBLISHED', description: item.caption || '' },
    });
    if (finish.success === false) throw new PublishError('facebook: finish rechazado');
    let permalink = `https://www.facebook.com/reel/${videoId}`;
    try {
      const video = await apiJson(fetchImpl, 'facebook', `${fbBase}/${videoId}?fields=status,permalink_url`, { headers });
      if (video.permalink_url) permalink = video.permalink_url.startsWith('http') ? video.permalink_url : `https://www.facebook.com${video.permalink_url}`;
    } catch (e) { log.warn?.('[buffermuse] estado FB no leído:', e.message); }
    return { externalId: videoId, permalink };
  }

  async function youtubeAccessToken() {
    const stored = tokenStore ? await tokenStore.load('publish:youtube').catch(() => null) : null;
    const refreshToken = stored?.token || config.youtube.refreshToken;
    if (!config.youtube.clientId || !config.youtube.clientSecret || !refreshToken) {
      throw new PublishError('youtube: canal no configurado', { retryable: false });
    }
    const json = await apiJson(fetchImpl, 'youtube', 'https://oauth2.googleapis.com/token', {
      method: 'POST',
      form: {
        client_id: config.youtube.clientId,
        client_secret: config.youtube.clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      },
    });
    if (!json.access_token) throw new PublishError('youtube: Google no devolvió access_token');
    return json.access_token;
  }

  async function youtube(item) {
    const accessToken = await youtubeAccessToken();
    // Descargar el video (los Shorts KELO pesan pocos MB; tope 300 MB).
    const download = await fetchImpl(item.video_url, { signal: AbortSignal.timeout(120_000) });
    if (!download.ok) throw new PublishError(`youtube: no pude descargar el video (HTTP ${download.status})`);
    const bytes = Buffer.from(await download.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_VIDEO_BYTES) {
      throw new PublishError(`youtube: tamaño de video no soportado (${bytes.length} bytes)`, { retryable: false });
    }
    const scheduledAt = Date.parse(item.scheduled_at);
    const publishAt = Number.isFinite(scheduledAt) && scheduledAt > Date.now() + 60_000
      ? new Date(scheduledAt).toISOString() : null;
    const metadata = {
      snippet: {
        title: String(item.title || item.caption || 'KELO Academy').slice(0, YOUTUBE_TITLE_LIMIT),
        description: item.description || item.caption || '',
        tags: Array.isArray(item.tags) ? item.tags.slice(0, 30) : [],
        categoryId: config.youtube.categoryId,
        defaultLanguage: 'es',
      },
      status: {
        privacyStatus: publishAt ? 'private' : 'public',
        ...(publishAt ? { publishAt } : {}),
        selfDeclaredMadeForKids: false,
        ...(item.ai_generated ? { containsSyntheticMedia: true } : {}),
      },
    };
    // Subida resumable oficial: init devuelve la URL de sesión en Location.
    const init = await fetchImpl(
      'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'X-Upload-Content-Length': String(bytes.length),
          'X-Upload-Content-Type': 'video/mp4',
        },
        body: JSON.stringify(metadata),
        signal: AbortSignal.timeout(60_000),
      });
    if (!init.ok) throw platformError('youtube', init, await readJson(init));
    const sessionUrl = init.headers.get('location');
    if (!sessionUrl) throw new PublishError('youtube: Google no devolvió URL de subida');
    const upload = await fetchImpl(sessionUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(bytes.length) },
      body: bytes,
      signal: AbortSignal.timeout(300_000),
    });
    const json = await readJson(upload);
    if (!upload.ok || !json.id) throw platformError('youtube', upload, json);
    return { externalId: json.id, permalink: `https://www.youtube.com/shorts/${json.id}` };
  }

  return { instagram, threads, facebook, youtube };
}

/** Cola en memoria: fallback honesto si Supabase/la tabla no están. */
export function createMemoryQueueStore() {
  const rows = new Map();
  return {
    backend: 'memory',
    async insert(item) {
      for (const row of rows.values()) {
        if (row.video_hash === item.video_hash && row.platform === item.platform &&
            !['cancelled', 'failed'].includes(row.status)) {
          return { item: row, duplicate: true };
        }
      }
      const row = { id: randomUUID(), attempts: 0, status: 'queued', ...item };
      rows.set(row.id, row);
      return { item: row, duplicate: false };
    },
    async list({ status, limit = 100 } = {}) {
      return [...rows.values()]
        .filter((row) => !status || row.status === status)
        .sort((a, b) => String(a.scheduled_at).localeCompare(String(b.scheduled_at)))
        .slice(0, limit);
    },
    async due(nowIso, horizonIso) {
      return [...rows.values()]
        .filter((row) => row.status === 'queued' && row.scheduled_at <= horizonIso &&
          (!row.next_attempt_at || row.next_attempt_at <= nowIso))
        .sort((a, b) => String(a.scheduled_at).localeCompare(String(b.scheduled_at)));
    },
    async claim(id) {
      const row = rows.get(id);
      if (!row || row.status !== 'queued') return null;
      row.status = 'publishing';
      return row;
    },
    async update(id, patch) {
      const row = rows.get(id);
      if (row) Object.assign(row, patch);
      return row || null;
    },
  };
}

/** Cola persistente en Supabase (PostgREST, service key solo en backend). */
export function createSupabaseQueueStore({ url, key, fetchImpl = fetch }) {
  const base = `${url.replace(/\/$/, '')}/rest/v1/kelo_publish_queue`;
  const headers = {
    apikey: key,
    ...(key.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${key}` }),
    'Content-Type': 'application/json',
  };
  async function call(path, { method = 'GET', body, prefer } = {}) {
    const response = await fetchImpl(base + path, {
      method,
      headers: { ...headers, ...(prefer ? { Prefer: prefer } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(15_000),
    });
    const json = await readJson(response);
    if (!response.ok) {
      const error = new Error(`supabase publish queue HTTP ${response.status}: ${json?.message || ''}`.trim());
      error.status = response.status;
      throw error;
    }
    return json;
  }
  const eq = (value) => `eq.${encodeURIComponent(value)}`;
  return {
    backend: 'supabase',
    async insert(item) {
      try {
        const rows = await call('', { method: 'POST', body: item, prefer: 'return=representation' });
        return { item: rows[0], duplicate: false };
      } catch (error) {
        if (error.status === 409) {
          const rows = await call(`?video_hash=${eq(item.video_hash)}&platform=${eq(item.platform)}&order=created_at.desc&limit=1`);
          return { item: rows[0] || item, duplicate: true };
        }
        throw error;
      }
    },
    async list({ status, limit = 100 } = {}) {
      const filter = status ? `status=${eq(status)}&` : '';
      return call(`?${filter}order=scheduled_at.asc&limit=${Math.min(limit, 500)}`);
    },
    async due(nowIso, horizonIso) {
      const query = `?status=eq.queued&scheduled_at=lte.${encodeURIComponent(horizonIso)}` +
        `&or=(next_attempt_at.is.null,next_attempt_at.lte.${encodeURIComponent(nowIso)})` +
        '&order=scheduled_at.asc&limit=50';
      return call(query);
    },
    async claim(id) {
      // Claim atómico: solo gana quien pasa queued → publishing.
      const rows = await call(`?id=${eq(id)}&status=eq.queued`, {
        method: 'PATCH', body: { status: 'publishing', updated_at: new Date().toISOString() },
        prefer: 'return=representation',
      });
      return rows[0] || null;
    },
    async update(id, patch) {
      const rows = await call(`?id=${eq(id)}`, {
        method: 'PATCH', body: { ...patch, updated_at: new Date().toISOString() },
        prefer: 'return=representation',
      });
      return rows[0] || null;
    },
  };
}

/**
 * Motor: encolar, cancelar, tick. store/adapters inyectables para tests.
 * Si el store Supabase falla por tabla ausente (404) se degrada a memoria
 * una sola vez y health lo reporta; nunca se pierde el tick en silencio.
 */
export function createPublishEngine({ config, store, adapters, log = console }) {
  let activeStore = store;
  let fallbackReason = '';
  async function withStore(operation) {
    try {
      return await operation(activeStore);
    } catch (error) {
      if (activeStore.backend === 'supabase' && (error.status === 404 || error.status === 400)) {
        fallbackReason = 'tabla kelo_publish_queue no aplicada; cola en memoria';
        log.warn?.('[buffermuse]', fallbackReason);
        activeStore = createMemoryQueueStore();
        return operation(activeStore);
      }
      throw error;
    }
  }

  function validateInput(input) {
    if (!input || typeof input !== 'object') throw new PublishError('cuerpo inválido', { retryable: false });
    const channels = input.channels && typeof input.channels === 'object' ? input.channels : null;
    if (!channels || Object.keys(channels).length === 0) {
      throw new PublishError('channels requerido: {instagram:{caption}, youtube:{title,...}}', { retryable: false });
    }
    for (const platform of Object.keys(channels)) {
      if (!PLATFORMS.includes(platform)) throw new PublishError(`canal no soportado: ${platform}`, { retryable: false });
    }
    const needsVideo = Object.keys(channels).some((platform) => platform !== 'threads');
    if (needsVideo && !/^https:\/\//.test(String(input.videoUrl || ''))) {
      throw new PublishError('videoUrl https pública requerida', { retryable: false });
    }
    return channels;
  }

  async function enqueue(input) {
    const channels = validateInput(input);
    const baseHash = videoHashOf(input);
    const results = [];
    for (const [platform, copy] of Object.entries(channels)) {
      const scheduledAt = copy.scheduledAt || input.scheduledAt || new Date().toISOString();
      if (!Number.isFinite(Date.parse(scheduledAt))) {
        throw new PublishError(`scheduledAt inválido para ${platform}`, { retryable: false });
      }
      if (platform === 'youtube' && !String(copy.title || '').trim()) {
        throw new PublishError('youtube requiere title', { retryable: false });
      }
      const item = {
        video_url: input.videoUrl || null,
        // force=true permite repostear a propósito sin chocar con el único.
        video_hash: input.force ? `${baseHash}:${randomUUID()}` : baseHash,
        platform,
        caption: String(copy.caption || input.caption || '').slice(0, 2200),
        title: copy.title ? String(copy.title).slice(0, YOUTUBE_TITLE_LIMIT) : null,
        description: copy.description ? String(copy.description).slice(0, 5000) : null,
        tags: Array.isArray(copy.tags) ? copy.tags.map(String).slice(0, 30) : [],
        ai_generated: input.aiGenerated === true,
        scheduled_at: new Date(scheduledAt).toISOString(),
        status: 'queued',
        attempts: 0,
      };
      const { item: saved, duplicate } = await withStore((s) => s.insert(item));
      results.push({ platform, id: saved.id, status: saved.status, duplicate, scheduledAt: item.scheduled_at });
    }
    return results;
  }

  async function tick(now = new Date()) {
    const nowMs = now.getTime();
    const horizon = new Date(nowMs + Math.max(...Object.values(LEAD_MS), 0)).toISOString();
    const candidates = await withStore((s) => s.due(now.toISOString(), horizon));
    const summary = { checked: candidates.length, published: [], retried: [], failed: [], skipped: [] };
    for (const candidate of candidates) {
      const lead = LEAD_MS[candidate.platform] || 0;
      if (Date.parse(candidate.scheduled_at) > nowMs + lead) { summary.skipped.push(candidate.id); continue; }
      const claimed = await withStore((s) => s.claim(candidate.id));
      if (!claimed) { summary.skipped.push(candidate.id); continue; }
      try {
        const result = await adapters[candidate.platform](claimed);
        await withStore((s) => s.update(candidate.id, {
          status: 'published',
          external_id: result.externalId,
          permalink: result.permalink || null,
          last_error: null,
          published_at: new Date().toISOString(),
        }));
        summary.published.push({ id: candidate.id, platform: candidate.platform, permalink: result.permalink });
      } catch (error) {
        const attempts = (claimed.attempts || 0) + 1;
        const retryable = error.retryable !== false && attempts < MAX_ATTEMPTS;
        const patch = retryable
          ? {
              status: 'queued', attempts,
              next_attempt_at: new Date(nowMs + BACKOFF_MS[Math.min(attempts - 1, BACKOFF_MS.length - 1)]).toISOString(),
              last_error: String(error.message).slice(0, 500),
            }
          : { status: 'failed', attempts, last_error: String(error.message).slice(0, 500) };
        await withStore((s) => s.update(candidate.id, patch));
        (retryable ? summary.retried : summary.failed).push(
          { id: candidate.id, platform: candidate.platform, error: patch.last_error });
      }
    }
    return summary;
  }

  return {
    enqueue,
    tick,
    list: (options) => withStore((s) => s.list(options)),
    cancel: (id) => withStore((s) => s.update(id, { status: 'cancelled' })),
    health: () => ({
      enabled: Boolean(config.adminSecret),
      queue: activeStore.backend,
      ...(fallbackReason ? { warning: fallbackReason } : {}),
      channels: Object.fromEntries(Object.entries(config.channels)
        .map(([name, channel]) => [name, { configured: channel.configured, missing: channel.missing }])),
    }),
  };
}

/** Estado OAuth firmado (HMAC con el secreto admin, caduca en 15 min). */
export function signOAuthState(secret, now = Date.now()) {
  const payload = Buffer.from(String(now)).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifyOAuthState(secret, state, now = Date.now()) {
  const [payload, signature] = String(state || '').split('.');
  if (!payload || !signature) return false;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  if (!secretsEqual(signature, expected)) return false;
  const issuedAt = Number(Buffer.from(payload, 'base64url').toString());
  return Number.isFinite(issuedAt) && now - issuedAt < 15 * 60_000 && issuedAt <= now + 60_000;
}

const PANEL_HTML = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>BufferMuse KELO</title>
<style>body{font-family:system-ui;margin:16px;background:#f8f7f4;color:#174c39}table{width:100%;border-collapse:collapse;background:#fff}td,th{padding:8px;border-bottom:1px solid #e5e0d8;font-size:14px;text-align:left}button{background:#174c39;color:#fff;border:0;border-radius:10px;padding:10px 14px}input,textarea{width:100%;padding:10px;margin:4px 0 10px;border:1px solid #ccc;border-radius:10px;box-sizing:border-box}label{font-size:13px;font-weight:600}</style></head>
<body><h1>BufferMuse</h1><p>Cola propia de KELO. El secreto admin se guarda solo en esta pestaña.</p>
<form id="f"><label>URL pública del video</label><input name="videoUrl" required placeholder="https://.../video.mp4">
<label>Caption (IG/Threads/FB)</label><textarea name="caption" rows="3"></textarea>
<label>Título YouTube</label><input name="title">
<label>Fecha y hora</label><input name="when" type="datetime-local">
<label><input type="checkbox" name="ch" value="instagram" checked style="width:auto"> Instagram</label>
<label><input type="checkbox" name="ch" value="threads" checked style="width:auto"> Threads</label>
<label><input type="checkbox" name="ch" value="facebook" style="width:auto"> Facebook</label>
<label><input type="checkbox" name="ch" value="youtube" checked style="width:auto"> YouTube</label>
<p><button>Encolar en todos lados</button></p></form><pre id="msg"></pre>
<h2>Cola</h2><div id="queue">Cargando…</div>
<script>
let secret=sessionStorage.getItem('bm-secret')||prompt('Secreto admin de BufferMuse');sessionStorage.setItem('bm-secret',secret||'');
const headers={'Content-Type':'application/json','x-publish-secret':secret||''};
async function load(){const r=await fetch('/publish/queue',{headers});const rows=await r.json();
document.getElementById('queue').innerHTML=Array.isArray(rows)&&rows.length?'<table><tr><th>Canal</th><th>Estado</th><th>Hora</th><th>Enlace/error</th><th></th></tr>'+rows.map(x=>'<tr><td>'+x.platform+'</td><td>'+x.status+'</td><td>'+new Date(x.scheduled_at).toLocaleString()+'</td><td>'+(x.permalink?'<a href="'+x.permalink+'">ver</a>':(x.last_error||''))+'</td><td>'+(x.status==='queued'?'<button onclick="cancel(\\''+x.id+'\\')">Cancelar</button>':'')+'</td></tr>').join('')+'</table>':'Sin publicaciones en cola.'}
window.cancel=async id=>{await fetch('/publish/queue/'+id+'/cancel',{method:'POST',headers});load()};
document.getElementById('f').onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target);const channels={};
for(const ch of d.getAll('ch'))channels[ch]=ch==='youtube'?{title:d.get('title'),description:d.get('caption')}:{caption:d.get('caption')};
const body={videoUrl:d.get('videoUrl'),caption:d.get('caption'),scheduledAt:d.get('when')?new Date(d.get('when')).toISOString():undefined,channels};
const r=await fetch('/publish/queue',{method:'POST',headers,body:JSON.stringify(body)});
document.getElementById('msg').textContent=JSON.stringify(await r.json(),null,2);load()};
load();
</script></body></html>`;

/**
 * Monta las rutas /publish/* en la app Express del backend.
 * tokenStore: { load(id)->{token,userId,savedAt}|null, save(id,{token,userId}) }
 * con sellado AES-256-GCM en server.mjs (patrón ManyMuse).
 */
export function mountBufferMuse(app, {
  env = process.env, fetchImpl = fetch, tokenStore, store, log = console,
  sleep = sleepDefault, pollMs = 5000,
} = {}) {
  const config = configFromEnv(env);
  const queueStore = store || (config.supabaseUrl && config.supabaseKey
    ? createSupabaseQueueStore({ url: config.supabaseUrl, key: config.supabaseKey, fetchImpl })
    : createMemoryQueueStore());
  const adapters = createAdapters({ config, fetchImpl, tokenStore, sleep, pollMs, log });
  const engine = createPublishEngine({ config, store: queueStore, adapters, log });

  function authorized(req, { tick = false } = {}) {
    const presented = req.get('x-publish-secret') ||
      String(req.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (tick && config.tickSecret) return secretsEqual(presented, config.tickSecret);
    return Boolean(config.adminSecret) && secretsEqual(presented, config.adminSecret);
  }
  const guard = (options) => (req, res, next) => {
    if (!config.adminSecret) return res.status(503).json({ error: 'BufferMuse inerte: falta PUBLISH_ADMIN_SECRET o ADMIN_KEY' });
    if (!authorized(req, options)) return res.status(401).json({ error: 'no autorizado' });
    return next();
  };
  const wrap = (handler) => (req, res) => Promise.resolve()
    .then(() => handler(req, res))
    .catch((error) => res.status(error.retryable === false ? 400 : 502).json({ error: error.message }));

  app.get('/publish/health', (_req, res) => res.json(engine.health()));
  app.get('/publish/panel', (_req, res) => res.type('html').send(PANEL_HTML));
  app.post('/publish/queue', guard(), express.json({ limit: '64kb' }), wrap(async (req, res) => {
    res.status(201).json({ queued: await engine.enqueue(req.body) });
  }));
  app.get('/publish/queue', guard(), wrap(async (req, res) => {
    res.json(await engine.list({ status: req.query.status || undefined, limit: Number(req.query.limit) || 100 }));
  }));
  app.post('/publish/queue/:id/cancel', guard(), wrap(async (req, res) => {
    const row = await engine.cancel(req.params.id);
    if (!row) return res.status(404).json({ error: 'no existe' });
    return res.json({ cancelled: row.id, status: row.status });
  }));
  // Scheduler: lo despierta un cron externo gratis (Render free duerme).
  app.post('/publish/tick', guard({ tick: true }), wrap(async (_req, res) => {
    res.json(await engine.tick());
  }));

  // OAuth YouTube: auth-url (admin) → consentimiento Google → callback que
  // sella el refresh token. Nunca pasa por chat ni se muestra.
  app.post('/publish/youtube/auth-url', guard(), (req, res) => {
    if (!config.youtube.clientId) return res.status(503).json({ error: 'falta YOUTUBE_CLIENT_ID' });
    const params = new URLSearchParams({
      client_id: config.youtube.clientId,
      redirect_uri: config.youtube.redirectUri,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/youtube.upload',
      access_type: 'offline',
      prompt: 'consent',
      state: signOAuthState(config.adminSecret),
    });
    res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params}` });
  });
  app.get('/publish/youtube/callback', wrap(async (req, res) => {
    if (!verifyOAuthState(config.adminSecret, req.query.state)) return res.status(403).send('Estado OAuth inválido o vencido.');
    const json = await apiJson(fetchImpl, 'youtube', 'https://oauth2.googleapis.com/token', {
      method: 'POST',
      form: {
        code: String(req.query.code || ''),
        client_id: config.youtube.clientId,
        client_secret: config.youtube.clientSecret,
        redirect_uri: config.youtube.redirectUri,
        grant_type: 'authorization_code',
      },
    });
    if (!json.refresh_token) return res.status(400).send('Google no devolvió refresh token; revoca el acceso y reintenta con prompt=consent.');
    if (!tokenStore) return res.status(503).send('Sin tokenStore: pega el refresh token en Render como YOUTUBE_REFRESH_TOKEN.');
    await tokenStore.save('publish:youtube', { token: json.refresh_token });
    return res.type('html').send('<h1>✅ YouTube conectado a BufferMuse</h1><p>El token quedó sellado en el servidor. Ya puedes cerrar esta pestaña.</p>');
  }));

  // OAuth Threads: código → token corto → token largo (60 días, refrescable).
  app.post('/publish/threads/auth-url', guard(), (req, res) => {
    if (!config.threads.appId) return res.status(503).json({ error: 'falta THREADS_APP_ID' });
    const params = new URLSearchParams({
      client_id: config.threads.appId,
      redirect_uri: config.threads.redirectUri,
      scope: 'threads_basic,threads_content_publish',
      response_type: 'code',
      state: signOAuthState(config.adminSecret),
    });
    res.json({ url: `https://threads.net/oauth/authorize?${params}` });
  });
  app.get('/publish/threads/callback', wrap(async (req, res) => {
    if (!verifyOAuthState(config.adminSecret, req.query.state)) return res.status(403).send('Estado OAuth inválido o vencido.');
    const short = await apiJson(fetchImpl, 'threads', 'https://graph.threads.net/oauth/access_token', {
      method: 'POST',
      form: {
        client_id: config.threads.appId,
        client_secret: config.threads.appSecret,
        grant_type: 'authorization_code',
        redirect_uri: config.threads.redirectUri,
        code: String(req.query.code || ''),
      },
    });
    const long = await apiJson(fetchImpl, 'threads',
      `https://graph.threads.net/access_token?grant_type=th_exchange_token&client_secret=${encodeURIComponent(config.threads.appSecret)}&access_token=${encodeURIComponent(short.access_token)}`);
    if (!long.access_token) return res.status(400).send('Meta no devolvió token largo de Threads.');
    if (!tokenStore) return res.status(503).send('Sin tokenStore: pega el token en Render como THREADS_ACCESS_TOKEN.');
    await tokenStore.save('publish:threads', { token: long.access_token, userId: String(short.user_id || config.threads.userId || '') });
    return res.type('html').send('<h1>✅ Threads conectado a BufferMuse</h1><p>Token largo sellado en el servidor (se refresca solo). Ya puedes cerrar esta pestaña.</p>');
  }));

  return { config, engine, adapters };
}
