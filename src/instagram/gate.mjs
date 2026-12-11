/**
 * KELO Instagram «Comenta 100» — motor propio con follow gate (API oficial de Meta).
 *
 * Guía rápida (60 segundos):
 * - Qué hace: alguien comenta «100»/«cien» en un reel de @keloacademy →
 *   respuesta pública breve → DM privado (private reply) con botones
 *   «Ver perfil» y «Ya te sigo 👍» → al tocar «Ya te sigo» se consulta
 *   `is_user_follow_business` → si sigue, se manda el link del libro;
 *   si no sigue, se repite el gate SIN link.
 * - Dónde vive: se monta en server.mjs con mountInstagramGate(app, ...).
 *   Rutas: GET /instagram/callback (OAuth Unified Login), GET/POST
 *   /instagram/webhook y GET /instagram/health.
 * - Inerte sin credenciales: si faltan env vars, las rutas responden 503
 *   y no se toca PvP/Meet/Library/WhatsApp. Ver docs/INSTAGRAM-100-GATE.md.
 * - Reglas Meta que respeta: un solo private reply por comentario (≤7 días),
 *   follow-ups solo tras respuesta/tap de la persona (ventana 24 h),
 *   firma X-Hub-Signature-256 validada con el app secret, sin bots
 *   no oficiales ni scraping.
 * - Deduplicación: Meta reintenta webhooks; cada comentario/mensaje se
 *   reclama una sola vez (claim atómico) antes de enviar, para no mandar
 *   dos DM. Persistencia best-effort en Supabase (tabla
 *   kelo_instagram_gate_events, ver docs/sql/kelo_instagram_gate.sql);
 *   si la tabla no existe, cae a memoria del proceso (límite honesto:
 *   un reinicio de Render olvida los claims en memoria).
 * - Fail-closed deliberado: si Meta no devuelve is_user_follow_business
 *   (error o campo ausente) NO se manda el link; se reintenta el chequeo
 *   una vez y, si sigue sin dato, se responde «no pude verificar, toca
 *   de nuevo» con los botones. Justificación: la orden del fundador es
 *   que solo seguidores vean el link; el reintento evita atrapar a un
 *   seguidor real por un fallo transitorio de la API.
 * - Pruebas: node --test tests/instagram-100-gate.test.mjs
 */
import express from 'express';
import { timingSafeEqual } from 'node:crypto';
import { verifyMetaSignature } from '../whatsapp/signature.mjs';

/** Payload del botón/postback «Ya te sigo» (contrato propio, versionado). */
export const FOLLOW_CHECK_PAYLOAD = 'KELO_IG100_FOLLOW_CHECK_V1';

/** Link por defecto de El código del inglés (landing pública KELO Library). */
export const DEFAULT_BOOK_LINK =
  'https://kelffren.github.io/KeloSoftware/kelobiblioteca/?libro=el-codigo-del-ingles';

/** Perfil público por defecto para el botón «Ver perfil». */
export const DEFAULT_PROFILE_URL = 'https://www.instagram.com/keloacademy/';

/** URL de redirección OAuth registrada en Meta (debe coincidir al carácter). */
export const DEFAULT_REDIRECT_URI =
  'https://kelo-software-inbox.onrender.com/instagram/callback';

/** Texto público que se responde bajo el comentario «100». */
export const PUBLIC_REPLY_TEXT = '¡Listo! Te lo mandé por DM 📩 Revisa tus mensajes.';

/**
 * Texto del DM con el gate. Neutro a propósito: sirve igual si la persona
 * ya sigue (toca y desbloquea) o si aún no (sigue primero). Nunca lleva link.
 */
export const GATE_TEXT =
  '🔐 Sígueme y te paso el enlace a «El código del inglés» gratis 📘\n' +
  '👋 Si ya me sigues, pulsa «Ya te sigo» y te lo mando. ' +
  'Si aún no, sígueme primero y luego pulsa el botón 🙌';

/** Texto cuando Meta no pudo confirmar el follow (fail-closed con reintento). */
export const VERIFY_RETRY_TEXT =
  '⏳ No pude verificar si me sigues en este momento. ' +
  'Confirma que me sigues y escríbeme «Ya te sigo» por aquí para desbloquear tu libro 🙌';

/**
 * Lee la configuración desde env vars (sin valores en código ni en repo).
 * @param {object} env - process.env o equivalente.
 * @returns {object} config con `enabled` y `missing` (nombres de env vars).
 */
export function configFromEnv(env = {}) {
  const pick = (name) => (typeof env[name] === 'string' ? env[name].trim() : '');
  const config = {
    appId: pick('INSTAGRAM_APP_ID'),
    appSecret: pick('INSTAGRAM_APP_SECRET'),
    verifyToken: pick('INSTAGRAM_VERIFY_TOKEN'),
    accessToken: pick('INSTAGRAM_ACCESS_TOKEN'),
    igUserId: pick('INSTAGRAM_USER_ID'),
    // Host según setup: Unified Login (recomendado por Meta para apps
    // nuevas, sin página de Facebook) = graph.facebook.com; Instagram
    // Login = graph.instagram.com. El motor es agnóstico al host.
    apiHost: pick('INSTAGRAM_API_HOST') || 'graph.facebook.com',
    apiVersion: pick('INSTAGRAM_API_VERSION') || 'v27.0',
    keywords: (pick('INSTAGRAM_GATE_KEYWORDS') || '100,cien')
      .split(',').map((k) => normalizeText(k)).filter(Boolean),
    bookLink: pick('INSTAGRAM_GATE_LINK') || DEFAULT_BOOK_LINK,
    profileUrl: pick('INSTAGRAM_PROFILE_URL') || DEFAULT_PROFILE_URL,
    redirectUri: pick('INSTAGRAM_REDIRECT_URI') || DEFAULT_REDIRECT_URI,
    // El callback es público: solo se acepta la cuenta esperada, para que
    // nadie pueda conectar otra cuenta y pisar el token del motor.
    expectedUsername: (pick('INSTAGRAM_EXPECTED_USERNAME') || 'keloacademy')
      .replace(/^@/, '').toLowerCase(),
  };
  if (!config.bookLink.startsWith('https://')) config.bookLink = DEFAULT_BOOK_LINK;
  if (!config.profileUrl.startsWith('https://')) config.profileUrl = DEFAULT_PROFILE_URL;
  if (!config.redirectUri.startsWith('https://')) config.redirectUri = DEFAULT_REDIRECT_URI;
  return refreshConfig(config);
}

/**
 * Recalcula `missing`/`enabled` tras conectar la cuenta por OAuth: el
 * callback puede completar accessToken/igUserId en caliente (y al arrancar
 * se cargan sellados desde Supabase), sin reiniciar ni pegar el token.
 */
export function refreshConfig(config) {
  const required = [
    ['INSTAGRAM_APP_SECRET', config.appSecret],
    ['INSTAGRAM_VERIFY_TOKEN', config.verifyToken],
    ['INSTAGRAM_ACCESS_TOKEN', config.accessToken],
    ['INSTAGRAM_USER_ID', config.igUserId],
  ];
  config.missing = required.filter(([, v]) => !v).map(([name]) => name);
  // Allowlist de host: el Bearer token solo viaja a dominios oficiales de Meta.
  if (!['graph.facebook.com', 'graph.instagram.com'].includes(config.apiHost)) {
    config.missing.push('INSTAGRAM_API_HOST (graph.facebook.com|graph.instagram.com)');
  }
  config.enabled = config.missing.length === 0;
  // El callback solo necesita app id/secret: es quien consigue el token.
  config.callbackReady = Boolean(config.appId && config.appSecret);
  return config;
}

/**
 * Normaliza texto para comparar keywords: minúsculas y sin acentos.
 * @param {string} text
 * @returns {string}
 */
export function normalizeText(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * ¿El comentario contiene la keyword como token completo?
 * «100», «¡100!», «#100» y «Cien» sí; «1000», «2100», «ciencias» y
 * «quiero100» no (evita falsos positivos razonables).
 * @param {string} text - texto del comentario o DM.
 * @param {string[]} keywords - ya normalizadas.
 * @returns {boolean}
 */
export function matchesKeyword(text, keywords) {
  const tokens = normalizeText(text).split(/[^a-z0-9]+/).filter(Boolean);
  return tokens.some((token) => keywords.includes(token));
}

/**
 * Store de claims en memoria: claim() es atómico dentro del proceso
 * (Set síncrono), suficiente contra reintentos concurrentes de Meta.
 * Límite: se olvida al reiniciar el proceso.
 */
export function createMemoryGateStore({ ttlMs = 7 * 24 * 3600 * 1000, now = Date.now } = {}) {
  const claimed = new Map(); // key -> timestamp; poda >7 días (Meta reintenta ≤36 h)
  return {
    async claim(key) {
      const at = now();
      for (const [k, ts] of claimed) if (at - ts > ttlMs) claimed.delete(k);
      if (claimed.has(key)) return false;
      claimed.set(key, at);
      return true;
    },
    async release(key) { claimed.delete(key); },
  };
}

/**
 * Store de claims persistente en Supabase (best-effort).
 * La PK de event_key hace el claim atómico entre procesos/reinicios:
 * insert con ignore-duplicates devuelve fila solo si insertó de verdad.
 * Si la tabla no existe o Supabase falla, cae a memoria y avisa una vez;
 * nunca rompe el webhook.
 * @param {{url:string,key:string,fetchImpl?:Function,log?:Function}} deps
 */
export function createSupabaseGateStore({ url, key, fetchImpl = fetch, log = console }) {
  const memory = createMemoryGateStore();
  let warned = false;
  const headers = {
    apikey: key,
    ...(key.startsWith('sb_secret_') ? {} : { Authorization: 'Bearer ' + key }),
    'Content-Type': 'application/json',
  };
  function fallback(reason) {
    if (!warned) {
      warned = true;
      log.warn?.('[instagram-gate] dedupe en memoria (Supabase no disponible):', reason);
    }
  }
  return {
    async claim(eventKey) {
      // Memoria primero y siempre: si Supabase parpadea entre reintentos,
      // el claim en memoria sigue bloqueando el duplicado en este proceso.
      if (!await memory.claim(eventKey)) return false;
      if (!url || !key) { fallback('sin SUPABASE_URL/SUPABASE_SERVICE_KEY'); return true; }
      try {
        const r = await fetchImpl(url + '/rest/v1/kelo_instagram_gate_events?on_conflict=event_key', {
          method: 'POST',
          headers: { ...headers, Prefer: 'resolution=ignore-duplicates,return=representation' },
          body: JSON.stringify({ event_key: eventKey }),
          signal: AbortSignal.timeout(8000),
        });
        if (!r.ok) { fallback('HTTP ' + r.status); return true; }
        const rows = await r.json().catch(() => []);
        // Sin fila insertada = otro proceso/reinicio ya lo reclamó.
        return Array.isArray(rows) && rows.length > 0;
      } catch (e) {
        fallback(e.message);
        return true;
      }
    },
    async release(eventKey) {
      await memory.release(eventKey);
      if (!url || !key) return;
      try {
        await fetchImpl(url + '/rest/v1/kelo_instagram_gate_events?event_key=eq.' + encodeURIComponent(eventKey), {
          method: 'DELETE', headers, signal: AbortSignal.timeout(8000),
        });
      } catch { /* best-effort: un claim huérfano solo bloquea ese evento */ }
    },
  };
}

/**
 * Construye el payload del DM con botones (button template de Instagram):
 * «Ver perfil» abre la URL del perfil; «Ya te sigo 👍» es postback con
 * nuestro payload, y ese tap abre la ventana de 24 h y da el consentimiento
 * para consultar is_user_follow_business.
 * @param {object} config
 * @param {string} [text] - texto principal (gate o reintento).
 * @returns {object} objeto `message` para la Send API.
 */
export function gateMessage(config, text = GATE_TEXT) {
  return {
    attachment: {
      type: 'template',
      payload: {
        template_type: 'button',
        text,
        buttons: [
          { type: 'web_url', url: config.profileUrl, title: 'Ver perfil' },
          { type: 'postback', title: 'Ya te sigo 👍', payload: FOLLOW_CHECK_PAYLOAD },
        ],
      },
    },
  };
}

/** Texto del DM que desbloquea el libro (solo tras follow confirmado). */
export function bookMessage(config) {
  return {
    text:
      '¡Aquí tienes tu libro! 📘 «El código del inglés» gratis:\n' +
      config.bookLink +
      '\nEntra, deja tu nombre y correo, y descárgalo desde el grupo de estudiantes. ¡A practicar! 🇺🇸',
  };
}

/**
 * Motor del gate: procesa payloads de webhook ya verificados por firma.
 * Todas las llamadas a Meta salen por fetchImpl (mockeable en tests).
 * @param {{config:object,fetchImpl?:Function,store?:object,log?:Function,retryDelayMs?:number}} deps
 */
export function createGateEngine({ config, fetchImpl = fetch, store, log = console, retryDelayMs = 1500, sendRetryDelaysMs = [2000, 10000, 30000] }) {
  const claims = store || createMemoryGateStore();
  const base = `https://${config.apiHost}/${config.apiVersion}`;

  /** Llamada a la Graph API con Bearer; lanza Error con status si Meta rechaza. */
  async function graph(path, { method = 'GET', body } = {}) {
    // Reintento propio ante 429/5xx definitivos de Meta: el webhook ya
    // respondió 200, así que Meta no reintentará por nosotros. Errores de
    // red ambiguos no se reintentan en envíos (podrían duplicar).
    for (let attempt = 0; ; attempt++) {
      const r = await fetchImpl(base + path, {
        method,
        headers: {
          Authorization: 'Bearer ' + config.accessToken,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(10000),
      });
      const json = await r.json().catch(() => ({}));
      if (r.ok) return json;
      const err = new Error(json?.error?.message || 'Meta HTTP ' + r.status);
      err.status = r.status;
      err.metaCode = json?.error?.code;
      const retryable = r.status === 429 || r.status >= 500;
      if (!retryable || attempt >= sendRetryDelaysMs.length) throw err;
      const delay = sendRetryDelaysMs[attempt];
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  /** Envía un DM (private reply si recipient es comment_id; normal si es id). */
  function sendDm(recipient, message) {
    return graph(`/${config.igUserId}/messages`, { method: 'POST', body: { recipient, message } });
  }

  /**
   * Consulta si la persona sigue la cuenta. Solo es válido tras su
   * mensaje/tap (consentimiento). Devuelve true/false, o null si Meta
   * no entrega el dato (el llamador decide fail-closed con reintento).
   */
  async function checkFollows(igsid) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const profile = await graph(
          `/${encodeURIComponent(igsid)}?fields=name,username,is_user_follow_business,is_business_follow_user`,
        );
        if (typeof profile?.is_user_follow_business === 'boolean') {
          return profile.is_user_follow_business;
        }
      } catch (e) {
        log.warn?.('[instagram-gate] chequeo follow falló:', e.message);
      }
      if (attempt === 0 && retryDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }
    }
    return null;
  }

  /**
   * Comentario nuevo: si trae keyword, respuesta pública + private reply
   * con el gate. Cada envío se reclama por separado: si uno falla, se
   * libera su claim para que un reintento de Meta pueda completarlo sin
   * duplicar el que ya salió.
   */
  async function handleComment(value, entryId) {
    const commentId = value?.id;
    const text = value?.text || '';
    const fromId = value?.from?.id;
    if (!commentId || !fromId) return { skipped: 'comment_incomplete' };
    if (String(fromId) === String(config.igUserId)) return { skipped: 'own_comment' };
    if (entryId && String(entryId) !== String(config.igUserId)) return { skipped: 'other_account' };
    if (!matchesKeyword(text, config.keywords)) return { skipped: 'no_keyword' };

    const result = { commentId, publicReply: 'skipped', privateReply: 'skipped' };
    // DM primero: la respuesta pública promete «te lo mandé por DM» y solo
    // debe salir si el DM salió (o ya había salido en un intento anterior).
    if (await claims.claim(`comment:${commentId}:dm`)) {
      try {
        // Private reply: recipient.comment_id, uno solo por comentario (≤7 días).
        await sendDm({ comment_id: commentId }, gateMessage(config));
        result.privateReply = 'sent';
      } catch (e) {
        await claims.release(`comment:${commentId}:dm`);
        result.privateReply = 'failed';
        log.warn?.('[instagram-gate] private reply falló:', e.message);
        return result;
      }
    } else result.privateReply = 'duplicate';

    if (await claims.claim(`comment:${commentId}:public`)) {
      try {
        await graph(`/${encodeURIComponent(commentId)}/replies`, {
          method: 'POST', body: { message: PUBLIC_REPLY_TEXT },
        });
        result.publicReply = 'sent';
      } catch (e) {
        await claims.release(`comment:${commentId}:public`);
        result.publicReply = 'failed';
        log.warn?.('[instagram-gate] respuesta pública falló:', e.message);
      }
    } else result.publicReply = 'duplicate';
    return result;
  }

  /**
   * Mensaje/postback entrante: tap «Ya te sigo» (postback o quick reply),
   * texto «ya te sigo», o keyword por DM como respaldo.
   * Con follow confirmado manda el link; sin follow repite el gate;
   * sin dato de Meta, fail-closed con mensaje de reintento (sin link).
   */
  async function handleMessaging(event, entryId) {
    const senderId = event?.sender?.id;
    if (!senderId || String(senderId) === String(config.igUserId)) return { skipped: 'own_or_missing_sender' };
    if (entryId && String(entryId) !== String(config.igUserId)) return { skipped: 'other_account' };
    if (event?.message?.is_echo) return { skipped: 'echo' };

    const payload = event?.postback?.payload || event?.message?.quick_reply?.payload || '';
    const text = event?.message?.text || '';
    const cleanText = normalizeText(text).replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const isFollowCheck = payload === FOLLOW_CHECK_PAYLOAD || cleanText === 'ya te sigo';
    const isKeywordDm = !isFollowCheck && matchesKeyword(text, config.keywords);
    if (!isFollowCheck && !isKeywordDm) return { skipped: 'unrelated_message' };

    // Dedupe por mid del mensaje; postbacks sin mid usan timestamp+sender.
    // Sin mid ni timestamp no hay clave segura: mejor procesar que
    // bloquear al usuario para siempre con una clave constante.
    const eventKey = event?.message?.mid
      ? `msg:${event.message.mid}`
      : (event?.timestamp ? `postback:${senderId}:${event.timestamp}` : null);
    if (eventKey && !await claims.claim(eventKey)) return { skipped: 'duplicate' };

    try {
      if (isKeywordDm) {
        await sendDm({ id: senderId }, gateMessage(config));
        return { action: 'gate_sent' };
      }
      const follows = await checkFollows(senderId);
      if (follows === true) {
        await sendDm({ id: senderId }, bookMessage(config));
        return { action: 'book_sent' };
      }
      if (follows === false) {
        await sendDm({ id: senderId }, gateMessage(config));
        return { action: 'gate_repeated' };
      }
      await sendDm({ id: senderId }, gateMessage(config, VERIFY_RETRY_TEXT));
      return { action: 'verify_retry' };
    } catch (e) {
      if (eventKey) await claims.release(eventKey);
      log.warn?.('[instagram-gate] envío DM falló:', e.message);
      return { action: 'failed', error: e.message };
    }
  }

  /**
   * Procesa un payload completo de webhook (object=instagram).
   * Nunca lanza: devuelve resumen por evento para logs/tests.
   */
  async function handlePayload(payload) {
    const results = [];
    for (const entry of payload?.entry || []) {
      for (const change of entry?.changes || []) {
        if (change?.field === 'comments') results.push(await handleComment(change.value, entry.id));
      }
      for (const event of entry?.messaging || []) {
        results.push(await handleMessaging(event, entry.id));
      }
    }
    return results;
  }

  return { handlePayload, handleComment, handleMessaging, checkFollows };
}


/**
 * Suscribe la cuenta a los campos de webhook del gate (segundo nivel de
 * suscripción que pide Meta, además del callback en el App Dashboard):
 * comments, messages y messaging_postbacks. Se corre una vez tras conectar
 * la cuenta; idempotente del lado de Meta.
 * @param {{config:object,fetchImpl?:Function}} deps
 */
export async function subscribeGateWebhooks({ config, fetchImpl = fetch }) {
  const fields = 'comments,messages,messaging_postbacks';
  const r = await fetchImpl(
    `https://${config.apiHost}/${config.apiVersion}/${config.igUserId}/subscribed_apps?subscribed_fields=${fields}`,
    {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + config.accessToken },
      signal: AbortSignal.timeout(10000),
    },
  );
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(json?.error?.message || 'subscribed_apps HTTP ' + r.status);
  return json;
}

/**
 * Refresca un token long-lived de Instagram Login (dura ~60 días; se puede
 * refrescar si tiene ≥24 h y no expiró). Devuelve el token nuevo para que
 * el fundador lo pegue en Render; NUNCA se registra el token en logs.
 * Solo aplica al setup Instagram Login (graph.instagram.com).
 */
export async function refreshLongLivedToken({ accessToken, fetchImpl = fetch }) {
  const url = 'https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' +
    encodeURIComponent(accessToken);
  const r = await fetchImpl(url, { signal: AbortSignal.timeout(10000) });
  const json = await r.json().catch(() => ({}));
  if (!r.ok || !json.access_token) throw new Error(json?.error?.message || 'Refresh HTTP ' + r.status);
  return { accessToken: json.access_token, expiresInSeconds: json.expires_in || null };
}


/** Escapa texto para la página del callback (nunca se refleja input crudo). */
function escapeHtml(text) {
  return String(text || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/** Página mínima en español para el fundador tras el login de Meta. */
export function callbackPage(title, body) {
  return '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    `<title>${escapeHtml(title)}</title></head>` +
    '<body style="font-family:system-ui,sans-serif;max-width:34rem;margin:3rem auto;padding:0 1rem;line-height:1.5">' +
    `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(body)}</p></body></html>`;
}

/**
 * Intercambia el código OAuth de Unified Login por el token de usuario del
 * sistema (SUAT). Endpoint oficial de Facebook Login for Business:
 * GET graph.facebook.com/{version}/oauth/access_token con client_id,
 * client_secret, redirect_uri EXACTO y code. La URL lleva el secret: jamás
 * se registra en logs ni se devuelve al navegador.
 */
export async function exchangeOAuthCode({ config, code, fetchImpl = fetch }) {
  const url = new URL(`https://graph.facebook.com/${config.apiVersion}/oauth/access_token`);
  url.search = new URLSearchParams({
    client_id: config.appId,
    client_secret: config.appSecret,
    redirect_uri: config.redirectUri,
    code,
  }).toString();
  const r = await fetchImpl(url.toString(), { signal: AbortSignal.timeout(15000) });
  const json = await r.json().catch(() => ({}));
  if (!r.ok || typeof json.access_token !== 'string' || !json.access_token) {
    throw new Error('Intercambio OAuth rechazado por Meta (HTTP ' + r.status + ')');
  }
  return json.access_token;
}

/**
 * Descubre la cuenta de Instagram compartida con el token SUAT:
 * GET /me/assigned_instagram_accounts?fields=id,username (paginado).
 * Solo se acepta la cuenta esperada (o el IG user ID ya configurado);
 * cualquier otra se rechaza sin guardar nada.
 */
export async function discoverInstagramAccount({ config, token, fetchImpl = fetch }) {
  const accounts = new Map();
  let after;
  for (let page = 0; page < 20; page++) {
    const url = new URL(`https://graph.facebook.com/${config.apiVersion}/me/assigned_instagram_accounts`);
    url.searchParams.set('fields', 'id,username');
    if (after) url.searchParams.set('after', after);
    const r = await fetchImpl(url.toString(), {
      headers: { Authorization: 'Bearer ' + token },
      signal: AbortSignal.timeout(15000),
    });
    const json = await r.json().catch(() => ({}));
    if (!r.ok || !Array.isArray(json.data)) {
      throw new Error('No se pudo leer la cuenta de Instagram (HTTP ' + r.status + ')');
    }
    for (const a of json.data) {
      if (a?.id != null) accounts.set(String(a.id), { id: String(a.id), username: a.username || '' });
    }
    const next = json.paging?.cursors?.after;
    if (!json.data.length || !next || next === after) break;
    after = next;
  }
  const list = [...accounts.values()];
  const byId = config.igUserId && list.find((a) => a.id === String(config.igUserId));
  if (byId) return byId;
  const byName = list.find((a) => a.username.toLowerCase() === config.expectedUsername);
  if (byName) return byName;
  return null;
}

/**
 * Flujo completo del callback OAuth. Nunca expone el token: lo deja en
 * config (motor usable en caliente) y lo persiste sellado vía tokenStore
 * (patrón del repo: seal AES-256-GCM + tabla kelo_accounts en Supabase,
 * adaptado en server.mjs). Sin tokenStore queda solo en memoria y la
 * página avisa que la vía manual de Render sigue disponible.
 * @returns {{status:number,title:string,body:string,username?:string}}
 */
export async function handleOAuthCallback({ config, query = {}, fetchImpl = fetch, tokenStore, log = console }) {
  if (!config.callbackReady) {
    return {
      status: 503,
      title: 'Falta configuración en Render',
      body: 'El motor aún no tiene INSTAGRAM_APP_ID e INSTAGRAM_APP_SECRET en Render Environment. Pégalos ahí (nunca por chat), despliega y vuelve a abrir la URL de inicio de sesión de Meta.',
    };
  }
  if (query.error) {
    return {
      status: 400,
      title: 'Autorización cancelada',
      body: 'Meta no completó la autorización. Vuelve a la URL de inicio de sesión y acepta los permisos de @' + config.expectedUsername + '.',
    };
  }
  const code = typeof query.code === 'string' ? query.code.trim() : '';
  if (!code) {
    return {
      status: 400,
      title: 'Falta el código de Meta',
      body: 'Esta página solo funciona llegando desde el inicio de sesión de Meta. Abre la URL de inicio de sesión generada en el panel de la app.',
    };
  }
  let token;
  let account;
  try {
    token = await exchangeOAuthCode({ config, code, fetchImpl });
    account = await discoverInstagramAccount({ config, token, fetchImpl });
  } catch (e) {
    log.warn?.('[instagram-gate] callback OAuth falló:', e.message);
    return {
      status: 502,
      title: 'Meta rechazó la conexión',
      body: 'No se pudo completar el intercambio con Meta. Revisa que la URL de redirección registrada sea exactamente ' + config.redirectUri + ' y vuelve a intentarlo desde la URL de inicio de sesión.',
    };
  }
  if (!account) {
    return {
      status: 403,
      title: 'Cuenta no reconocida',
      body: 'La autorización no incluyó a @' + config.expectedUsername + ', así que no se guardó nada. Repite el inicio de sesión compartiendo esa cuenta profesional.',
    };
  }
  config.accessToken = token;
  config.igUserId = account.id;
  refreshConfig(config);
  let persisted = false;
  if (tokenStore?.save) {
    try {
      await tokenStore.save({ igUserId: account.id, username: account.username, token });
      persisted = true;
    } catch (e) {
      log.warn?.('[instagram-gate] no se pudo sellar el token:', e.message);
    }
  }
  let subscribed = false;
  try {
    await subscribeGateWebhooks({ config, fetchImpl });
    subscribed = true;
  } catch (e) {
    log.warn?.('[instagram-gate] subscribed_apps falló:', e.message);
  }
  return {
    status: 200,
    username: account.username,
    title: '✅ @' + account.username + ' conectado',
    body: 'Autorización completada. El token quedó ' +
      (persisted ? 'guardado sellado en el servidor (no necesitas pegarlo en ningún sitio). ' : 'activo en memoria; si el servidor reinicia, repite el inicio de sesión o usa la vía manual de Render. ') +
      (subscribed ? 'Webhooks de comentarios y mensajes suscritos. ' : 'Falta suscribir los webhooks en el panel de Meta. ') +
      (config.enabled
        ? 'El motor «Comenta 100» ya está activo: prueba comentando 100 en un reel.'
        : 'Falta en Render: ' + config.missing.join(', ') + '. Al pegarlas y desplegar, el motor queda activo.'),
  };
}

/**
 * Monta las rutas del gate en la app Express existente.
 * - GET /instagram/webhook: verificación hub.challenge de Meta.
 * - POST /instagram/webhook: valida firma, responde 200 rápido y procesa
 *   en segundo plano (Meta reintenta si tardamos; el dedupe protege).
 * - GET /instagram/callback: intercambio OAuth Unified Login, sin filtrar token.
 * - GET /instagram/health: {enabled, missing:[nombres]} sin secretos.
 * Sin env vars: todo responde 503 seguro y el resto del servidor vive.
 * @param {import('express').Express} app
 * @param {{env?:object,fetchImpl?:Function,store?:object,log?:Function}} deps
 */
export function mountInstagramGate(app, { env = process.env, fetchImpl = fetch, store, tokenStore, log = console } = {}) {
  const config = configFromEnv(env);
  const gateStore = store || createSupabaseGateStore({
    url: env.SUPABASE_URL || '', key: env.SUPABASE_SERVICE_KEY || '', fetchImpl, log,
  });
  const engine = createGateEngine({ config, fetchImpl, store: gateStore, log });

  // Token sellado de una autorización anterior: completa la config sin
  // que el fundador pegue el token en Render (env siempre manda si existe).
  if (tokenStore?.load && !config.accessToken) {
    Promise.resolve()
      .then(() => tokenStore.load())
      .then((saved) => {
        if (saved?.token && saved?.igUserId && !config.accessToken) {
          config.accessToken = saved.token;
          config.igUserId = String(saved.igUserId);
          refreshConfig(config);
          log.log?.('[instagram-gate] token sellado cargado, motor', config.enabled ? 'activo' : 'inerte');
        }
      })
      .catch((e) => log.warn?.('[instagram-gate] carga de token sellado falló:', e.message));
  }

  app.get('/instagram/health', (_q, s) => {
    s.json({
      enabled: config.enabled,
      missing: config.missing,
      callbackReady: config.callbackReady,
      redirectUri: config.redirectUri,
    });
  });

  app.get('/instagram/callback', async (q, s) => {
    const result = await handleOAuthCallback({ config, query: q.query, fetchImpl, tokenStore, log });
    s.status(result.status)
      .set('Cache-Control', 'no-store')
      .set('Referrer-Policy', 'no-referrer')
      .set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'")
      .type('html')
      .send(callbackPage(result.title, result.body));
  });

  app.get('/instagram/webhook', (q, s) => {
    if (!config.enabled) return s.sendStatus(503);
    const mode = q.query['hub.mode'];
    const token = q.query['hub.verify_token'];
    const challenge = q.query['hub.challenge'];
    const tokenOk = typeof token === 'string' && token.length === config.verifyToken.length &&
      timingSafeEqual(Buffer.from(token), Buffer.from(config.verifyToken));
    if (mode === 'subscribe' && tokenOk && challenge) {
      return s.status(200).type('text/plain').send(String(challenge));
    }
    return s.sendStatus(403);
  });

  app.post('/instagram/webhook', express.raw({ type: 'application/json', limit: '1mb' }), (q, s) => {
    if (!config.enabled) return s.sendStatus(503);
    if (!verifyMetaSignature(q.body, q.get('x-hub-signature-256'), config.appSecret)) {
      return s.sendStatus(403);
    }
    let payload;
    try { payload = JSON.parse(q.body.toString('utf8')); }
    catch { return s.sendStatus(400); }
    s.sendStatus(200);
    // Segundo plano: la respuesta a Meta no espera las llamadas a la Graph API.
    setImmediate(() => {
      engine.handlePayload(payload).catch((e) => log.warn?.('[instagram-gate] payload falló:', e.message));
    });
  });

  return { config, engine };
}
