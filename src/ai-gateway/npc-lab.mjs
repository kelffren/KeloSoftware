/**
 * Puente del laboratorio AI NPC World hacia el AI Gateway de KELO.
 *
 * Qué hace: acepta el contrato POST de @ugonfor/ai-npc-world (`/api/npc-chat`)
 * y pide una respuesta real al primer proveedor ya configurado en el servidor
 * (Groq, Gemini, SambaNova o NVIDIA). La llave no sale del proceso.
 * Entrada: JSON del juego (npcName, userMessage, persona, memory, worldContext).
 * Salida: `{reply, model, suggestions, emotion, farewell, action, mention}`.
 * Efectos: consume la cuota ya existente del proveedor; no crea servicios ni
 * guarda conversaciones. Si no hay proveedor, responde 503 y el juego usa sus
 * frases locales originales. No modifica el código upstream.
 */
import {providerConfig} from './sales-coach.mjs';

const ORIGIN = 'https://kelffren.github.io';
const URLS = {
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
  sambanova: 'https://api.sambanova.ai/v1/chat/completions',
  nvidia: 'https://integrate.api.nvidia.com/v1/chat/completions',
};
const ORDER = ['groq', 'gemini', 'sambanova', 'nvidia'];
const EMOTIONS = new Set(['happy', 'sad', 'angry', 'neutral']);
const ACTIONS = new Set(['none', 'follow', 'unfollow', 'guide_place', 'guide_npc', 'go_place', 'request_item', 'request_deliver']);

export function clean(value, max) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Recorta el payload del juego. Rechaza mensajes vacíos. No reenvía campos libres extra. */
export function sanitizeNpcChat(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Object.assign(Error('invalid payload'), {status: 400});
  const userMessage = clean(raw.userMessage, 400);
  if (!userMessage) throw Object.assign(Error('empty message'), {status: 400});
  const persona = raw.persona && typeof raw.persona === 'object' ? raw.persona : {};
  const world = raw.worldContext && typeof raw.worldContext === 'object' ? raw.worldContext : {};
  return {
    npcName: clean(raw.npcName, 32) || 'NPC',
    playerName: clean(raw.playerName, 32) || 'Visitor',
    userMessage,
    persona: {
      personality: clean(persona.personality, 160),
      quirk: clean(persona.quirk, 160),
      backstory: clean(persona.backstory, 240),
    },
    memory: clean(raw.memory, 500),
    tone: clean(raw.tone, 40),
    world: {time: clean(world.time, 40), weather: clean(world.weather, 24)},
  };
}

export function buildNpcMessages(chat) {
  const system = [
    'You are one villager inside a small 3D game. Stay in character. Answer in the same language as the visitor.',
    'Return ONLY one JSON object and no markdown: {"reply":"one or two short sentences","suggestions":["a","b","c"],"emotion":"happy|sad|angry|neutral","farewell":false,"action":{"type":"none","target":""},"mention":{"npc":null,"place":null}}',
    `Name: ${chat.npcName}. Personality: ${chat.persona.personality || 'friendly villager'}. Quirk: ${chat.persona.quirk || 'none'}. Backstory: ${chat.persona.backstory || 'lives in the village'}.`,
    chat.memory ? `Memory of this visitor: ${chat.memory}` : '',
    `Time: ${chat.world.time || 'day'}. Tone: ${chat.tone || 'warm'}.`,
  ].filter(Boolean).join('\n');
  return [
    {role: 'system', content: system},
    {role: 'user', content: `${chat.playerName} says: ${chat.userMessage}`},
  ];
}

/** Acepta JSON puro, bloque ```json o el primer objeto. Si el modelo no obedece, usa el texto como diálogo. */
export function parseNpcReply(text, model) {
  const raw = String(text || '').trim();
  let parsed = null;
  try { parsed = JSON.parse(raw); } catch { /* texto libre */ }
  if (!parsed) {
    const block = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (block) try { parsed = JSON.parse(block[1]); } catch { /* sigue */ }
  }
  if (!parsed) {
    const brace = raw.match(/\{[\s\S]*\}/);
    if (brace) try { parsed = JSON.parse(brace[0]); } catch { /* sigue */ }
  }
  const reply = clean(parsed?.reply || (!parsed ? raw : ''), 500);
  if (!reply) throw Object.assign(Error('empty reply'), {status: 502});
  const suggestions = Array.isArray(parsed?.suggestions) ? parsed.suggestions.map(item => clean(item, 80)).filter(Boolean).slice(0, 3) : [];
  const type = ACTIONS.has(parsed?.action?.type) ? parsed.action.type : 'none';
  return {
    reply,
    model: String(model || 'gateway').slice(0, 80),
    suggestions,
    emotion: EMOTIONS.has(parsed?.emotion) ? parsed.emotion : 'neutral',
    farewell: parsed?.farewell === true,
    action: {type, target: clean(parsed?.action?.target, 40)},
    mention: {
      npc: clean(parsed?.mention?.npc, 32) || null,
      place: clean(parsed?.mention?.place, 32) || null,
    },
  };
}

async function configuredProviders(env, loadVaultConfig) {
  const extra = loadVaultConfig ? await loadVaultConfig() : {};
  return providerConfig({...env, ...extra})
    .filter(provider => provider.ready && URLS[provider.id])
    .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
}

export async function completeNpc({provider, messages, fetcher}) {
  const response = await fetcher(URLS[provider.id], {
    method: 'POST',
    headers: {Authorization: 'Bearer ' + provider.key, 'Content-Type': 'application/json'},
    body: JSON.stringify({model: provider.model, messages, temperature: 0.7, max_tokens: 180}),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Object.assign(Error('provider http ' + response.status), {status: response.status === 429 ? 429 : 502});
  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw Object.assign(Error('empty provider'), {status: 502});
  return parseNpcReply(text, provider.id + '/' + provider.model);
}

/**
 * Monta GET (disponibilidad, sin llaves) y POST (diálogo) en `/lab-api/npc-chat`.
 * El navegador solo entra desde https://kelffren.github.io. Tope: 8 peticiones
 * por IP cada 10 minutos y 80 al día en este proceso. Reiniciar el servidor
 * reinicia el contador; no es una cuota de facturación.
 */
export function mountNpcLab(app, {env = process.env, loadVaultConfig = null, fetcher = fetch, now = Date.now} = {}) {
  const hits = new Map();
  let day = '';
  let used = 0;
  async function providers() {
    return configuredProviders(env, loadVaultConfig);
  }
  app.get('/lab-api/npc-chat', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('origin') || '';
    if (origin && origin !== ORIGIN) return res.status(403).json({error: 'origin'});
    try {
      const list = await providers();
      res.json({ready: list.length > 0});
    } catch {
      res.status(503).json({ready: false, error: 'gateway unavailable'});
    }
  });
  app.post('/lab-api/npc-chat', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('origin') || '';
    if (origin && origin !== ORIGIN) return res.status(403).json({error: 'origin'});
    const stamp = now();
    const today = new Date(stamp).toISOString().slice(0, 10);
    if (today !== day) { day = today; used = 0; }
    if (used >= 80) return res.status(429).json({error: 'daily cap'});
    const ip = String(req.ip || req.socket?.remoteAddress || 'unknown');
    const recent = (hits.get(ip) || []).filter(item => item > stamp - 600000);
    if (recent.length >= 8) { hits.set(ip, recent); return res.status(429).json({error: 'rate'}); }
    let chat;
    try { chat = sanitizeNpcChat(req.body); }
    catch (error) { return res.status(error.status || 400).json({error: error.message}); }
    let list;
    try { list = await providers(); }
    catch { return res.status(503).json({error: 'gateway unavailable'}); }
    if (!list.length) return res.status(503).json({error: 'no configured provider'});
    recent.push(stamp);
    hits.set(ip, recent);
    used += 1;
    let last = 'unavailable';
    for (const provider of list.slice(0, 2)) {
      try {
        return res.json(await completeNpc({provider, messages: buildNpcMessages(chat), fetcher}));
      } catch (error) {
        last = error.message;
      }
    }
    return res.status(502).json({error: last});
  });
}
