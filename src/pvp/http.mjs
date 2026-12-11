// KELO Time Rush · PvP HTTP (adaptador Express del motor)
// ============================================================================
// GUÍA RÁPIDA
// ----------------------------------------------------------------------------
// Este archivo solo traduce HTTP ⇄ motor (engine.mjs). No contiene reglas del
// juego: si mañana cambiamos Express por otra cosa, el motor no se toca.
//
// Se monta igual que meet.mjs (patrón mountMeet) sobre el backend existente
// de Render. El CORS global de server.mjs ya permite https://kelffren.github.io,
// así que aquí no se toca CORS. Debe montarse DESPUÉS de express.json() y
// ANTES del guard de /api (admin), porque los invitados no tienen cuenta.
//
// Rutas (todas JSON, Cache-Control: no-store):
//   POST /pvp-api/rooms                  {name, clientKey?, mode?}
//        → {roomId, playerToken, inviteToken, expiresAt, role:'host', mode}
//        mode: 'battle' (default, 60 s) | 'race' (carrera, 45 s). Otro → 400.
//   POST /pvp-api/practice               {name, mode?, level?, cry?}
//        → {roomId, playerToken, role:'host', mode, practice:true, botLevel,
//           bot:{name, emoji, cry}}
//        Práctica contra la IA PROGRAMADA de KELO (bot.mjs): sin invitación,
//        el rival virtual ya está dentro y listo. level: 'tito' (🐢) |
//        'vecina' (😤, default) | 'leyenda' (👑). Nivel inválido → 400.
//        El token del bot NUNCA sale del servidor: lo usa el conductor.
//   GET  /pvp-api/invite/:token          → {hostName, hostAvatar, state, mode, expiresAt}
//   POST /pvp-api/invite/:token/join     {name, clientKey?}
//        → {roomId, playerToken, role:'guest', hostName}
//   GET  /pvp-api/rooms/:id/state        (Bearer playerToken) → estado completo
//   POST /pvp-api/rooms/:id/ready        (Bearer) → estado completo
//   POST /pvp-api/rooms/:id/answer       (Bearer) {qIndex, optionIndex}
//        → {ok, correctIndex, points, score, combo, nextQuestion, …}
//   POST /pvp-api/rooms/:id/power        (Bearer) {power}   → usar un poder
//   POST /pvp-api/rooms/:id/gamble       (Bearer) {qIndex}  → doble o nada
//   POST /pvp-api/rooms/:id/react        (Bearer) {emoji}   → reacción rápida
//   POST /pvp-api/rooms/:id/rematch      (Bearer) → estado completo
//   POST /pvp-api/rooms/:id/leave        (Bearer) → {ok, state}
// Crear/unirse aceptan además `cry`: el grito de guerra (opcional, ≤40).
//
// Seguridad:
//   · Tokens de 32 bytes aleatorios; el motor guarda solo su hash y compara
//     con timingSafeEqual. Sin registro, sin correo, sin contraseña.
//   · El invitado solo puede tocar SU sala: ningún permiso de KELO Business OS.
//   · Rate limit por IP al crear/unirse (10 cada 10 min) + tope de salas.
//   · La puntuación la calcula el motor; el cliente nunca envía puntos.
// ============================================================================

import { createPvpEngine, PvpError } from './engine.mjs';
import { readFileSync } from 'node:fs';
import { botProfile, attachBotDriver } from './bot.mjs';

const RATE_LIMIT = 10;              // creaciones + uniones por IP…
const RATE_WINDOW_MS = 10 * 60e3;   // …cada 10 minutos

/** IP real tras el proxy de Render (última de x-forwarded-for, como server.mjs). */
function clientIp(req) {
  return req.get?.('x-forwarded-for')?.split(',').at(-1)?.trim() || req.ip || 'desconocida';
}

/** Solo aceptamos claves de idempotencia con pinta de aleatorias. */
function cleanClientKey(raw) {
  return typeof raw === 'string' && /^[A-Za-z0-9_-]{16,80}$/.test(raw) ? raw : undefined;
}

/** Nombre libre pero acotado; el motor lo sanea de verdad. */
function cleanName(raw) {
  return typeof raw === 'string' ? raw.slice(0, 60) : '';
}

/** Grito de guerra libre pero acotado; el motor lo sanea de verdad. */
function cleanCry(raw) {
  return typeof raw === 'string' ? raw.slice(0, 60) : '';
}

/**
 * Monta las rutas PvP en la app Express existente.
 * @param {object} app      App de Express.
 * @param {object} opts
 * @param {Array}  opts.corpus  Ítems {id,en,es,kind} de corpus.json.
 * @param {Function} [opts.persist] async (fila) => void. Best-effort: guarda
 *        el resultado en Supabase si la tabla existe. Si falla, el juego sigue.
 * @param {Function} [opts.now] Reloj inyectable (tests).
 * @param {object} [opts.bot] Inyección del conductor del bot para tests:
 *        { schedule(fn,ms), rng(), now() }. En producción no se pasa nada:
 *        el bot piensa con setTimeout y Math.random de verdad.
 * @returns {{engine: object}} El motor, por si se quieren leer métricas.
 */
export function mountPvp(app, { corpus, persist, now, bot, rpgResolver, rpgRecord } = {}) {
  // Coliseo RPG: token RPG -> modificadores capados (src/rpg). Sin resolver
  // (tests/servidor viejo) el Coliseo se juega sin equipo, declarado.
  const rpgTokensByRoom = new Map(); // roomId -> {host, guest} tokens RPG
  const engine = createPvpEngine({ corpus, now });
  const hitsByIp = new Map(); // ip -> [timestamps]

  /** true si la IP puede seguir; registra el intento si puede. */
  function allow(ip) {
    const t = Date.now();
    const hits = (hitsByIp.get(ip) ?? []).filter((x) => t - x < RATE_WINDOW_MS);
    if (hits.length >= RATE_LIMIT) { hitsByIp.set(ip, hits); return false; }
    hits.push(t);
    hitsByIp.set(ip, hits);
    if (hitsByIp.size > 5000) hitsByIp.clear(); // memoria acotada ante abuso
    return true;
  }

  /**
   * Persiste resultados recién terminados sin bloquear nunca la respuesta.
   * La fila encaja con supabase/migrations/…_pvp_matches.sql (kelo_pvp_matches).
   */
  function flushResults() {
    for (const r of engine.drainResults()) {
      if (r.mode === 'coliseo' && rpgRecord) {
        const tokens = rpgTokensByRoom.get(r.roomId) ?? {};
        if (tokens.host) Promise.resolve(rpgRecord(tokens.host, { won: r.winner === 'host' })).catch(() => {});
        if (tokens.guest) Promise.resolve(rpgRecord(tokens.guest, { won: r.winner === 'guest' })).catch(() => {});
        rpgTokensByRoom.delete(r.roomId);
      }
      if (!persist) continue;
      const row = {
        mode: r.mode ?? 'battle', // 'battle' | 'race'
        host_name: r.host.name,
        guest_name: r.guest.name,
        host_score: r.host.score,
        guest_score: r.guest.score,
        host_accuracy: r.host.accuracy,
        guest_accuracy: r.guest.accuracy,
        winner: r.winner, // 'host' | 'guest' | 'draw' | null
        duration_s: Math.round(r.durationMs / 1000),
        rematch: r.rematchCount > 0,
        meta: {
          reason: r.reason,
          // Práctica contra IA: marcada para no mezclarla con duelos reales.
          practice: r.practice ?? false,
          botLevel: r.botLevel ?? null,
          rematchCount: r.rematchCount,
          hostHits: r.host.hits, guestHits: r.guest.hits,
          hostAnswered: r.host.answered, guestAnswered: r.guest.answered,
          hostAvgMs: r.host.avgResponseMs, guestAvgMs: r.guest.avgResponseMs,
          // Diversión: el JEFE FINAL compartido, si llegó a entrar.
          bossDefeated: r.boss?.defeated ?? null,
          bossDamageHost: r.boss?.damage.host ?? 0,
          bossDamageGuest: r.boss?.damage.guest ?? 0,
          bossBonusTo: r.boss?.bonusTo ?? null,
          // Combate: vida final y daño de cada luchador.
          combat: r.combat ? {
            hostHp: r.combat.host.hp, guestHp: r.combat.guest.hp,
            hostDamage: r.combat.host.damageDealt,
            guestDamage: r.combat.guest.damageDealt,
          } : null,
        },
      };
      // Best-effort de verdad: ni await ni error visible para el jugador.
      Promise.resolve().then(() => persist(row)).catch(() => {});
    }
  }

  /** Envuelve un handler: no-store siempre, errores JSON en español. */
  // Solo crear/unirse/practicar son async (resuelven mods del Coliseo); el
  // resto responde síncrono como siempre (los tests y el cliente lo asumen).
  const route = (fn) => (req, res) => {
    res.set('Cache-Control', 'no-store');
    const fail = (e) => {
      flushResults();
      if (e instanceof PvpError) {
        res.status(e.status).json({ error: e.message, code: e.code });
      } else {
        console.error('[pvp]', e);
        res.status(500).json({ error: 'Algo salió mal en el servidor. Inténtalo de nuevo.', code: 'error_interno' });
      }
    };
    try {
      const out = fn(req);
      if (out && typeof out.then === 'function') {
        out.then((value) => { flushResults(); res.json(value); }, fail);
      } else {
        flushResults();
        res.json(out);
      }
    } catch (e) {
      fail(e);
    }
  };

  const bearer = (req) => {
    const h = req.get?.('authorization') ?? '';
    return h.startsWith('Bearer ') ? h.slice(7) : '';
  };

  const rateLimited = (req) => {
    if (!allow(clientIp(req))) {
      throw new PvpError('demasiados_intentos', 429, 'Demasiados intentos seguidos. Espera unos minutos.');
    }
  };

  /** Mods del Coliseo para un token RPG (null = sin equipo / sin perfil). */
  async function coliseoModsFor(mode, rpgToken) {
    if (mode !== 'coliseo' || !rpgResolver || typeof rpgToken !== 'string') return null;
    try { return await rpgResolver(rpgToken.slice(0, 120)); } catch { return null; }
  }

  // Capacidades: el cliente pregunta antes de ofrecer el modo combate;
  // un servidor viejo responde 404 y el cliente cae al duelo clásico.
  app.get('/pvp-api/capabilities', route(() => engine.capabilities()));

  // Audio de combate con token OPACO: la vista pública jamás lleva la ruta
  // del mp3 (en/kill.mp3 filtraría la palabra a reconocer de oído). El
  // servidor resuelve token→archivo solo si el token nació en una sala viva.
  app.get('/pvp-api/combat-audio/:token', (req, res) => {
    const rel = engine.combatAudioPath(req.params.token);
    if (!rel || !/^(en|es)\/[a-z0-9-]+\.mp3$/.test(rel)) {
      return res.status(404).json({ error: 'Audio no encontrado.', code: 'audio_no_encontrado' });
    }
    try {
      const data = readFileSync(new URL(`../../site/kelo-audio/${rel}`, import.meta.url));
      res.set('Content-Type', 'audio/mpeg');
      res.set('Cache-Control', 'private, max-age=3600');
      return res.send(data);
    } catch {
      return res.status(404).json({ error: 'Audio no encontrado.', code: 'audio_no_encontrado' });
    }
  });

  // --- Invitaciones ---------------------------------------------------------
  app.post('/pvp-api/rooms', route((req) => {
    rateLimited(req);
    const mode = typeof req.body?.mode === 'string' ? req.body.mode : undefined;
    const create = (rpgMods) => {
      const created = engine.createRoom(cleanName(req.body?.name), {
        clientKey: cleanClientKey(req.body?.clientKey),
        mode,
        cry: cleanCry(req.body?.cry),
        rpgMods,
      });
      if (mode === 'coliseo' && typeof req.body?.rpgToken === 'string') {
        rpgTokensByRoom.set(created.roomId, { host: req.body.rpgToken.slice(0, 120) });
      }
      return created;
    };
    // Solo el Coliseo espera al resolver RPG; el resto es síncrono como siempre.
    return mode === 'coliseo'
      ? coliseoModsFor(mode, req.body?.rpgToken).then(create)
      : create(null);
  }));

  // --- Práctica contra la IA programada ------------------------------------
  // Sin invitación: la sala nace con el bot dentro y listo, y su conductor
  // empieza a jugar en cuanto el humano pulse «Listo». Mismo rate limit
  // que crear salas: practicar es gratis, pero no infinito por IP.
  app.post('/pvp-api/practice', route((req) => {
    rateLimited(req);
    const level = typeof req.body?.level === 'string' ? req.body.level : 'vecina';
    const profile = botProfile(level);
    if (!profile) {
      throw new PvpError('nivel_invalido', 400, 'Nivel de práctica no válido: elige Tito 🐢, la Vecina 😤 o KELO-BOT Leyenda 👑.');
    }
    const practiceMode = typeof req.body?.mode === 'string' ? req.body.mode : undefined;
    const createPractice = (rpgMods) => {
    const created = engine.createPracticeRoom(cleanName(req.body?.name), {
      mode: practiceMode,
      botLevel: profile.id,
      botName: profile.name,
      botCry: profile.cry,
      botAvatar: profile.emoji,
      cry: cleanCry(req.body?.cry),
      rpgMods,
    });
    if (practiceMode === 'coliseo' && typeof req.body?.rpgToken === 'string') {
      rpgTokensByRoom.set(created.roomId, { host: req.body.rpgToken.slice(0, 120) });
    }
    return created;
    };
    const created = practiceMode === 'coliseo' ? null : createPractice(null);
    if (!created) {
      return coliseoModsFor(practiceMode, req.body?.rpgToken).then((mods) => {
        const c = createPractice(mods);
        attachBotDriver(engine, c.roomId, c.botToken, {
          profile, corpus, rng: bot?.rng, schedule: bot?.schedule, now: bot?.now ?? now,
        });
        const { botToken: _s, ...pub } = c;
        return { ...pub, bot: { name: profile.name, emoji: profile.emoji, cry: profile.cry } };
      });
    }
    attachBotDriver(engine, created.roomId, created.botToken, {
      profile, corpus,
      rng: bot?.rng, schedule: bot?.schedule, now: bot?.now ?? now,
    });
    // El token del bot se queda en el servidor: la respuesta solo trae lo
    // del humano y la ficha pública del rival programado.
    const { botToken: _secreto, ...pub } = created;
    return { ...pub, bot: { name: profile.name, emoji: profile.emoji, cry: profile.cry } };
  }));

  app.get('/pvp-api/invite/:token', route((req) => engine.invitePreview(req.params.token)));

  app.post('/pvp-api/invite/:token/join', route((req) => {
    rateLimited(req);
    const preview = engine.invitePreview(req.params.token);
    const join = (rpgMods) => {
      const joined = engine.joinRoom(req.params.token, cleanName(req.body?.name), {
        clientKey: cleanClientKey(req.body?.clientKey),
        cry: cleanCry(req.body?.cry),
        rpgMods,
      });
      if (preview.mode === 'coliseo' && typeof req.body?.rpgToken === 'string') {
        const tokens = rpgTokensByRoom.get(joined.roomId) ?? {};
        tokens.guest = req.body.rpgToken.slice(0, 120);
        rpgTokensByRoom.set(joined.roomId, tokens);
      }
      return joined;
    };
    return preview.mode === 'coliseo'
      ? coliseoModsFor(preview.mode, req.body?.rpgToken).then(join)
      : join(null);
  }));

  // --- Sala (requiere el token temporal del jugador) ------------------------
  app.get('/pvp-api/rooms/:id/state', route((req) => engine.stateFor(req.params.id, bearer(req))));
  app.post('/pvp-api/rooms/:id/ready', route((req) => engine.setReady(req.params.id, bearer(req))));
  app.post('/pvp-api/rooms/:id/answer', route((req) =>
    engine.answer(req.params.id, bearer(req), req.body?.qIndex, req.body?.optionIndex)));
  // Diversión: poderes, doble o nada y reacciones (todo lo valida el motor).
  app.post('/pvp-api/rooms/:id/power', route((req) =>
    engine.usePower(req.params.id, bearer(req), req.body?.power)));
  app.post('/pvp-api/rooms/:id/gamble', route((req) =>
    engine.gamble(req.params.id, bearer(req), req.body?.qIndex)));
  app.post('/pvp-api/rooms/:id/react', route((req) =>
    engine.react(req.params.id, bearer(req), req.body?.emoji)));
  // Combate: solo viaja la acción (tarjetas/lado/decisión + actionId);
  // cualquier campo de daño/puntos que mande un cliente se descarta aquí.
  app.post('/pvp-api/rooms/:id/combat-action', route((req) => {
    const a = req.body ?? {};
    const action = { actionId: typeof a.actionId === 'string' ? a.actionId.slice(0, 80) : '' };
    if (Array.isArray(a.cards)) action.cards = a.cards.slice(0, 2).map((x) => String(x).slice(0, 40));
    if (typeof a.card === 'string') action.card = a.card.slice(0, 40);
    if (a.side === 'left' || a.side === 'right') action.side = a.side;
    if (typeof a.saysValid === 'boolean') action.saysValid = a.saysValid;
    return engine.combatAction(req.params.id, bearer(req), action);
  }));
  app.post('/pvp-api/rooms/:id/rematch', route((req) => engine.voteRematch(req.params.id, bearer(req))));
  app.post('/pvp-api/rooms/:id/leave', route((req) => engine.leave(req.params.id, bearer(req))));

  return { engine };
}
