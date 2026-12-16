// «Inglés para Ganar Más» — RUTA DE 30 DÍAS (ganar-mas-days.mjs): integridad del contenido y del modelo puro.
// Cada día debe ser jugable de principio a fin: escena, frases EN/ES, estructura madre, decisión válida, frase de
// voz construida con las frases del día, examen válido y palabras clave que aparecen en las frases (nada suelto).
import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { DAYS, MILESTONES, VOICE_PASS, VOICE_ATTEMPTS_TO_PASS, SRS_INTERVALS, normalizeWords, shouldKnow, voiceScore, voiceAttemptOutcome, adaptiveSeconds, nextPace, srsCardsFor, readPlan, writePlan, currentDay, dueCards, PLAN_KEY, personalizeDay, examQuestions, recordRouteActivity, routeStreak, readActivity } from '../site/academy/ganar-mas-days.mjs';

test('30 days, in order, each one complete and playable', () => {
  assert.equal(DAYS.length, 30);
  DAYS.forEach((d, i) => {
    assert.equal(d.n, i + 1, 'day sequence');
    for (const k of ['title', 'hook']) assert.ok(d[k]?.length > 8, `day ${d.n} ${k}`);
    assert.ok(d.place?.length > 3, `day ${d.n} place`);
    assert.ok(d.structure.name && d.structure.pattern.includes(' '), `day ${d.n} structure`);
    assert.ok(d.phrases.length >= 4 && d.phrases.length <= 6, `day ${d.n} phrases`);
    for (const [en, es] of d.phrases) { assert.ok(en.length > 3 && es.length > 3, `day ${d.n} phrase pair`); }
    assert.ok(d.words.length >= 4, `day ${d.n} words`);
    for (const q of [d.decision, d.exam]) {
      assert.ok(q.q && q.why, `day ${d.n} question text`);
      assert.ok(q.options.length >= 3 && q.correct >= 0 && q.correct < q.options.length, `day ${d.n} options`);
      assert.equal(new Set(q.options).size, q.options.length, `day ${d.n} unique options`);
    }
    assert.ok(d.minutes >= 10 && d.xp >= 40, `day ${d.n} minutes/xp`);
  });
});

test('key words live inside the day phrases (never loose words)', () => {
  for (const d of DAYS) {
    const all = d.phrases.map(p => p[0].toLowerCase()).join(' ');
    for (const w of d.words) assert.ok(all.includes(w.toLowerCase()), `day ${d.n}: «${w}» not in phrases`);
  }
});

test('the voice phrase is built only from the day phrases, in order', () => {
  for (const d of DAYS) {
    const pool = normalizeWords(d.phrases.map(p => p[0]).join(' '));
    let at = 0;
    for (const w of normalizeWords(d.voice)) {
      const i = pool.indexOf(w, at);
      assert.ok(i >= at, `day ${d.n}: voice word «${w}» out of order or missing`);
      at = i + 1;
    }
  }
});

test('day 1 reuses the existing customer-care lesson (the founder screenshots)', () => {
  const d = DAYS[0];
  assert.equal(d.title, 'Saludar y atender a un cliente');
  for (const f of ['Hello! How can I help you today?', 'What are you looking for?', 'Could you tell me your budget?'])
    assert.ok(d.phrases.some(p => p[0] === f), f);
});

test('milestones at 7/14/21/30 and shouldKnow accumulates real content', () => {
  assert.deepEqual(Object.keys(MILESTONES).map(Number), [7, 14, 21, 30]);
  assert.equal(shouldKnow(1).phrases, 0);
  assert.equal(shouldKnow(8).conversations.length, 7);
  assert.equal(shouldKnow(31).phrases, DAYS.reduce((t, d) => t + d.phrases.length, 0));
  assert.equal(shouldKnow(31).structures.length, 30);
});

test('voiceScore: words mode rewards the real phrase, punishes silence and mumbling', () => {
  const target = 'Hello! How can I help you today?';
  assert.equal(voiceScore({ transcript: target, target, seconds: 3 }).score, 100);
  assert.ok(voiceScore({ transcript: 'hello how can i help you', target, seconds: 3 }).score >= VOICE_PASS, 'missing one word still passes');
  assert.ok(voiceScore({ transcript: 'hello', target, seconds: 1 }).score < VOICE_PASS, 'one word is not the phrase');
  assert.equal(voiceScore({ transcript: '', target, seconds: 0, rms: 0, silence: 1 }).score, 0, 'silence scores zero');
  const audio = voiceScore({ target, seconds: 2.9, rms: 0.08, silence: 0.2 });
  assert.ok(audio.mode === 'audio' && audio.score >= VOICE_PASS && audio.score <= 85, 'audio fallback is capped and honest');
  assert.ok(voiceScore({ target, seconds: 2.9, rms: 0.001, silence: 0.95 }).score < 30, 'noise/silence does not pass');
  assert.equal(voiceScore({ target: '' }).score, 0);
});

test('voiceScore v2 (calibración del fundador): un profesor justo, no un juez de ortografía', () => {
  const target = 'Hello! How can I help you today?';
  assert.equal(VOICE_PASS, 50, 'umbral afinado: 50, no 70');
  // Acento hispano que el reconocedor oye «mal» ya no hunde el puntaje: crédito por sonido y por edición.
  assert.ok(voiceScore({ transcript: 'jelo how can i help you today', target, seconds: 3.2 }).score >= 90, '«jelo» por «hello» pasa holgado');
  // Contracciones equivalentes: decir I'm contra un objetivo con I am compara igual.
  assert.equal(voiceScore({ transcript: "my name is alex i'm from the dominican republic", target: 'My name is Alex. I am from the Dominican Republic.', seconds: 4 }).score, 100);
  // El caso real del fundador: iPhone sin transcripción, medido EN VIVO — bien dicha con pausas o voz suave pasa.
  const liveOk = voiceScore({ target, seconds: 4.5, rms: 0.05, silence: 0.45, metrics: 'live' });
  assert.ok(liveOk.mode === 'audio' && liveOk.score >= VOICE_PASS && liveOk.validVoice, 'bien dicha despacio pasa en modo audio');
  assert.ok(voiceScore({ target, seconds: 3.4, rms: 0.010, silence: 0.3, metrics: 'live' }).score >= VOICE_PASS, 'voz suave también pasa');
  // Sin medición posible: beneficio de la duda SOLO con grabación real; el silencio comprimido no pasa.
  assert.ok(voiceScore({ target, seconds: 3.2, metrics: 'none', blobBytes: 52000 }).score >= VOICE_PASS);
  const noneSilence = voiceScore({ target, seconds: 3.2, metrics: 'none', blobBytes: 900 });
  assert.ok(noneSilence.score < VOICE_PASS && !noneSilence.validVoice, 'silencio no pasa ni cuenta como intento');
  // Lo que debe seguir bajo: otra frase, una palabra suelta, silencio y ruido.
  assert.ok(voiceScore({ transcript: 'the weather is nice in new york', target, seconds: 3 }).score < 20, 'otra frase no pasa');
  const partial = voiceScore({ transcript: 'hello how can i', target, seconds: 2 });
  assert.ok(partial.score >= 40 && partial.score <= 65, 'la mitad de la frase queda CERCA del umbral, no en el suelo');
  const silenceLive = voiceScore({ target, seconds: 3, rms: 0.001, silence: 0.97, metrics: 'live' });
  assert.ok(silenceLive.score < VOICE_PASS && !silenceLive.validVoice, 'silencio en vivo: bajo y sin intento válido');
  assert.ok(!voiceScore({ target, seconds: 3, rms: 0.002, silence: 0.9, metrics: 'live' }).validVoice, 'ruido no cuenta como intento');
});

test('regla de los 2 fallos: con voz detectada se pasa con ayuda; sin voz, nunca', () => {
  assert.equal(VOICE_ATTEMPTS_TO_PASS, 2);
  assert.equal(voiceAttemptOutcome({ score: 80, validVoice: true, attempts: 1 }), 'pass');
  assert.equal(voiceAttemptOutcome({ score: 20, validVoice: true, attempts: 1 }), 'retry');
  assert.equal(voiceAttemptOutcome({ score: 20, validVoice: true, attempts: 2 }), 'assisted');
  assert.equal(voiceAttemptOutcome({ score: 5, validVoice: false, attempts: 9 }), 'retry', 'el silencio no desbloquea ni a los 9 intentos');
  assert.equal(voiceAttemptOutcome({ score: 49, validVoice: true, attempts: 3 }), 'assisted');
});

test('adaptive pressure: fast correct tightens a little, errors give air, always bounded', () => {
  assert.equal(adaptiveSeconds(20, 1), 20);
  assert.equal(adaptiveSeconds(20, 0.7), 14);
  assert.equal(adaptiveSeconds(20, 1.6), 32);
  assert.equal(adaptiveSeconds(3, 1), 6, 'floor 6s');
  assert.equal(adaptiveSeconds(90, 1), 40, 'ceiling 40s');
  assert.ok(nextPace(1, true) < 1 && nextPace(1, false) > 1);
  assert.ok(nextPace(0.7, true) >= 0.7 && nextPace(1.6, false) <= 1.6);
});

test('SRS: cards are born on completion and come due at +1/+3/+7/+14', () => {
  assert.deepEqual(SRS_INTERVALS, [1, 3, 7, 14]);
  assert.deepEqual(srsCardsFor(5).map(c => c.due), [6, 8, 12, 19]);
  const plan = { days: { 5: { done: true } }, cards: srsCardsFor(5), pace: 1, xp: 0 };
  assert.equal(dueCards(plan, 5).length, 0);
  assert.equal(dueCards(plan, 8).length, 2);
  plan.cards[0].done = true;
  assert.equal(dueCards(plan, 8).length, 1);
  assert.equal(currentDay({ days: { 1: { done: true }, 2: { done: true } } }), 3);
  assert.equal(currentDay({ days: {} }), 1);
});

test('plan storage round-trips and survives corrupt data', () => {
  const mem = {}; const storage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  assert.deepEqual(readPlan(storage), { days: {}, cards: [], pace: 1, xp: 0, profile: null });
  const plan = { days: { 1: { done: true, voice: 88 } }, cards: [], pace: 0.92, xp: 40 };
  assert.ok(writePlan(storage, plan)); assert.deepEqual(readPlan(storage), { ...plan, profile: null });
  mem[PLAN_KEY] = '{bad'; assert.deepEqual(readPlan(storage), { days: {}, cards: [], pace: 1, xp: 0, profile: null });
});

test('exam is never one question: 3 mixed questions, 5 at milestones, all valid', () => {
  for (const d of DAYS) {
    const qs = examQuestions(d);
    assert.equal(qs.length, MILESTONES[d.n] ? 5 : 3, `day ${d.n} question count`);
    for (const q of qs) {
      assert.ok(q.q.length > 8 && q.options.length === 3 && q.correct >= 0 && q.correct < 3, `day ${d.n} question shape`);
      assert.equal(new Set(q.options).size, 3, `day ${d.n} distinct options`);
    }
    // La primera pregunta es la de uso del día; las demás son significados reales de frases del curso.
    assert.equal(qs[0].q, d.exam.q);
    const allEs = new Set(DAYS.flatMap(x => x.phrases.map(p => p[1])));
    for (const q of qs.slice(1)) assert.ok(allEs.has(q.options[q.correct]), `day ${d.n} meaning answer is a real translation`);
  }
});

test('personalization: defaults never leak braces; a real profile speaks in first person', () => {
  for (const d of DAYS) {
    const p = personalizeDay(d, null);
    const blob = JSON.stringify(p);
    assert.ok(!blob.includes('{name}') && !blob.includes('{country'), `day ${d.n} leaks a token`);
  }
  const prof = { name: 'María', country: 'Mexico', countryEs: 'México' };
  const d2 = personalizeDay(DAYS[1], prof);
  assert.equal(d2.voice, 'My name is María. I am from Mexico.');
  assert.equal(d2.phrases[1][1], 'Soy de México.');
  const d2def = personalizeDay(DAYS[1], null);
  assert.equal(d2def.voice, 'My name is Alex. I am from the Dominican Republic.');
});

test('racha real de la ruta: solo cuenta días en que el alumno practicó; sin actividad es 0; se rompe con un día vacío', () => {
  const mem = {}; const storage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
  const at = (y, m, d) => new Date(y, m - 1, d, 15).getTime();
  assert.equal(routeStreak(storage, at(2026, 12, 14)), 0, 'sin actividad no hay racha inventada');
  recordRouteActivity(storage, at(2026, 12, 12)); recordRouteActivity(storage, at(2026, 12, 13)); recordRouteActivity(storage, at(2026, 12, 13));
  assert.deepEqual(readActivity(storage), ['2026-12-12', '2026-12-13'], 'un día cuenta una vez');
  assert.equal(routeStreak(storage, at(2026, 12, 13)), 2);
  assert.equal(routeStreak(storage, at(2026, 12, 14)), 2, 'hoy aún no practicó: la racha de ayer sigue viva');
  assert.equal(routeStreak(storage, at(2026, 12, 15)), 0, 'dos días sin practicar: la racha se rompe');
  mem['kelo-ganar-mas-activity-v1'] = '{bad'; assert.equal(routeStreak(storage, at(2026, 12, 14)), 0, 'datos corruptos → 0');
});

test('al terminar un día se puede seguir ahora al siguiente sin volver a la ruta (enganche medible)', () => {
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../site/academy/app.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes("'Seguir ahora · Día '"), 'botón seguir ahora en la pantalla final');
  assert.ok(player.includes('onNext(d.n + 1)'), 'abre el día siguiente directo');
  assert.ok(app.includes('onNext:(n)=>openGanarMasDay(n)'), 'app conecta el siguiente día');
});

test('coherencia al terminar (ciclo 7 bucle curso): la voz no manda a descansar contra «Seguir ahora»', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes("'Siguiente: «' + next.title"), 'el próximo día es «Siguiente», no solo «Mañana»');
  assert.ok(!player.includes('Descansa y vuelve'), 'fuera la orden de descansar que competía con el botón');
  assert.ok(player.includes('sigue ahora con el próximo episodio o vuelve mañana. Tú mandas'), 'la voz ofrece las dos puertas');
  assert.ok(player.includes("'Seguir ahora · Día '"), 'el botón Seguir ahora sigue');
});

test('mecánica distinta diaria alternando (ciclo 8 bucle curso): ordenar impar, oído par', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes("const variant = isReview ? null : d.n % 2 === 1 ? 'order' : 'ear';"), 'variante todos los días, alternando');
  assert.ok(!player.includes('d.n % 4'), 'fuera la variante solo cada 4 días');
});

test('pago rápido en el gancho (ciclo 9 bucle curso): frase de hoy audible antes de empezar', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('La frase que te salva hoy está tapada'), 'pago en el gancho, tapado con «?» desde la mejora 1/50');
  assert.ok(player.includes('Escuchar mi frase'), 'botón de audio en el gancho');
});

test('racha visible sin culpa (ciclo 10 bucle curso): se muestra en Tu ruta', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('routeStreak(localStorage)'), 'la racha registrada se lee en la ruta');
  assert.ok(ui.includes('tu racha sigue viva'), 'mensaje sin culpa');
  assert.ok(ui.includes('sin presión'), 'sin racha no hay castigo');
});

test('examen acertado espera tu toque (ciclo 18 bucle curso): la explicación no se va sola', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('Entendido · siguiente pregunta'), 'botón para avanzar tras acertar');
  assert.ok(player.includes('Entendido · ver mi resultado'), 'última pregunta lleva al resultado con tu toque');
  assert.ok(!player.includes('qi >= QS.length ? completeDay(false) : ask(), 1300'), 'fuera el auto-avance a 1,3 s');
});

test('repaso de hoy dice cuántos quedan (ciclo 19 bucle curso): nada invisible tras los 5', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes("due.length>5"), 'solo cuando hay más de los 5 mostrados');
  assert.ok(ui.includes('repasos más esperando hoy'), 'el resto se cuenta en pantalla');
});

test('atraso sin culpa (ciclo 20 bucle curso): la ruta espera, no castiga', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('sin deuda: hoy una conversación y sigues'), 'mensaje sin castigo');
  assert.ok(!ui.includes('por detrás de tu calendario'), 'fuera el reproche');
  assert.ok(!ui.includes('El tiempo va a pasar igual'), 'fuera la presión con culpa');
});

test('decide acertado espera tu toque (ciclo 21 bucle curso): la explicación why no se va sola', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(!player.includes('if (ok) later(() => stepExam(), 1400)'), 'fuera el auto-avance a 1,4 s al acertar');
  assert.ok(player.includes('ciclos 13+21'), 'acierto y fallo avanzan con tu toque');
});

test('comprensión suave acertada espera tu toque (ciclo 22 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(!player.includes('later(() => stepSoft(qi + 1), 1300)'), 'fuera el auto-avance a 1,3 s');
  assert.ok(player.includes('Entendido · seguir a hablar'), 'última lleva a hablar con tu toque');
});

test('andamio acertado espera tu toque (ciclo 23 bucle curso): hueco, ordenar y oído', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(!player.includes('later(() => variant ? stepVariant() : stepDecide(), 1600)'), 'hueco sin auto-avance');
  assert.ok(!player.includes('later(() => stepDecide(), 1600)'), 'ordenar sin auto-avance');
  assert.ok(!player.includes('later(() => stepDecide(), 1500)'), 'oído sin auto-avance');
  assert.equal((player.match(/ciclo 23:/g) || []).length, 3, 'los 3 andamios esperan tu toque');
});

test('examen reanudado sigue en tu pregunta tras recargar (ciclo 24 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('qi: examQi'), 'la pregunta viaja en la clave de reanudación');
  assert.ok(player.includes('let examQi = readResumeQi()'), 'al volver se restaura la pregunta');
  assert.ok(player.includes('examQi = 0; narrator.unlock()'), 'empezar desde el principio reinicia el examen');
});

test('habla sin callejón si hoy no puedes hablar en voz alta (ciclo 25 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('Hoy no puedo hablar en voz alta'), 'salida visible desde el inicio, sin provocar error de micrófono');
  assert.ok(player.includes('gm30-quiet-rescue'), 'botón de rescate discreto');
  assert.ok(player.includes('Sin culpa: la frase quedó en tu repaso prioritario'), 'la frase no se regala: vuelve en repaso');
});

test('racha rota no es tu primer día (ciclo 26 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('Tu historia sigue ahí: hoy sumas un día más, sin presión'), 'veterano sin mensaje falso ni culpa');
  assert.ok(ui.includes('readActivity(localStorage).length>0'), 'distingue nuevo de veterano por su historia');
});

test('episodio de hoy con miniatura propia del día (ciclo 27 bucle curso): armonía home = mapa', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes("'./assets/ganar-mas-espacio/thumb-dia-'+day+'.webp'"), 'home usa la miniatura propia del día');
  assert.ok(!ui.includes('escena-semana-'), 'fuera la imagen compartida de semana');
});

test('decide: el reloj espera a que leas (ciclo 28 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('Ya leí la pregunta · empieza el reloj'), 'puerta de lectura antes del reloj');
  assert.ok(player.includes('byIndex.forEach(b => { b.disabled = true; });'), 'opciones bloqueadas hasta empezar: no se responde sin reloj');
  assert.ok(player.includes('const startClock = () =>'), 'el temporizador nace con tu toque, no al pintar');
});

test('repaso pendiente a un toque desde el gancho (ciclo 29 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../site/academy/app.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('Hacer primero mi repaso de hoy'), 'botón directo en el gancho, sin salir a buscarlo');
  assert.ok(player.includes('onReview(due[0].day)'), 'abre el primer repaso vencido');
  assert.equal((app.match(/onReview:\(n\)=>openGanarMasDay\(n,'review'\)/g) || []).length, 2, 'cableado en los dos montajes del reproductor');
});

test('perfil: guardar nunca en silencio ni con país ajeno (ciclo 30 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('Escribe tu nombre para guardar'), 'sin nombre avisa, no solo focus');
  assert.ok(ui.includes('no te pondremos un país que no es el tuyo'), 'sin país avisa');
  assert.ok(!ui.includes("country:country||'the Dominican Republic'"), 'fuera el país por defecto ajeno');
});

test('escena incompleta dice qué falta (ciclo 31 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('frases por oír: toca Reproducir la escena'), 'al entrar explica el avance bloqueado');
  assert.ok(player.includes('toca Seguir la escena, o Oír / Lento en la que falta'), 'al pausar dice cuántas faltan y cómo seguir');
  assert.ok(player.includes('Escena completa oída: ya puedes desarmarla'), 'al completar confirma');
});

test('examen: el segundo fallo en la misma pregunta ayuda de verdad (ciclo 32 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('let examFails = {}'), 'fallos por pregunta sobreviven al rescate');
  assert.ok(player.includes('examFails[qi] >= 2'), 'escalada al segundo fallo');
  assert.ok(player.includes('sin girar en círculo: la respuesta correcta es'), 'nombra la respuesta, no repite el bucle ciego');
});

test('día bloqueado tocado explica cuándo se abre (ciclo 33 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(!ui.includes('row.disabled=locked'), 'mapa: el candado ya no es un botón muerto');
  assert.ok(!ui.includes('node.disabled=d>cur'), 'home: el nodo bloqueado tampoco calla');
  assert.equal((ui.match(/se abre al terminar el Día/g) || []).length, 2, 'mapa y home explican qué terminar para abrirlo');
  assert.ok(ui.includes("setAttribute('aria-disabled','true')"), 'sigue bloqueado para lectores de pantalla, sin desbloquear nada');
});

test('paso 2 pro: la grabación se para sola (ciclo 34 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('se para sola a los 20 segundos'), 'aviso visible mientras graba');
  assert.ok(ui.includes("recTimer=setTimeout(()=>{if(recorder&&recorder.state==='recording')recorder.stop()},20000)"), 'auto-parada a los 20 s, micrófono nunca abierto sin límite');
  assert.ok(ui.includes('clearTimeout(recTimer)'), 'parar a mano limpia el temporizador');
});

test('completar sin hablar no inventa puntaje de voz (ciclo 35 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(!player.includes('voice: plan.days[d.n]?.voice || VOICE_PASS'), 'fuera el 70/100 inventado al completar');
  assert.ok(player.includes('sin hablar no se inventa puntaje de voz'), 'solo queda el puntaje real de showScore');
  assert.ok(player.includes('done: true };'), 'el día sigue completándose igual');
});

test('seguir la lección apaga el micrófono de Paso 2 (ciclo 36 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('seguir la lección apaga el micrófono'), 'salir de Paso 2 nunca deja el mic abierto');
  assert.ok(!ui.includes("btn(undefined,onContinue,'gme-continue')"), 'fuera el seguir sin parar grabación');
});

test('Repaso sin vencidos lo dice, no calla (ciclo 37 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('Sin repasos vencidos hoy'), 'aviso visible al tocar Repaso sin vencidos');
  assert.ok(ui.includes('Repaso sin vencidos lo dice, no calla'), 'marcador ciclo 37');
});

test('micrófono tras terminar el curso no muere (ciclo 38 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(!ui.includes('mic.disabled=cur>30'), 'fuera el micrófono muerto al graduarse');
  assert.ok(ui.includes('repasar tu conversación final del Día 30'), 'al terminar abre el Día 30 hablando');
});

test('graduado no va por el día 31 (ciclo 39 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('Ruta completada: ya son tuyas'), 'al terminar dice ruta completada');
  assert.ok(ui.includes('graduado no va por el día 31'), 'marcador ciclo 39');
});

test('grabadora que no arranca no finge grabar (ciclo 40 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('grabadora que no arranca no finge grabar'), 'marcador ciclo 40');
  assert.ok(player.includes('Tu equipo no pudo grabar ahora'), 'aviso visible, sin callejón');
});

test('repaso hecho no dice continuar mañana (ciclo 41 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('Repaso hecho · Volver a la ruta'), 'salida del repaso bien rotulada');
  assert.ok(player.includes('repaso hecho no dice continuar mañana'), 'marcador ciclo 41');
});

test('aviso de candado visible donde tocas en el mapa (ciclo 42 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('aviso de candado visible donde tocas'), 'marcador ciclo 42');
  assert.ok(ui.includes("lockNote.scrollIntoView({behavior:'smooth',block:'center'})"), 'el aviso baja hasta tus ojos al tocar el candado');
});

test('paso 2: si la grabadora falla, el micrófono se apaga (ciclo 43 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('si la grabadora falla en Paso 2, el micrófono se apaga'), 'marcador ciclo 43');
  assert.ok(ui.includes('Tu micrófono quedó apagado'), 'aviso honesto con salida, sin culpar solo al permiso');
  assert.ok(!ui.includes('No pude usar el micrófono. Permítelo'), 'fuera el mensaje que dejaba el stream abierto');
});

test('repaso prioritario va primero (ciclo 44 bucle curso)', () => {
  const plan = { cards: [
    { day: 2, due: 3, done: false },
    { day: 5, due: 6, done: false, priority: true },
    { day: 1, due: 2, done: true, priority: true },
    { day: 9, due: 20, done: false, priority: true },
  ] };
  assert.deepEqual(dueCards(plan, 6).map(c => c.day), [5, 2], 'la frase fallada hablando abre el repaso; hechas y futuras fuera');
});

test('salir de Paso 2 grabando apaga el micrófono (ciclo 45 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('salir de Paso 2 grabando apaga el micrófono'), 'marcador ciclo 45');
  assert.ok(!ui.includes("btn(undefined,onExit,'gme-menu')"), 'fuera la salida que dejaba el mic abierto');
});

test('Repaso sin vencidos en el mapa también lo dice (ciclo 46 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('Repaso sin vencidos en el mapa también lo dice'), 'marcador ciclo 46');
  assert.ok(!ui.includes("scrollToId(due?'gme-repaso':'gme-ruta')"), 'fuera el toque Repaso mudo en el mapa');
});

test('doble toque en Grabar mi voz no abre dos micrófonos (ciclo 47 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('doble toque en Grabar no abre dos micrófonos'), 'marcador ciclo 47');
  assert.ok(player.includes('if (starting) return; starting = true;'), 'guarda de arranque mientras pide permiso');
  assert.ok((player.match(/starting = false/g) || []).length >= 3, 'la guarda se libera al grabar y en ambos fallos');
});

test('doble toque en Grabar de Paso 2 no abre dos micrófonos (ciclo 48 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('doble toque en Paso 2 no abre dos micrófonos'), 'marcador ciclo 48');
  assert.ok(ui.includes('if(starting)return;starting=true;'), 'guarda de arranque mientras pide permiso en Paso 2');
  assert.ok((ui.match(/starting=false/g) || []).length >= 2, 'la guarda se libera al grabar y al fallar');
});

test('la auto-parada de 15 s no corta tu segunda grabación (ciclo 49 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('la auto-parada de 15 s no corta tu segunda grabación'), 'marcador ciclo 49');
  assert.ok(player.includes('recToken === myToken'), 'la auto-parada solo actúa sobre su propia grabación');
});

test('salir mientras pide permiso no abre el micrófono después (ciclo 50 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('salir mientras pide permiso no abre el micrófono después'), 'marcador ciclo 50');
  assert.ok(player.includes('if (disposed) { stream?.getTracks?.().forEach(t => t.stop());'), 'si ya saliste, las pistas se paran y no se graba');
});

test('salir de Paso 2 mientras pide permiso no abre el micrófono después (ciclo 51 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('salir de Paso 2 mientras pide permiso no abre el micrófono después'), 'marcador ciclo 51');
  assert.ok(ui.includes('if(gone){stream?.getTracks().forEach(t=>t.stop());'), 'si ya saliste, las pistas se paran y no se graba');
  assert.ok((ui.match(/gone=true/g) || []).length >= 2, 'salir y seguir marcan gone');
});

test('silenciar en Paso 2 silencia de verdad (ciclo 52 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('silenciar en Paso 2 silencia de verdad'), 'marcador ciclo 52');
  assert.ok((ui.match(/if\(voiceOn\)gmeSpeak/g) || []).length >= 3, 'Escuchar, Más lento y Por partes respetan el silencio');
});

test('salir o seguir de Paso 2 apaga la voz que suena (ciclo 53 bucle curso)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('salir o seguir de Paso 2 apaga la voz que suena'), 'marcador ciclo 53');
  assert.ok((ui.match(/gone=true;stopPlayback\(\)/g) || []).length >= 2, 'salir y seguir cancelan la voz');
});

test('mejora 1/50: gancho con la frase que salva tapada con «?» (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 1/50 enganche'), 'marcador mejora 1');
  assert.ok(player.includes('gm-hook-masked') && player.includes('Destapar mi frase y oírla'), 'frase tapada y destape a un toque');
  assert.ok(player.includes("'Necesitas decir: ' + pes"), 'lo que necesitas decir se lee en español, nada se quita');
  assert.ok(css.includes('.gm-hook-mystery') && css.includes('.gm-hook-reveal'), 'estilo del misterio en premium');
});

test('mejora 2/50: Escuchar gigante con onda animada al sonar (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 2/50 enganche'), 'marcador mejora 2');
  assert.ok(player.includes('gm-listen-giant') && player.includes('gm-listen-wave'), 'botón gigante con onda');
  assert.ok(player.includes("classList.add('is-sounding')") && player.includes('.finally('), 'la onda baila mientras suena de verdad y para al terminar');
  assert.ok(css.includes('.gm-listen-giant{min-height:64px') || css.includes('min-height:64px'), 'gigante de verdad');
});

test('mejora 3/50: Kelffren saluda por tu nombre con la misión de hoy (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 3/50 enganche'), 'marcador mejora 3');
  assert.ok(player.includes("tu misión de hoy: "), 'misión en una línea');
  assert.ok(player.includes("plan.profile?.name"), 'saluda por tu nombre si hay perfil');
});

test('mejora 4/50: barra viva «solo unos minutos» que se llena con tu avance (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 4/50 enganche'), 'marcador mejora 4');
  assert.ok(player.includes('gm-livebar-fill') && player.includes('Solo unos minutos y sales hablando'), 'promesa breve visible');
  assert.ok(player.includes('liveFill.style.width'), 'la barra se llena con el avance real por pasos');
  assert.ok(css.includes('.gm-livebar-fill'), 'estilo barra viva');
});

test('mejora 5/50: primera victoria en el gancho tocando tu frase (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 5/50 enganche'), 'marcador mejora 5');
  assert.ok(player.includes('Tu primera victoria de hoy') && player.includes('¡Primera victoria!'), 'victoria inmediata visible');
  assert.ok(player.includes('Sin castigo: toca la que destapaste'), 'fallar no castiga');
});

test('mejora 6/50: elección A/B que adapta el ejemplo (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 6/50 enganche'), 'marcador mejora 6');
  assert.ok(player.includes('¿Qué te pasa hoy?') && player.includes('Me congelo al hablar'), 'elección visible al abrir');
  assert.ok(player.includes('adapto tu ejemplo'), 'Kelffren adapta el ejemplo a tu caso');
});

test('mejora 7/50: vista previa del premio al abrir (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 7/50 enganche'), 'marcador mejora 7');
  assert.ok(player.includes('Al salir podrás decir'), 'premio visible antes de empezar');
  assert.ok(player.includes('d.phrases.length') && player.includes('d.xp'), 'frases y XP reales del día');
});

test('mejora 8/50: seguir donde ibas en un toque desde portada (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes('mejora 8/50 enganche'), 'marcador mejora 8');
  assert.ok(ui.includes('Seguir donde ibas · paso '), 'punto exacto en el botón de portada');
  assert.ok(ui.includes('kelo-ganar-mas-resume-v1'), 'lee la reanudación real, sin tocar progreso');
});

test('mejora 9/50: cuenta atrás suave con latido visual sin castigo (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 9/50 enganche'), 'marcador mejora 9');
  assert.ok(player.includes('sin castigo: si se acaba, te explico y sigues'), 'sin castigo dicho en pantalla');
  assert.ok(player.includes("classList.toggle('is-heartbeat'"), 'latido en los últimos segundos');
  assert.ok(css.includes('@keyframes gm-heartbeat'), 'animación de latido');
});

test('mejora 10/50: destellos dorados en cada acierto (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 10/50 enganche'), 'marcador mejora 10');
  assert.ok((player.match(/sparkleBurst\(\)/g) || []).length >= 3, 'destellos en primera victoria, Comprueba y Decide');
  assert.ok(css.includes('@keyframes gm-sparkle-fly'), 'animación de destellos');
});

test('mejora 11/50: combo de aciertos con multiplicador XP visible (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 11/50 enganche'), 'marcador mejora 11');
  assert.ok(player.includes("comboChip.textContent = 'COMBO ×'"), 'chip combo con multiplicador');
  assert.ok(player.includes('Math.min(combo, 5)'), 'multiplicador con techo ×5');
  assert.ok(player.includes("if (kind === 'fallo') resetCombo()"), 'fallo apaga combo sin culpa');
  assert.ok(css.includes('@keyframes gm-combo-pop'), 'animación pop del combo');
});

test('mejora 12/50: Kelffren avanza sobre la barra de progreso (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 12/50 enganche'), 'marcador mejora 12');
  assert.ok(player.includes('gm-livebar-kf'), 'marcador Kelffren en la barra');
  assert.ok(player.includes("liveKf.style.left = 'calc(' + pct"), 'Kelffren se mueve con el avance');
  assert.ok(css.includes('.gm-livebar-kf{'), 'estilo del marcador');
});

test('mejora 13/50: reacción distinta al acertar, fallar y completar (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 13/50 enganche'), 'marcador mejora 13');
  assert.ok(player.includes("reactFx('completa')"), 'reacción al completar episodio');
  assert.ok(player.includes('REACT_TXT'), 'textos de reacción por tipo');
  assert.ok(css.includes('@keyframes gm-kf-bounce') && css.includes('@keyframes gm-kf-tilt'), 'animaciones distintas acierto/fallo');
});

test('mejora 14/50: piezas de la frase vuelan a su sitio (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 14/50 enganche'), 'marcador mejora 14');
  assert.ok(player.includes('gm30-built-fly'), 'última pieza vuela');
  assert.ok(css.includes('@keyframes gm30-fly-in'), 'animación de vuelo');
});

test('mejora 15/50: karaoke palabra iluminada al ritmo de la voz (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 15/50 enganche'), 'marcador mejora 15');
  assert.ok(player.includes('gm-karaoke-word'), 'palabras del subtítulo como piezas karaoke');
  assert.ok(player.includes('karaokeToken'), 'karaoke anterior se cancela al cambiar de frase');
  assert.ok(css.includes('.gm-karaoke-word.is-on'), 'palabra encendida en oro');
});

test('mejora 16/50: tu onda contra la onda nativa (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 16/50 enganche'), 'marcador mejora 16');
  assert.ok(player.includes('Tu voz contra la nativa'), 'comparación visible tras grabar');
  assert.ok(player.includes('liveSamples.slice'), 'tu onda sale de tu grabación real');
  assert.ok(css.includes('.gm-wave-bars.is-mine'), 'onda propia en verde, nativa en oro');
});

test('mejora 17/50: «Dilo como él» con nota de parecido amable (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 17/50 enganche'), 'marcador mejora 17');
  assert.ok(player.includes('parecido con el modelo: '), 'nota de parecido visible');
  assert.ok(player.includes('if (res.validVoice)'), 'sin voz no se inventa parecido');
  assert.ok(css.includes('.gm-imita-fill{'), 'barra de parecido que se llena');
});

test('mejora 18/50: Decide con consecuencia visible en el personaje (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 18/50 enganche'), 'marcador mejora 18');
  assert.ok(player.includes("stage.dataset.conseq = ok ? 'ok' : 'fail'"), 'consecuencia en el escenario');
  assert.ok(player.includes('tu frase movió la escena'), 'letrero de consecuencia');
  assert.ok(css.includes('@keyframes gm-char-cheer') && css.includes('@keyframes gm-char-shrink'), 'personaje salta o se encoge');
});

test('mejora 19/50: cliffhanger a mitad de lección (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 19/50 enganche'), 'marcador mejora 19');
  assert.ok(player.includes('te va a sorprender'), 'deuda abierta hacia Decide');
  assert.ok(player.includes('gm-cliff-mid-masked'), 'respuesta tapada hasta decidir');
  assert.ok(css.includes('.gm-cliff-mid{'), 'tarjeta cliffhanger');
});

test('mejora 20/50: pregunta relámpago sorpresa de 5 s con XP extra (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 20/50 enganche'), 'marcador mejora 20');
  assert.ok(player.includes('Relámpago sorpresa · 5 segundos'), 'relámpago visible');
  assert.ok(player.includes('Se acabó el relámpago'), 'timeout amable sin castigo');
  assert.ok(css.includes('@keyframes gm-flash-drain'), 'barra de 5 s que se vacía');
});

test('mejora 21/50: cofre de frase secreta por lección perfecta (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 21/50 enganche'), 'marcador mejora 21');
  assert.ok(player.includes('Cofre de frase secreta · lección perfecta'), 'cofre visible al completar');
  assert.ok(player.includes('sessionFails === 0'), 'solo se abre sin fallos de sesión');
  assert.ok(player.includes('sin culpa'), 'cerrado sin culpa');
  assert.ok(css.includes('@keyframes gm-chest-pulse'), 'cofre que late');
});

test('mejora 22/50: errores que enseñan con humor (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 22/50 enganche'), 'marcador mejora 22');
  assert.ok(player.includes('Kelffren actúa el malentendido'), 'Kelffren actúa el lío');
  assert.ok((player.match(/fb\.append\(humorEl\(\)\)/g) || []).length >= 3, 'humor en Comprueba, hueco y oído');
  assert.ok(css.includes('.gm-humor{'), 'tarjeta de humor');
});

test('mejora 23/50: modo «sin mirar» tapa la frase poco a poco (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 23/50 enganche'), 'marcador mejora 23');
  assert.ok(player.includes('Sin mirar: tápame la frase poco a poco'), 'botón sin mirar visible');
  assert.ok(player.includes('¡Toda tapada! Dila de memoria'), 'meta de memoria celebrada');
  assert.ok(css.includes('.gm-blind-word.is-hidden'), 'palabra tapada en oro');
});

test('mejora 24/50: ritmo suave en práctica que baja cuando hablas (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 24/50 enganche'), 'marcador mejora 24');
  assert.ok(player.includes('setPracticeRhythm(stepIdx === IX.scaffold)'), 'pulso solo en Practica');
  assert.ok(player.includes('duckAmbience(true)') && player.includes('duckAmbience(false)'), 'baja al grabar y vuelve');
  assert.ok(player.includes('Ritmo suave de práctica'), 'chip visible del ritmo');
  assert.ok(css.includes('@keyframes gm-rhythm-pulse'), 'nota que late al ritmo');
});

test('mejora 25/50: celebración de mitad de camino con confeti (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 25/50 enganche'), 'marcador mejora 25');
  assert.ok(player.includes('¡Mitad del episodio!'), 'letrero de mitad visible');
  assert.ok(player.includes('halfCelebrated'), 'una sola vez por sesión');
  assert.ok(player.includes('celebrate(card, { pieces: 30 })'), 'confeti oficial a mitad');
  assert.ok(css.includes('.gm-half{'), 'banda dorada de mitad');
});

test('mejora 26/50: pantalla final con tu mejor frase grabada (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 26/50 enganche'), 'marcador mejora 26');
  assert.ok(player.includes('bestTake = { url, score: pct, phrase: target }'), 'guarda la mejor toma');
  assert.ok(player.includes('Tu mejor frase de hoy'), 'titular visible al final');
  assert.ok(player.includes('Compartir mi frase'), 'botón compartir');
  assert.ok(player.includes('nunca tu grabación'), 'privacidad: la voz no se comparte');
  assert.ok(css.includes('.gm-best{'), 'tarjeta dorada de mejor frase');
});

test('mejora 27/50: una más y desbloqueas, premio tapado a medias (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 27/50 enganche'), 'mejora 27/50 enganche');
  assert.ok(player.includes('Una más y desbloqueas'), 'Una más y desbloqueas');
  assert.ok(css.includes('.gm-unlock{'), '.gm-unlock{');
});

test('mejora 28/50: resumen de poder: hoy ya puedes decir (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 28/50 enganche'), 'mejora 28/50 enganche');
  assert.ok(player.includes('Hoy ya puedes decir'), 'Hoy ya puedes decir');
  assert.ok(css.includes('.gm-power{'), '.gm-power{');
});

test('mejora 29/50: XP contando con monedas doradas (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 29/50 enganche'), 'mejora 29/50 enganche');
  assert.ok(player.includes('gm-coins'), 'gm-coins');
  assert.ok(css.includes('@keyframes gm-coin-drop'), '@keyframes gm-coin-drop');
});

test('mejora 30/50: nivel y título que sube con insignia (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 30/50 enganche'), 'mejora 30/50 enganche');
  assert.ok(player.includes('Vecino del Bronx'), 'Vecino del Bronx');
  assert.ok(css.includes('.gm-level{'), '.gm-level{');
});

test('mejora 31/50: deuda abierta: mañana se oye 2 segundos y se corta (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 31/50 enganche'), 'mejora 31/50 enganche');
  assert.ok(player.includes('Escucha 2 segundos de mañana'), 'Escucha 2 segundos de mañana');
  assert.ok(css.includes('.gm-debt{'), '.gm-debt{');
});

test('mejora 32/50: seguir ahora con el problema de la siguiente escena (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 32/50 enganche'), 'mejora 32/50 enganche');
  assert.ok(player.includes('SIGUIENTE ESCENA'), 'SIGUIENTE ESCENA');
  assert.ok(css.includes('.gm-nextscene{'), '.gm-nextscene{');
});

test('mejora 33/50: racha con llama que crece, sin culpa (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 33/50 enganche'), 'mejora 33/50 enganche');
  assert.ok(player.includes('sin culpa'), 'sin culpa');
  assert.ok(css.includes('@keyframes gm-flame'), '@keyframes gm-flame');
});

test('mejora 34/50: meta diaria elegida por ti con anillo que se cierra (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 34/50 enganche'), 'mejora 34/50 enganche');
  assert.ok(player.includes('Tu meta de hoy, elegida por ti'), 'Tu meta de hoy, elegida por ti');
  assert.ok(css.includes('.gm-goal-ring{'), '.gm-goal-ring{');
});

test('mejora 35/50: tu yo de mañana con la hora que elegiste (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 35/50 enganche'), 'mejora 35/50 enganche');
  assert.ok(player.includes('Tu yo de mañana'), 'Tu yo de mañana');
  assert.ok(css.includes('.gm-tomorrow{'), '.gm-tomorrow{');
});

test('mejora 36/50: mapa Tu ruta en oro hasta tu día, resto en penumbra (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('mejora 36/50 enganche'), 'mejora 36/50 enganche');
  assert.ok(ui.includes('Tu camino en oro'), 'Tu camino en oro');
  assert.ok(css.includes('.gm-gold-path{'), '.gm-gold-path{');
});

test('mejora 37/50: cofre semanal al completar 5 días, frase de la calle (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('mejora 37/50 enganche'), 'mejora 37/50 enganche');
  assert.ok(ui.includes('Cofre semanal'), 'Cofre semanal');
  assert.ok(css.includes('.gm-weekchest{'), '.gm-weekchest{');
});

test('mejora 38/50: tarjetas de repaso memoria con volteo y sonido (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('mejora 38/50 enganche'), 'mejora 38/50 enganche');
  assert.ok(ui.includes('Memoria de hoy'), 'Memoria de hoy');
  assert.ok(css.includes('.gm-mem-card.is-flipped'), '.gm-mem-card.is-flipped');
});

test('mejora 39/50: duelo contra tu yo de ayer, tu tiempo a batir (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('mejora 39/50 enganche'), 'mejora 39/50 enganche');
  assert.ok(ui.includes('Duelo contra tu yo de ayer'), 'Duelo contra tu yo de ayer');
  assert.ok(css.includes('.gm-duel{'), '.gm-duel{');
});

test('mejora 40/50: liga semanal sana contra tu propio récord (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('mejora 40/50 enganche'), 'mejora 40/50 enganche');
  assert.ok(ui.includes('Liga semanal'), 'Liga semanal');
  assert.ok(css.includes('.gm-league{'), '.gm-league{');
});

test('mejora 41/50: frase del día en portada con Escuchar, cambia cada día (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('mejora 41/50 enganche'), 'mejora 41/50 enganche');
  assert.ok(ui.includes('Escuchar la de hoy'), 'Escuchar la de hoy');
  assert.ok(css.includes('.gm-daily{'), '.gm-daily{');
});

test('mejora 42/50: álbum de escenas completadas, colección que se llena (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('mejora 42/50 enganche'), 'mejora 42/50 enganche');
  assert.ok(ui.includes('Tu álbum de escenas'), 'Tu álbum de escenas');
  assert.ok(css.includes('.gm-album-grid{'), '.gm-album-grid{');
});

test('mejora 43/50: insignias por hitos reales, primera llamada y primer jefe (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('mejora 43/50 enganche'), 'mejora 43/50 enganche');
  assert.ok(ui.includes('Primera llamada'), 'Primera llamada');
  assert.ok(css.includes('.gm-badge.is-got{'), '.gm-badge.is-got{');
});

test('mejora 44/50: árbol de palabras, cada rama en oro (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('mejora 44/50 enganche'), 'mejora 44/50 enganche');
  assert.ok(ui.includes('Tu árbol de palabras'), 'Tu árbol de palabras');
  assert.ok(css.includes('.gm-tree-leaf.is-gold{'), '.gm-tree-leaf.is-gold{');
});

test('mejora 45/50: recordatorio a tu hora con la frase tapada (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('mejora 45/50 enganche'), 'mejora 45/50 enganche');
  assert.ok(ui.includes('¿Te acuerdas? Destapar y escuchar'), '¿Te acuerdas? Destapar y escuchar');
  assert.ok(css.includes('.gm-remind{'), '.gm-remind{');
});

test('mejora 46/50: ambiente sonoro real por escena bajo la voz (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 46/50 enganche'), 'mejora 46/50 enganche');
  assert.ok(player.includes('Ambiente: la clínica'), 'Ambiente: la clínica');
  assert.ok(css.includes('.gm-amb-chip{'), '.gm-amb-chip{');
});

test('mejora 47/50: Kelffren mira hacia tu toque y parpadea (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 47/50 enganche'), 'mejora 47/50 enganche');
  assert.ok(player.includes('--kf-look'), '--kf-look');
  assert.ok(css.includes('.gm-kf--blink .gm-kf-lid{'), '.gm-kf--blink .gm-kf-lid{');
});

test('mejora 48/50: zoom suave hacia el personaje que habla (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 48/50 enganche'), 'mejora 48/50 enganche');
  assert.ok(css.includes('.gm-stage[data-speaker="otro"] .gm-fig--char{transform:scale(1.16)'), 'zoom al que habla');
});

test('mejora 49/50: vibración corta al acertar y al completar (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 49/50 enganche'), 'mejora 49/50 enganche');
  assert.ok(player.includes("pulseFx('completa')"), "pulseFx('completa')");
  assert.ok(css.includes('.gm-buzz{'), '.gm-buzz{');
});

test('mejora 50/50: final de semana cinematográfico con tu voz (enganche)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('mejora 50/50 enganche'), 'mejora 50/50 enganche');
  assert.ok(player.includes('Tu semana en cine'), 'Tu semana en cine');
  assert.ok(css.includes('.gm-weekfilm-strip{'), '.gm-weekfilm-strip{');
});

test('ciclo 54: certificado de protagonista al cerrar el Día 30 (secuencia)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('ciclo 54 enganche'), 'ciclo 54 enganche');
  assert.ok(player.includes('CERTIFICADO DE PROTAGONISTA'), 'CERTIFICADO DE PROTAGONISTA');
  assert.ok(css.includes('.gm-cert{'), '.gm-cert{');
});

test('ciclo 55: frase de bolsillo de hoy para usar en la calle (secuencia)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('ciclo 55 enganche'), 'ciclo 55 enganche');
  assert.ok(ui.includes('FRASE DE BOLSILLO DE HOY'), 'FRASE DE BOLSILLO DE HOY');
  assert.ok(ui.includes('La usé hoy en la calle'), 'La usé hoy en la calle');
  assert.ok(css.includes('.gm-pocket{'), '.gm-pocket{');
});

test('ciclo 56: voces que suenan, clip de la casa primero y sin cancel mudo (secuencia)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  const audio = readFileSync(new URL('../site/academy/ganar-mas-audio.mjs', import.meta.url), 'utf8');
  for (const src of [ui,player]) assert.ok(src.includes('courseVoice('), 'Paso 2 y práctica comparten la reproducción');
  assert.ok(audio.includes('clipFor(text, lang) || getSpeechUrl('), 'clip de la casa antes que TTS');
  assert.ok(audio.includes('cancelledAt + 90') && audio.includes('setTimeout(go, wait)'), 'sin cancel justo antes de speak');
  assert.ok(audio.includes('Tu teléfono no dio voz'), 'aviso visible si no hay voz');
  assert.ok(css.includes('.gm-voice-note{'), '.gm-voice-note{');
});

test('ciclo 57: entrada KeloLingo, la frase suena sola al entrar al Paso 2 (secuencia)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('ciclo 57 enganche'), 'ciclo 57 enganche');
  assert.ok(ui.includes('Escúchala: suena sola al entrar'), 'chip visible de entrada');
  assert.ok(ui.includes('voiceOn&&page.isConnected'), 'no suena si silencias o sales');
  assert.ok(css.includes('.gm-autoplay-chip{'), '.gm-autoplay-chip{');
});


test('WOW 1/100 escena viva: personajes parpadean 2-4 s', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 1/100'), 'WOW 1 presente');
  assert.ok(player.includes('2000 + Math.random() * 2000'), 'ritmo 2-4 s');
  assert.ok(css.includes('.gm-fig--blink .gm-lid{'), 'parpado visible');
});

test('WOW 2/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 2/100'), "WOW 2 player.includes('WOW 2/100')");
  assert.ok(player.includes("classList.toggle('gm-talking'"), 'WOW 2 player.includes("classList.toggle(\'gm-ta');
  assert.ok(css.includes('@keyframes gm-lip'), "WOW 2 css.includes('@keyframes gm-lip')");
});

test('WOW 3/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 3/100'), "WOW 3 player.includes('WOW 3/100')");
  assert.ok(player.includes('gm-look-left'), "WOW 3 player.includes('gm-look-left')");
  assert.ok(css.includes('.gm-fig.gm-look-right .gm-fig-art{'), "WOW 3 css.includes('.gm-fig.gm-look-right .gm-");
});

test('WOW 4/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 4/100'), "WOW 4 player.includes('WOW 4/100')");
  assert.ok(player.includes('1568, 2093'), "WOW 4 player.includes('1568, 2093')");
  assert.ok(css.includes('@keyframes gm-bell-swing'), "WOW 4 css.includes('@keyframes gm-bell-swing')");
});

test('WOW 5/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 5/100'), "WOW 5 player.includes('WOW 5/100')");
  assert.ok(player.includes('gm-door-light--open'), "WOW 5 player.includes('gm-door-light--open')");
  assert.ok(css.includes('.gm-door-light--open{'), "WOW 5 css.includes('.gm-door-light--open{')");
});

test('WOW 7/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 7/100'), "WOW 7 player.includes('WOW 7/100')");
  assert.ok(player.includes('gm-parallax-touch'), "WOW 7 player.includes('gm-parallax-touch')");
  assert.ok(css.includes('.gm-stage-bg.gm-parallax-touch{'), "WOW 7 css.includes('.gm-stage-bg.gm-parallax-t");
});

test('WOW 8/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 8/100'), "WOW 8 player.includes('WOW 8/100')");
  assert.ok(player.includes('the counter'), "WOW 8 player.includes('the counter')");
  assert.ok(css.includes('.gm-obj--open{'), "WOW 8 css.includes('.gm-obj--open{')");
});

test('WOW 9/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 9/100'), "WOW 9 player.includes('WOW 9/100')");
  assert.ok(player.includes('gm-kf--alive'), "WOW 9 player.includes('gm-kf--alive')");
  assert.ok(css.includes('@keyframes gm-kf-breath'), "WOW 9 css.includes('@keyframes gm-kf-breath')");
});

test('WOW 10/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 10/100'), "WOW 10 player.includes('WOW 10/100')");
  assert.ok(player.includes('gm-kf--pointing'), "WOW 10 player.includes('gm-kf--pointing')");
  assert.ok(css.includes('.gm-kf--pointing .gm-kf-point{'), "WOW 10 css.includes('.gm-kf--pointing .gm-kf-po");
});

test('WOW 11/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 11/100'), "WOW 11 player.includes('WOW 11/100')");
  assert.ok(player.includes('gm-pushin'), "WOW 11 player.includes('gm-pushin')");
  assert.ok(css.includes('@keyframes gm-pushin'), "WOW 11 css.includes('@keyframes gm-pushin')");
});

test('WOW 12/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 12/100'), "WOW 12 player.includes('WOW 12/100')");
  assert.ok(player.includes('gm-daylight--dusk'), "WOW 12 player.includes('gm-daylight--dusk')");
  assert.ok(css.includes('.gm-daylight--night{'), "WOW 12 css.includes('.gm-daylight--night{')");
});

test('WOW 13/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 13/100'), "WOW 13 player.includes('WOW 13/100')");
  assert.ok(player.includes('gm-dust'), "WOW 13 player.includes('gm-dust')");
  assert.ok(css.includes('@keyframes gm-dust-float'), "WOW 13 css.includes('@keyframes gm-dust-float')");
});

test('WOW 14/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 14/100'), "WOW 14 player.includes('WOW 14/100')");
  assert.ok(player.includes('gm-you-avatar'), "WOW 14 player.includes('gm-you-avatar')");
  assert.ok(css.includes('.gm-you-edit{'), "WOW 14 css.includes('.gm-you-edit{')");
});

test('WOW 15/100 escena viva (orden fundador 2026-12-15 22:59 ET)', async () => {
  const { readFileSync } = await import('node:fs');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
  assert.ok(player.includes('WOW 15/100'), "WOW 15 player.includes('WOW 15/100')");
  assert.ok(player.includes('gm-smile'), "WOW 15 player.includes('gm-smile')");
  assert.ok(css.includes('.gm-smile .gm-mouth{'), "WOW 15 css.includes('.gm-smile .gm-mouth{')");
});
