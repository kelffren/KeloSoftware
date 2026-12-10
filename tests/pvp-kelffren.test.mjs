// KELO · PvP «Pelea viva» — director de batalla y coreografía de combate.
// Verifica: (1) el director PURO traduce los hechos reales de la batalla en
// guiones {me, rival, fx}: arranque en fuego, acierto propio con ataque y
// número de daño con los puntos REALES, acierto rival, fallo (primer fallo
// siempre triste; con escudo te recompones), poderes con su efecto, eventos
// del mazo, jefe como tercer objetivo, últimos 10 s una sola vez, bandas de
// HP sin spam, rebases de Carrera y veredicto con la pose elegida por el
// perdedor; (2) la escalada por combo (×2 normal, ×3–4 doble, ×5 SUPERNOVA)
// y el golpe final con slow-motion marcado; (3) la ética: la sombra jamás
// usa «risa» cuando el jugador falla; (4) los enganches en pvp.mjs (las 4
// pantallas con ring, cada llamada al director, la barra fantasma) y el CSS
// de la sombra/efectos con su bloque de movimiento reducido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KF_STATES } from '../site/academy/time-rush/kelffren.mjs';
import {
  createBattleDirector, attackTier, BATTLE_POOLS, POWER_REACTION, EVENT_REACTION,
} from '../site/academy/time-rush/pvp-kelffren.mjs';

const pvp = readFileSync(new URL('../site/academy/time-rush/pvp.mjs', import.meta.url), 'utf8');
const css = readFileSync(new URL('../site/academy/time-rush/pvp.css', import.meta.url), 'utf8');
const mod = readFileSync(new URL('../site/academy/time-rush/pvp-kelffren.mjs', import.meta.url), 'utf8');

const fxOf = (s, type) => (s.fx || []).find((f) => f.type === type);
const inPool = (pool, state) => BATTLE_POOLS[pool].includes(state);

test('catálogo de batalla: pools y mapas solo usan estados reales del catálogo', () => {
  for (const [pool, members] of Object.entries(BATTLE_POOLS))
    for (const st of members) assert.ok(KF_STATES[st], `${pool} → ${st} existe`);
  for (const [p, m] of Object.entries(POWER_REACTION)) assert.ok(KF_STATES[m.state], `poder ${p} → ${m.state}`);
  for (const [e, m] of Object.entries(EVENT_REACTION)) assert.ok(KF_STATES[m.state], `evento ${e} → ${m.state}`);
  // Los poderes del PR #199 y los eventos del mazo están todos mapeados.
  for (const p of ['escudo', 'doble', 'cincuenta', 'segunda', 'lupa', 'comodin', 'oir', 'gamble'])
    assert.ok(POWER_REACTION[p], 'poder mapeado: ' + p);
  for (const e of ['oro', 'niebla', 'espejo', 'relampago'])
    assert.ok(EVENT_REACTION[e], 'evento mapeado: ' + e);
});

test('arranque y lobby: ambos en fuego en el VS; saludo en la sala', () => {
  const d = createBattleDirector();
  const s = d.start();
  assert.equal(s.me, 'fuego'); assert.equal(s.rival, 'fuego');
  const l = createBattleDirector().lobby();
  assert.ok(inPool('entrada', l.me)); assert.equal(l.rival, 'idle');
});

test('acierto propio: atacas tú, daño con los puntos reales y la sombra recibe', () => {
  const d = createBattleDirector();
  const s = d.myCorrect({ combo: 0, points: 125 });
  const atk = fxOf(s, 'attack');
  assert.equal(atk.by, 'me'); assert.equal(atk.target, 'rival'); assert.equal(atk.tier, 0);
  const dmg = fxOf(s, 'damage');
  assert.equal(dmg.target, 'rival'); assert.equal(dmg.points, 125, 'el número es el punto real del acierto');
  assert.ok(inPool('golpeado', s.rival), 'la sombra recibe preocupada/triste');
  assert.ok(inPool('miAcierto', s.me) || inPool('miCombo', s.me));
});

test('escalada por combo: ×2 normal, ×3–4 doble, ×5 SUPERNOVA con sacudida', () => {
  assert.equal(attackTier(0), 0); assert.equal(attackTier(2), 1);
  assert.equal(attackTier(3), 2); assert.equal(attackTier(4), 2);
  assert.equal(attackTier(5), 3); assert.equal(attackTier(0, true), 3);
  const d = createBattleDirector();
  const s = d.myCorrect({ combo: 5, points: 300 });
  assert.equal(fxOf(s, 'attack').tier, 3, 'combo ×5 = golpe SUPERNOVA');
  assert.ok(fxOf(s, 'shake'), 'la supernova sacude la cámara');
  const crit = createBattleDirector().myCorrect({ combo: 1, perfect: true, points: 125 });
  assert.equal(fxOf(crit, 'attack').crit, true, 'perfecto = golpe crítico');
});

test('acierto rival: ataca la sombra y tú recibes; su racha estimada sube el nivel', () => {
  const d = createBattleDirector();
  const s = d.rivalCorrect({ points: 100 });
  assert.equal(fxOf(s, 'attack').by, 'rival');
  assert.equal(fxOf(s, 'damage').points, 100);
  assert.ok(inPool('golpeado', s.me));
  d.rivalCorrect({ points: 100 });
  const s3 = d.rivalCorrect({ points: 100 });
  assert.equal(s3.rival, 'fuego', 'con 3 aciertos seguidos estimados, la sombra entra en fuego');
  assert.equal(fxOf(s3, 'attack').tier, 2);
});

test('fallo propio: el primer fallo es triste SIEMPRE; el golpe se va al aire y la sombra esquiva sin burla', () => {
  const d = createBattleDirector();
  const s = d.myWrong({});
  assert.equal(s.me, 'triste', 'primer fallo de la batalla: tristeza');
  assert.ok(fxOf(s, 'whiff')); assert.equal(fxOf(s, 'dodge').who, 'rival');
  assert.ok(inPool('sombraContenida', s.rival));
  assert.notEqual(s.rival, 'risa', 'la sombra JAMÁS se ríe de tu fallo');
  // Con ESCUDO no caes: te recompones con destello.
  const d2 = createBattleDirector();
  const sh = d2.myWrong({ shieldSaved: true });
  assert.equal(sh.me, 'determinado'); assert.ok(fxOf(sh, 'recover'));
  // Fallo de la sombra: ella cae suave y tú la esquivas contenido.
  const rw = createBattleDirector().rivalWrong();
  assert.ok(inPool('sombraFallo', rw.rival));
  assert.ok(inPool('sombraContenida', rw.me));
  assert.notEqual(rw.me, 'risa');
});

test('poderes: cada poder tiene su gesto y su efecto; el otro se sorprende', () => {
  const want = {
    escudo: ['determinado', 'shield'], doble: ['fuego', 'aura'],
    cincuenta: ['concentrado', 'gesture'], segunda: ['determinado', 'recover'],
    lupa: ['senala', 'lens'], comodin: ['explica', 'gesture'], oir: ['escucha', 'waves'],
  };
  for (const [p, [state, fx]] of Object.entries(want)) {
    const s = createBattleDirector().myPower(p);
    assert.equal(s.me, state, p); assert.equal(fxOf(s, fx)?.who, 'me', p + ' fx');
    assert.equal(s.rival, 'sorprendido', p + ': la sombra se sorprende');
    const r = createBattleDirector().rivalPower(p);
    assert.equal(r.rival, state, 'rival ' + p); assert.equal(r.me, 'sorprendido');
  }
  const h = createBattleDirector().hear();
  assert.equal(h.me, 'escucha'); assert.ok(fxOf(h, 'waves'), 'Repetir Audio: ondas sonoras');
});

test('eventos del mazo: oro, niebla, espejo y relámpago son momentos de pelea', () => {
  const oro = createBattleDirector().questionEvent('oro');
  assert.equal(oro.me, 'sorprendido'); assert.equal(oro.rival, 'sorprendido');
  assert.ok(fxOf(oro, 'gold'), 'lluvia/destello dorado');
  const dmg = createBattleDirector().myCorrect({ points: 90, event: 'oro' });
  assert.equal(fxOf(dmg, 'damage').gold, true, 'en oro el número de daño va en dorado');
  const fog = createBattleDirector().questionEvent('niebla');
  assert.equal(fog.me, 'escucha'); assert.ok(fxOf(fog, 'fog'));
  const mir = createBattleDirector().questionEvent('espejo');
  assert.equal(mir.me, 'guino'); assert.ok(fxOf(mir, 'mirror'), 'intercambio de lado');
  const zap = createBattleDirector().questionEvent('relampago');
  assert.ok(fxOf(zap, 'fast'), 'relámpago acelera las animaciones');
});

test('jefe final: entra al ring y los ataques cambian de objetivo al centro', () => {
  const d = createBattleDirector();
  const s = d.bossStart();
  assert.ok(inPool('jefe', s.me) && inPool('jefe', s.rival));
  assert.ok(fxOf(s, 'bossIn'));
  const hit = d.myCorrect({ combo: 1, points: 110 });
  assert.equal(fxOf(hit, 'attack').target, 'boss', 'con jefe, tu ataque va al jefe, no al rival');
  const bh = d.bossHit('rival', { points: 60 });
  assert.equal(fxOf(bh, 'attack').target, 'boss');
  assert.equal(fxOf(bh, 'damage').points, 60);
});

test('últimos 10 s una sola vez, cuerpo a cuerpo y muerte súbita', () => {
  const d = createBattleDirector();
  const s = d.lowTime();
  assert.equal(s.me, 'apura'); assert.equal(s.rival, 'apura');
  assert.deepEqual(d.lowTime(), { me: null, rival: null, fx: [] }, 'no se repite');
  const cc = d.closeCombat();
  assert.equal(cc.me, 'concentrado'); assert.ok(fxOf(cc, 'closeCombat'));
  const sd = d.suddenDeath();
  assert.equal(sd.me, 'concentrado'); assert.equal(sd.rival, 'fuego');
});

test('bandas de HP: el que cae por más de 150 se cansa; sin spam dentro de la banda', () => {
  const d = createBattleDirector();
  assert.deepEqual(d.scoreSwing(-40), { me: null, rival: null, fx: [] });
  const big = d.scoreSwing(-200);
  assert.ok(inPool('perdiendo', big.me), 'perdiendo por >150: cansado/preocupado');
  assert.deepEqual(d.scoreSwing(-260), { me: null, rival: null, fx: [] }, 'misma banda: no repite');
  const win = createBattleDirector().scoreSwing(300);
  assert.ok(inPool('perdiendo', win.rival), 'la sombra es la que se cansa si mandas tú');
  const cb = createBattleDirector().scoreSwing(20, { comeback: true });
  assert.equal(cb.me, 'orgulloso', 'remontada: orgulloso');
});

test('carrera: adelantar y ser adelantado se escenifica una vez por cambio', () => {
  const d = createBattleDirector();
  const s = d.raceLead('me');
  assert.equal(s.me, 'orgulloso'); assert.ok(fxOf(s, 'overtake'));
  assert.deepEqual(d.raceLead('me'), { me: null, rival: null, fx: [] }, 'sin cambio, sin guion');
  const back = d.raceLead('rival');
  assert.equal(back.me, 'apura', 'te adelantan: apuras');
  assert.equal(back.rival, 'orgulloso');
});

test('veredicto: ganador en cámara lenta y campeón; perdedor con dignidad y SU pose elegida', () => {
  const win = createBattleDirector().finish({ winner: 'me' });
  assert.ok(inPool('victoria', win.me));
  assert.ok(inPool('derrota', win.rival));
  assert.equal(fxOf(win, 'slowmo').who, 'me', 'el clip del ganador va en slow-motion');
  const lose = createBattleDirector().finish({ winner: 'rival' });
  assert.ok(inPool('derrota', lose.me));
  assert.equal(fxOf(lose, 'slowmo').who, 'rival');
  // La pose de derrota la elige el perdedor (PR #199): manda sobre el pool.
  assert.equal(createBattleDirector().finish({ winner: 'rival', pose: 'fun' }).me, 'risa');
  assert.equal(createBattleDirector().finish({ winner: 'rival', pose: 'drama' }).me, 'triste');
  assert.equal(createBattleDirector().pose('fun').me, 'risa');
  assert.equal(createBattleDirector().finish({ winner: 'draw' }).me, 'asentir');
  // Golpe final de la partida: slow-motion también en el último acierto.
  const fin = createBattleDirector().myCorrect({ combo: 1, points: 100, final: true });
  assert.equal(fxOf(fin, 'slowmo').who, 'me');
});

test('rotación anti-repetición: dos aciertos seguidos no repiten pose', () => {
  const d = createBattleDirector();
  const a = d.myCorrect({ combo: 0, points: 100 }).me;
  const b = d.myCorrect({ combo: 0, points: 100 }).me;
  assert.notEqual(a, b);
});

test('enganches en pvp.mjs: ring en las 4 pantallas y cada llamada al director', () => {
  assert.ok(pvp.includes("from './pvp-kelffren.mjs'"), 'importa el módulo de pelea viva');
  assert.equal((pvp.match(/class="pvp-stage" data-stage/g) || []).length, 4, 'ring en lobby, VS, batalla y resultados');
  for (const call of ['start', 'lobby', 'myCorrect', 'rivalCorrect', 'myWrong', 'rivalWrong',
    'myPower', 'rivalPower', 'hear', 'questionEvent', 'bossStart', 'bossHit', 'lowTime',
    'closeCombat', 'suddenDeath', 'scoreSwing', 'raceLead', 'finish', 'pose'])
    assert.ok(pvp.includes(`directorDo('${call}'`) || pvp.includes(`directorDo("${call}"`), 'llamada al director: ' + call);
  assert.ok(pvp.includes('raceProgress'), 'la Carrera mueve a los personajes por progreso');
  assert.ok(pvp.includes('setArmed'), 'escudo/aura persistentes sincronizados con el estado');
  // Actualizado 2026-12-10 (orden del fundador): la BARRA ÉPICA de energía
  // sustituye a la barra HP plana con fantasma; el frente es el daño vivo.
  assert.ok(pvp.includes('data-beam') && pvp.includes('data-beam-core'), 'barra épica de energía en el HTML');
  assert.ok(pvp.includes('EXP_BUILD = \'pelea-'), 'versión de build de la pelea viva');
});

test('CSS de la pelea: sombra, escudo, niebla, pista de carrera, fantasma y movimiento reducido', () => {
  assert.ok(css.includes('.kf-shadow .kf-media') && css.includes('hue-rotate(-38deg)'), 'la sombra es filtro CSS sobre el mismo modelo');
  assert.ok(css.includes('.pvp-shadowtag'), 'insignia roja de la sombra');
  assert.ok(css.includes('.pvp-shieldfx'), 'burbuja del escudo');
  assert.ok(css.includes('.pvp-fighter.aura'), 'aura dorada');
  assert.ok(css.includes('.pvp-fogfx'), 'niebla del evento');
  assert.ok(css.includes('.pvp-ring.race .pvp-fighter'), 'carriles de la persecución');
  assert.ok(css.includes('.pvp-ring.mirrored'), 'espejo: intercambio de lado');
  assert.ok(css.includes('.pvp-ring.close'), 'cuerpo a cuerpo: se acercan');
  assert.ok(css.includes('i.ghost') && css.includes('.35s'), 'fantasma del HP con drenaje retrasado');
  const rm = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
  assert.ok(rm.includes('.pvp-fighter'), 'con movimiento reducido quedan solo las poses');
});

test('el escenario DOM ejecuta la coreografía: handlers de ataque, daño y slow-motion', () => {
  for (const h of ['attack', 'damage', 'whiff', 'dodge', 'shield', 'aura', 'recover', 'lens',
    'waves', 'gold', 'fog', 'mirror', 'fast', 'bossIn', 'zoom', 'shake', 'closeCombat', 'overtake', 'slowmo'])
    assert.ok(mod.includes(`${h}:`), 'handler fx: ' + h);
  assert.ok(mod.includes('playbackRate = 0.5'), 'slow-motion real sobre el clip del ganador');
  assert.ok(mod.includes('IntersectionObserver'), 'pausa fuera de pantalla');
  assert.ok(mod.includes('visibilitychange'), 'pausa con la pestaña oculta');
  assert.ok(mod.includes('BATTLE_TAUNTS'), 'ambiente sin tiempos muertos');
});
