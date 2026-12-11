// KELO RPG · HTTP (adaptador Express del motor RPG)
// ============================================================================
// GUÍA RÁPIDA
// ----------------------------------------------------------------------------
// Traduce HTTP ⇄ motor (engine.mjs). No contiene reglas del juego.
// Se monta en server.mjs tras express.json() y antes del guard /api admin,
// igual que PvP: el jugador no necesita cuenta KELO; su identidad RPG es un
// token propio (id.secreto) que el cliente guarda en localStorage. El
// servidor guarda solo el hash del secreto.
//
// PERSISTENCIA HONESTA: el perfil vive en memoria y se guarda best-effort
// en Supabase (tabla kelo_rpg_profiles, migración en supabase/migrations/).
// Si la tabla aún no está aplicada, la API lo declara con persistent:false
// en cada respuesta: el juego funciona, pero un reinicio del servidor
// borra perfiles. Nunca se finge persistencia que no existe.
//
// Rutas (JSON, Cache-Control: no-store; salvo crear, Bearer <id>.<secreto>):
//   POST /rpg-api/profile            {name} → {token, profile, persistent}
//   GET  /rpg-api/profile            → {profile, persistent}
//   GET  /rpg-api/config             → precios/probabilidades/rangos públicos
//   POST /rpg-api/equip              {itemId}
//   POST /rpg-api/forge              {itemId, stone:'poder:comun'}
//   POST /rpg-api/shop/buy           {stone}   (solo piedras, jamás equipo)
//   POST /rpg-api/crown/donate       {amount}  (base realeza, fase posterior)
//   POST /rpg-api/earn               {source, key} oro por estudiar (tope diario)
//   POST /rpg-api/chest/roll         → {appears, challenge?} (lo decide el servidor)
//   POST /rpg-api/chest/open         {challengeId, answer} → recompensa
//   GET  /rpg-api/words?q=texto      → buscar en las 721 (EN o ES) + progreso
//   GET  /rpg-api/mastery/:rank      → ficha de la palabra + progreso
//   POST /rpg-api/mastery/:rank/exercise → ejercicio adaptativo (sin respuesta)
//   POST /rpg-api/mastery/:rank/answer   {exerciseId, answer}
//   GET  /rpg-api/board                  → tablero de destino (zonas/bandas/atributos)
//   GET  /rpg-api/board/nodes?zone=|band= → nodos (721 palabras)
//   GET  /rpg-api/boss                   → catálogo de jefes + batalla en curso
//   POST /rpg-api/boss/start {unitId} · /boss/answer · /boss/telegraph[/answer]
//   POST /rpg-api/boss/qte/answer        → QTE cinematográfico en batalla de jefe
//   POST /rpg-api/qte · /qte/answer      → QTE suelto (Coliseo/práctica)
//   GET  /rpg-api/coop                   → catálogo equipo/mazmorras
//   POST /rpg-api/coop/create|join|bots|start|action|answer · GET /coop/state?code=
// ============================================================================

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { RPG_CONFIG as C } from './config.mjs';
import {
  RpgError, createProfile, profileView, equipItem, forgeItem, buyStone,
  donateCrown, earnGold, chestAppears, rollChestReward, coliseoMods,
  masteryExercise, recordMasteryAnswer, masteryProgress, boardView, boardNodes,
} from './engine.mjs';
import {
  bossCatalog, startBoss, bossPublic, bossNextExercise, answerBoss,
  bossTelegraph, answerTelegraph, answerQte, standaloneQte, resolveStandaloneQte,
} from './boss.mjs';
import {
  newRoomCode, createRoom, joinRoom, fillBots, startRoom, chooseAction,
  answerAction, roomPublic, coopCatalog,
} from './coop.mjs';
// Currículo real de KeloLingo: los jefes solo preguntan lo estudiado en su unidad.
import { CURRICULUM } from '../../site/lingo/content.mjs';
import WORDS from './words.json' with { type: 'json' };

const hash = (s) => createHash('sha256').update(s).digest('hex');
const norm = (s) => String(s || '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').trim();

/**
 * Monta las rutas RPG.
 * @param {object} app Express.
 * @param {object} opts
 * @param {Function} [opts.load] async (id) => {tokenHash, profile} | null (Supabase)
 * @param {Function} [opts.save] async (id, tokenHash, profile) => void (Supabase)
 * @param {Function} [opts.rng] RNG inyectable (tests).
 * @param {Function} [opts.now] Reloj inyectable (tests).
 * @returns {{resolveColiseoMods: Function, recordColiseo: Function}}
 *   resolveColiseoMods(token) → modificadores capados o null (para PvP).
 */
export function mountRpg(app, { load, save, rng = Math.random, now = () => Date.now() } = {}) {
  const records = new Map(); // id -> {tokenHash, profile}
  const pendingExercises = new Map(); // exerciseId -> {profileId, exercise, expiresAt}
  const pendingQtes = new Map(); // qteId -> {profileId, pending, expiresAt} (QTE Coliseo/práctica)
  const coopRooms = new Map(); // code -> sala equipo/mazmorra en memoria (Fase 3)
  let persistent = Boolean(load && save);
  const hitsByIp = new Map();

  function allowCreate(ip) {
    const t = now();
    const hits = (hitsByIp.get(ip) ?? []).filter((x) => t - x < 10 * 60e3);
    if (hits.length >= 10) return false;
    hits.push(t);
    hitsByIp.set(ip, hits);
    return true;
  }

  async function persist(rec) {
    if (!save) { persistent = false; return; }
    try {
      rec.profile.updatedAt = now();
      await save(rec.profile.id, rec.tokenHash, rec.profile);
      persistent = true;
    } catch {
      persistent = false; // tabla sin aplicar o Supabase caído: se declara
    }
  }

  async function recordFor(token) {
    const [id, secret] = String(token || '').split('.');
    if (!id || !secret) return null;
    let rec = records.get(id);
    if (!rec && load) {
      try {
        const row = await load(id);
        if (row?.profile) {
          rec = { tokenHash: row.tokenHash, profile: row.profile };
          records.set(id, rec);
        }
      } catch { persistent = false; }
    }
    if (!rec) return null;
    const a = Buffer.from(hash(secret));
    const b = Buffer.from(rec.tokenHash || '');
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return rec;
  }

  const bearer = (req) => {
    const h = req.get?.('authorization') ?? '';
    return h.startsWith('Bearer ') ? h.slice(7) : '';
  };

  const route = (fn) => async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      res.json(await fn(req));
    } catch (e) {
      if (e instanceof RpgError) res.status(e.status).json({ error: e.message, code: e.code });
      else {
        console.error('[rpg]', e);
        res.status(500).json({ error: 'Algo salió mal en el servidor. Inténtalo de nuevo.', code: 'error_interno' });
      }
    }
  };

  /** Envuelve una mutación autenticada: carga, ejecuta, guarda, responde vista. */
  const mutate = (fn) => route(async (req) => {
    const rec = await recordFor(bearer(req));
    if (!rec) throw new RpgError('sin_perfil', 401, 'Tu personaje no se encontró. Crea uno nuevo desde la pantalla RPG.');
    const out = fn(rec.profile, req);
    await persist(rec);
    return { ...out, profile: profileView(rec.profile), persistent };
  });

  app.get('/rpg-api/config', route(() => ({
    version: C.version,
    qualities: C.qualities, qualityNames: C.qualityNames, qualityColors: C.qualityColors,
    qualityOdds: C.qualityOdds, chest: { rewardOdds: C.chest.rewardOdds, maxPerDay: C.chest.maxPerDay },
    stones: {
      types: C.stones.types, typeNames: C.stones.typeNames, typeIcons: C.stones.typeIcons,
      qualities: C.stones.qualities, prices: C.stones.prices,
    },
    ranks: C.ranks, maxAdvantage: C.coliseo.maxAdvantage, persistent,
  })));

  app.post('/rpg-api/profile', route(async (req) => {
    const ip = req.get?.('x-forwarded-for')?.split(',').at(-1)?.trim() || req.ip || 'desconocida';
    if (!allowCreate(ip)) {
      throw new RpgError('demasiados_intentos', 429, 'Demasiados personajes seguidos. Espera unos minutos.');
    }
    const id = `rpg_${randomBytes(9).toString('hex')}`;
    const secret = randomBytes(24).toString('hex');
    const profile = createProfile({ id, name: req.body?.name, rng, now: now() });
    const rec = { tokenHash: hash(secret), profile };
    records.set(id, rec);
    await persist(rec);
    return { token: `${id}.${secret}`, profile: profileView(profile), persistent };
  }));

  app.get('/rpg-api/profile', mutate(() => ({})));
  app.post('/rpg-api/equip', mutate((p, req) => ({ equipped: equipItem(p, req.body?.itemId) })));
  app.post('/rpg-api/forge', mutate((p, req) => ({
    forge: forgeItem(p, req.body?.itemId, req.body?.stone, { rng }),
  })));
  app.post('/rpg-api/shop/buy', mutate((p, req) => ({ bought: buyStone(p, req.body?.stone) })));
  app.post('/rpg-api/crown/donate', mutate((p, req) => ({ crown: donateCrown(p, req.body?.amount) })));
  app.post('/rpg-api/earn', mutate((p, req) => ({
    earn: earnGold(p, req.body?.source, { key: String(req.body?.key || '').slice(0, 80) || undefined, now: now() }),
  })));

  // --- Cofres: el servidor decide aparición, ejercicio y recompensa --------
  app.post('/rpg-api/chest/roll', mutate((p) => {
    if (!chestAppears(p, { rng, now: now() })) return { appears: false };
    // Ejercicio acorde al nivel: banda de frecuencia según palabras empezadas.
    const started = Object.keys(p.mastery).length;
    const band = Math.min(WORDS.length, 120 + started * 4);
    const word = WORDS[Math.floor(rng() * band)];
    const exercise = masteryExercise(WORDS, p, word.rank, { rng });
    const challengeId = `ch_${randomBytes(8).toString('hex')}`;
    p.chest.pending = {
      id: challengeId, answer: exercise.answer, attempts: 0,
      expiresAt: now() + C.chest.challengeTtlMs,
      teach: { word: exercise.word, phonetic: exercise.phonetic, meaning: exercise.meaning, phrase: exercise.phrase, phraseEs: exercise.phraseEs },
    };
    p.chest.lastAt = now();
    const bucketDay = new Date(now()).toISOString().slice(0, 10);
    p.daily[bucketDay] = p.daily[bucketDay] ?? { earn: {}, chests: 0 };
    p.daily[bucketDay].chests += 1;
    return {
      appears: true,
      challenge: {
        id: challengeId, prompt: exercise.prompt, options: exercise.options,
        speak: exercise.speak, zone: exercise.zone,
      },
    };
  }));

  app.post('/rpg-api/chest/open', mutate((p, req) => {
    const pending = p.chest.pending;
    if (!pending || pending.id !== req.body?.challengeId || pending.expiresAt < now()) {
      p.chest.pending = null;
      throw new RpgError('cofre_expirado', 410, 'Ese cofre ya se cerró. Sigue estudiando: aparecerá otro.');
    }
    const ok = norm(req.body?.answer) === norm(pending.answer);
    if (!ok) {
      pending.attempts += 1;
      if (pending.attempts >= 2) {
        const teach = pending.teach;
        p.chest.pending = null;
        return { opened: false, teach, message: 'El cofre se cerró, pero aprendiste la palabra. La próxima es tuya.' };
      }
      return { opened: false, retry: true, message: 'Casi. Piensa en la escena y prueba otra vez.' };
    }
    p.chest.pending = null;
    p.stats.chestsOpened += 1;
    const reward = rollChestReward(p, { rng, now: now() });
    return { opened: true, reward, teach: pending.teach };
  }));

  // --- Zona de Maestría ------------------------------------------------------
  app.get('/rpg-api/words', route(async (req) => {
    const rec = await recordFor(bearer(req));
    const q = norm(req.query?.q || '');
    const matches = WORDS.filter((w) => !q
      || norm(w.word).includes(q) || norm(w.meaning).includes(q));
    return {
      total: matches.length,
      words: matches.slice(0, 40).map((w) => ({
        ...w,
        progress: rec ? masteryProgress(rec.profile, w.rank) : null,
      })),
      persistent,
    };
  }));

  app.get('/rpg-api/mastery/:rank', route(async (req) => {
    const rec = await recordFor(bearer(req));
    const rank = Number(req.params.rank);
    const word = WORDS.find((w) => w.rank === rank);
    if (!word) throw new RpgError('palabra_no_encontrada', 404, 'Esa palabra no está en las 721.');
    return {
      word,
      progress: rec ? masteryProgress(rec.profile, rank) : null,
      persistent,
    };
  }));

  app.post('/rpg-api/mastery/:rank/exercise', mutate((p, req) => {
    const rank = Number(req.params.rank);
    const exercise = masteryExercise(WORDS, p, rank, { rng });
    const exerciseId = `mx_${randomBytes(8).toString('hex')}`;
    pendingExercises.set(exerciseId, {
      profileId: p.id, exercise, expiresAt: now() + 10 * 60e3,
    });
    if (pendingExercises.size > 5000) pendingExercises.clear();
    const { answer: _secreta, ...pub } = exercise;
    return { exercise: { id: exerciseId, ...pub } };
  }));

  app.post('/rpg-api/mastery/:rank/answer', mutate((p, req) => {
    const pending = pendingExercises.get(req.body?.exerciseId);
    if (!pending || pending.profileId !== p.id || pending.expiresAt < now()) {
      throw new RpgError('ejercicio_expirado', 410, 'Ese ejercicio expiró. Pide otro.');
    }
    pendingExercises.delete(req.body.exerciseId);
    return { result: recordMasteryAnswer(p, pending.exercise, req.body?.answer, { now: now() }) };
  }));


  // --- Tablero de destino de maestría (Fase 2) -------------------------------
  app.get('/rpg-api/board', mutate((p) => ({ board: boardView(WORDS, p) })));
  app.get('/rpg-api/board/nodes', mutate((p, req) => ({
    nodes: boardNodes(WORDS, p, { zone: req.query?.zone, band: req.query?.band }),
  })));

  // --- Jefes de capítulo + QTE (Fase 2) ---------------------------------------
  app.get('/rpg-api/boss', mutate((p) => ({
    bosses: bossCatalog().map((b) => ({ ...b, won: Boolean(p.bossWins?.[b.unitId]) })),
    state: p.boss ? bossPublic(p) : null,
  })));
  app.post('/rpg-api/boss/start', mutate((p, req) => {
    startBoss(p, req.body?.unitId, CURRICULUM, { rng, now: now() });
    bossNextExercise(p, CURRICULUM, { rng, now: now() });
    return { state: bossPublic(p) };
  }));
  app.post('/rpg-api/boss/answer', mutate((p, req) => (
    answerBoss(p, CURRICULUM, req.body?.answer, { rng, now: now() })
  )));
  app.post('/rpg-api/boss/telegraph', mutate((p) => ({
    state: bossTelegraph(p, CURRICULUM, { rng, now: now() }),
  })));
  app.post('/rpg-api/boss/telegraph/answer', mutate((p, req) => (
    answerTelegraph(p, CURRICULUM, req.body?.answer, { rng, now: now() })
  )));
  app.post('/rpg-api/boss/qte/answer', mutate((p, req) => (
    answerQte(p, CURRICULUM, req.body?.answer, { rng, now: now() })
  )));

  // QTE suelto para Coliseo/práctica: ejercicio de maestría, efecto en servidor.
  app.post('/rpg-api/qte', mutate((p, req) => {
    const pending = standaloneQte(WORDS, p, { rng, now: now(), type: req.body?.type });
    pendingQtes.set(pending.id, { profileId: p.id, pending, expiresAt: pending.expiresAt });
    if (pendingQtes.size > 5000) pendingQtes.clear();
    const { _answer, _rank, _exercise, ...pub } = pending;
    return { qte: pub };
  }));
  app.post('/rpg-api/qte/answer', mutate((p, req) => {
    const entry = pendingQtes.get(req.body?.id);
    if (!entry || entry.profileId !== p.id) {
      throw new RpgError('qte_expirado', 410, 'Ese momento ya pasó. Sigue peleando.');
    }
    pendingQtes.delete(req.body.id);
    return resolveStandaloneQte(p, entry.pending, req.body?.answer, { now: now() });
  }));

  // --- Cooperativo: equipos 2v2/3v3 y mazmorras (Fase 3) ---------------------
  // Salas en memoria con polling, como el PvP actual; caducan por TTL.
  const coopRoom = (code) => {
    const room = coopRooms.get(String(code || '').toUpperCase());
    if (!room || now() - room.updatedAt > C.coop.roomTtlMs) {
      if (room) coopRooms.delete(room.code);
      throw new RpgError('sala_no_encontrada', 404, 'Esa sala no existe o ya caducó. Crea una nueva o pide otro código.');
    }
    return room;
  };
  const profilesById = () => new Map([...records.values()].map((r) => [r.profile.id, r.profile]));
  const persistMembers = async (room) => {
    for (const m of room.members.filter((x) => !x.bot)) {
      const rec = records.get(m.id);
      if (rec) await persist(rec);
    }
  };
  const coopMutate = (fn) => route(async (req) => {
    const rec = await recordFor(bearer(req));
    if (!rec) throw new RpgError('sin_perfil', 401, 'Tu personaje no se encontró. Crea uno nuevo desde la pantalla RPG.');
    const out = await fn(rec.profile, req);
    if (out?.room) await persistMembers(out.room);
    else await persist(rec);
    const { room, ...rest } = out || {};
    return { ...rest, profile: profileView(rec.profile), persistent };
  });

  app.get('/rpg-api/coop', route(() => ({ catalog: coopCatalog(), persistent })));
  app.post('/rpg-api/coop/create', coopMutate((p, req) => {
    if (coopRooms.size >= C.coop.maxRooms) {
      throw new RpgError('servidor_lleno', 503, 'Hay demasiadas salas abiertas. Espera un momento.');
    }
    let code = newRoomCode(rng);
    while (coopRooms.has(code)) code = newRoomCode(rng);
    const room = createRoom({
      code, kind: req.body?.kind, format: req.body?.format,
      variant: req.body?.variant, dungeonId: req.body?.dungeonId,
      host: p, now: now(), rng,
    });
    coopRooms.set(code, room);
    return { room, state: roomPublic(room, p.id) };
  }));
  app.post('/rpg-api/coop/join', coopMutate((p, req) => {
    const room = coopRoom(req.body?.code);
    joinRoom(room, p);
    room.updatedAt = now();
    return { room, state: roomPublic(room, p.id) };
  }));
  app.get('/rpg-api/coop/state', route(async (req) => {
    const rec = await recordFor(bearer(req));
    if (!rec) throw new RpgError('sin_perfil', 401, 'Tu personaje no se encontró.');
    const room = coopRoom(req.query?.code);
    return { state: roomPublic(room, rec.profile.id), persistent };
  }));
  app.post('/rpg-api/coop/bots', coopMutate((p, req) => {
    const room = coopRoom(req.body?.code);
    if (room.hostId !== p.id) throw new RpgError('solo_anfitrion', 403, 'Solo quien creó la sala puede rellenar con bots.');
    fillBots(room, { rng });
    room.updatedAt = now();
    return { room, state: roomPublic(room, p.id) };
  }));
  app.post('/rpg-api/coop/start', coopMutate((p, req) => {
    const room = coopRoom(req.body?.code);
    if (room.hostId !== p.id) throw new RpgError('solo_anfitrion', 403, 'Solo quien creó la sala puede empezar.');
    startRoom(room, profilesById(), { now: now() });
    return { room, state: roomPublic(room, p.id) };
  }));
  app.post('/rpg-api/coop/action', coopMutate((p, req) => {
    const room = coopRoom(req.body?.code);
    const chosen = chooseAction(room, p.id,
      { action: req.body?.action, targetId: req.body?.targetId }, WORDS, p, { rng });
    room.updatedAt = now();
    return { room, chosen, state: roomPublic(room, p.id) };
  }));
  app.post('/rpg-api/coop/answer', coopMutate((p, req) => {
    const room = coopRoom(req.body?.code);
    const result = answerAction(room, p.id, req.body?.answer, profilesById(),
      { rng, now: now() });
    return { room, result, state: result.state };
  }));

  return {
    /** Modificadores del Coliseo para un token RPG (null si no hay perfil). */
    async resolveColiseoMods(token) {
      const rec = await recordFor(token);
      return rec ? coliseoMods(rec.profile) : null;
    },
    /** Registra resultado de Coliseo y paga oro de participación (tope diario). */
    async recordColiseo(token, { won } = {}) {
      const rec = await recordFor(token);
      if (!rec) return;
      rec.profile.stats.coliseoPlayed += 1;
      if (won) rec.profile.stats.coliseoWon += 1;
      try { earnGold(rec.profile, 'coliseo-partida', { now: now() }); } catch { /* tope diario */ }
      await persist(rec);
    },
  };
}
