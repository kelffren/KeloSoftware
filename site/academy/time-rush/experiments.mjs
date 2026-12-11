// KELO Time Rush · Laboratorio de mecánicas adictivas (rediseño claridad 2026-12-11)
// ============================================================================
// Veredicto del fundador tras jugarlos: «estas no las entiendo, ¿qué sentido
// real tienen?» + «analiza las que son iguales y descártalas, las que son
// iguales fusiónalas, y que tengan sentido natural: ¿cómo va a leer que hace
// 20 de fuego si simplemente quieres responder rápido?».
// Regla nueva: velocidad primero, batalla natural. Sin números en tarjetas,
// sin iconos que exijan leyenda. Cada experimento tiene un VERBO distinto:
// construir la frase, escuchar y responder, vender al cliente, deslizar,
// aplastar en el tablero. Rompeguardia + Lee al Rival + Remontada Cargada +
// Estrategia se fusionaron en UNA Batalla Natural (strategy.mjs); Carga o
// Descarga vive dentro de Frase Remate como batería visible; Pregunta y
// Respuesta se fusionó en La Voz del Rival. Nada entra al PvP oficial.
// Todo toque suena en inglés. Primera jugada guiada con pulso 👉.
// ============================================================================
import { buildSpeakIndex, resolveSpeakText } from './combat.mjs?v=combat10';
import { strategyRng } from './strategy-engine.mjs?v=combat10';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[c]));

export const EXPERIMENTS = Object.freeze([
  { id: 'exp-batalla-natural', name: '🥊 Batalla Natural', family: 'Pelea',
    goal: 'Pelea de verdad: si se cubre, rompe su escudo; si carga, interrúmpelo.' },
  { id: 'exp-frase-remate', name: '🎯 Frase Remate', family: 'Construir',
    goal: 'Arma la frase en inglés y remata. La larga pega el doble.' },
  { id: 'exp-voz-rival', name: '🗣 La Voz del Rival', family: 'Escuchar',
    goal: 'Escúchalo en inglés y respóndele. Cada respuesta es un golpe.' },
  { id: 'exp-cliente', name: '🛍 El Cliente Difícil', family: 'Vender',
    goal: 'Vende en inglés antes de que se canse y se vaya.' },
  { id: 'exp-swipe', name: '📱 Swipe & Strike', family: 'Deslizar',
    goal: '¿Es verdad? Desliza. ¿Es trampa? Descártala. Sin parar.' },
  { id: 'exp-crush', name: '🍬 Time Crush Parejas', family: 'Aplastar',
    goal: 'Junta 3 fichas de la misma palabra y explótalas.' },
]);

const VOZ = [
  { say: 'Hey! Long time no see. How have you been?', opts: [
    ['I have been great, thanks! And you?', 2], ['The table is blue.', 0],
    ['Yesterday I buy a car.', 0], ['Yes, it is raining.', 0]] },
  { say: 'I just got a new job downtown!', opts: [
    ['Congratulations! When do you start?', 2], ['I am hungry too.', 0],
    ['The job is a sandwich.', 0], ['No, thank you.', 0]] },
  { say: 'Do you want to grab coffee later?', opts: [
    ['Sure! What time works for you?', 2], ['Coffee is a color.', 0],
    ['I am a coffee.', 0], ['Later is yesterday.', 0]] },
  { say: 'Sorry, I am running late. Traffic is crazy.', opts: [
    ['No worries, take your time.', 2], ['Traffic eats lunch.', 0],
    ['You are a car.', 0], ['Late is my name.', 0]] },
  { say: 'Can you help me move this weekend?', opts: [
    ['Of course. What time should I come?', 2], ['Moving is a fruit.', 0],
    ['Weekend is blue.', 0], ['I help yesterday.', 0]] },
  { say: 'This restaurant is amazing, right?', opts: [
    ['Yes! The food here is incredible.', 2], ['Restaurant is a verb.', 0],
    ['I am the menu.', 0], ['Amazing is a chair.', 0]] },
  { say: 'I think I left my keys at your place.', opts: [
    ['Let me check. I will text you.', 2], ['Keys are delicious.', 0],
    ['Your place is a key.', 0], ['Left is right.', 0]] },
  { say: 'We should travel together this summer.', opts: [
    ['I would love that! Where to?', 2], ['Summer is a shoe.', 0],
    ['Travel eats people.', 0], ['Together is a number.', 0]] },
];

const CLIENTES = [
  { name: 'Mrs. Johnson', face: '👵', turns: [
    { say: 'Hello, I need a gift for my grandson.', opts: [
      ['Of course! How old is he?', 1], ['Buy this. It is expensive.', 0],
      ['Grandson is a color.', 0], ['We are closed forever.', 0]] },
    { say: 'He is ten. He loves soccer.', opts: [
      ['We have great soccer shoes for kids.', 1], ['Soccer is a soup.', 0],
      ['Ten is too old.', 0], ['I do not like soccer.', 0]] },
    { say: 'How much are they?', opts: [
      ['They are forty dollars, on sale today.', 1], ['Money is a bird.', 0],
      ['Pay me everything.', 0], ['Price is secret.', 0]] },
  ] },
  { name: 'Mr. Lee', face: '🧔', turns: [
    { say: 'This is too expensive for me.', opts: [
      ['I understand. We have a cheaper option too.', 1], ['Then leave.', 0],
      ['Expensive is a dog.', 0], ['Pay double please.', 0]] },
    { say: 'Can you give me a discount?', opts: [
      ['Yes, ten percent off if you buy today.', 1], ['Discount is a river.', 0],
      ['No discounts ever, bye.', 0], ['I am the discount.', 0]] },
    { say: 'Okay, I will take it.', opts: [
      ['Great choice! Cash or card?', 1], ['Take what?', 0],
      ['Card is a fish.', 0], ['Come back never.', 0]] },
  ] },
  { name: 'Ana', face: '👩', turns: [
    { say: 'Excuse me, where are the perfumes?', opts: [
      ['Right this way, follow me please.', 1], ['Perfume is a mountain.', 0],
      ['Find them yourself.', 0], ['We sell cars only.', 0]] },
    { say: 'I want something sweet but not strong.', opts: [
      ['Try this one, it is light and sweet.', 1], ['Sweet is a truck.', 0],
      ['Strong is better, buy it.', 0], ['Smell the floor.', 0]] },
    { say: 'It smells amazing. I love it!', opts: [
      ['Wonderful! I will wrap it for you.', 1], ['Amazing is a potato.', 0],
      ['Love is expensive.', 0], ['Do not buy it.', 0]] },
  ] },
];

const HISTORIA = [
  { say: 'Hi! Are you new in the neighborhood?', opts: [
    ['Yes, I just moved here last week.', 1], ['Neighborhood is a soup.', 0],
    ['I am a house.', 0], ['New is yesterday.', 0]] },
  { say: 'Welcome! Do you need help with anything?', opts: [
    ['Thanks! Where is the nearest supermarket?', 1], ['Help is a color.', 0],
    ['I need a mountain.', 0], ['Anything is blue.', 0]] },
  { say: 'Two blocks down, next to the bank.', opts: [
    ['Perfect, thank you so much.', 1], ['Bank is a sandwich.', 0],
    ['Blocks are birds.', 0], ['Down is up.', 0]] },
  { say: 'By the way, I am Maria. What is your name?', opts: [
    ['Nice to meet you, Maria. I am Alex.', 1], ['Name is a chair.', 0],
    ['Maria is a verb.', 0], ['I am the street.', 0]] },
  { say: 'Do you like living here so far?', opts: [
    ['Yes, people are very friendly here.', 1], ['Living is a shoe.', 0],
    ['Friendly eats cars.', 0], ['Here is tomorrow.', 0]] },
  { say: 'We have a barbecue on Saturday. Want to come?', opts: [
    ['I would love to! What should I bring?', 1], ['Barbecue is a number.', 0],
    ['Saturday is a fish.', 0], ['Bring the sky.', 0]] },
  { say: 'Just bring yourself. It starts at five.', opts: [
    ['Great, see you at five then.', 1], ['Five is a dog.', 0],
    ['Myself is a table.', 0], ['Starts is blue.', 0]] },
  { say: 'See you Saturday, Alex!', opts: [
    ['See you then, Maria. Thanks again!', 1], ['Saturday eats lunch.', 0],
    ['Again is a river.', 0], ['You are a barbecue.', 0]] },
];


const norm = (s) => String(s ?? '').trim().toLowerCase();

export function mountExperiment(root, id, { corpus, isSoundEnabled, onEvent } = {}) {
  const meta = EXPERIMENTS.find((e) => e.id === id) ?? EXPERIMENTS[1];
  const index = buildSpeakIndex(corpus);
  // Palabras limpias: sin etiquetas idénticas EN=ES (base/base), sin texto
  // largo con paréntesis/barras que se corte en la tarjeta.
  const words = (corpus.words ?? []).filter((w) => w.en && w.es && w.audio
    && norm(w.en) !== norm(w.es) && w.en.length <= 12 && w.es.length <= 15
    && !/[()/]/.test(w.es) && !/[()/]/.test(w.en));
  const builds = (corpus.curated?.builds ?? []).filter((b) => b.en && b.es);
  const rng = strategyRng(Math.floor(Math.random() * 2 ** 31));
  const pick = (l) => l[Math.floor(rng() * l.length)];
  const shuffle = (l) => {
    const a = [...l];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const soundOn = () => !isSoundEnabled || isSoundEnabled();

  const S = {
    hp: 1000, rivalHp: 1000, combo: 0, energy: 0,
    patience: 100, sales: 0, turn: 0, done: false, guided: true,
    feedback: '', pop: 0,
  };
  let destroyed = false;
  let selected = null;
  let missions = [];
  let bank = [];
  let card = null;
  let grid = [];
  let crushWords = [];
  let since = performance.now();
  // Conversación fusionada: rival (VOZ) + vecina (HISTORIA), un solo juego.
  const CONVERSA = shuffle([...VOZ.map((t) => ({ ...t, who: 'Rival', face: '🥊' })),
    ...HISTORIA.map((t) => ({ ...t, who: 'Maria', face: '👩' }))]).slice(0, 10);

  function speak(text, lang) {
    if (!soundOn() || !text) return;
    const en = resolveSpeakText(index, text, lang) ?? text;
    const clip = index.enToClip.get(en.trim().toLowerCase());
    if (clip) {
      new Audio(new URL(`../../kelo-audio/${clip}`, import.meta.url).href)
        .play().catch(() => tts(en));
    } else tts(en);
  }
  function tts(text) {
    try {
      const synth = window.speechSynthesis; if (!synth) return;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.rate = 0.95;
      const en = (synth.getVoices() ?? []).filter((v) => /^en[-_]/i.test(v.lang));
      u.voice = en.find((v) => /premium|enhanced|natural|samantha/i.test(v.name)) || en[0] || null;
      synth.speak(u);
    } catch { /* sin voz */ }
  }

  function damage(amount, label) {
    const dmg = Math.min(S.rivalHp, Math.round(amount));
    S.rivalHp -= dmg; S.combo++; S.pop = dmg; S.guided = false;
    S.feedback = `💥 ${label}`;
    onEvent?.({ type: 'COMBAT_HIT', mechanic: id, damage: dmg, combo: S.combo });
    if (S.rivalHp <= 0) { S.done = true; S.feedback = '🏆 ¡KO! ¿Te emocionó? Revancha con ↻.'; }
    since = performance.now();
  }
  function miss(label) {
    S.combo = 0; S.pop = 0;
    S.feedback = `✖ ${label}`;
    if (id === 'exp-cliente') S.patience = Math.max(0, S.patience - 18);
  }

  // --- Frase Remate (con la carga dentro, visible como batería) -------------
  function comboMissions() {
    const short = builds.filter((b) => b.en.split(/\s+/).length <= 4);
    const long = builds.filter((b) => b.en.split(/\s+/).length >= 5);
    const mk = (b, kind) => ({ prompt: b.es, words: b.en.split(/\s+/), built: [], kind });
    missions = [mk(pick(short.length ? short : builds), 'short'),
      mk(pick(long.length ? long : builds), 'long')];
    rebuildBank();
  }
  function rebuildBank() {
    const needed = missions.flatMap((m) => m.words.slice(m.built.length));
    const extra = shuffle(builds.flatMap((b) => b.en.split(/\s+/)))
      .filter((w) => !needed.includes(w)).slice(0, Math.max(0, 12 - needed.length));
    bank = shuffle([...needed, ...extra]).map((text, i) => ({ uid: `w${i}`, text, used: false }));
  }
  function fraseHtml() {
    const guideWord = S.guided ? missions[0]?.words[0] : null;
    let guidedUsed = false;
    const full = S.energy >= 100;
    return `<div class="st-battery${full ? ' is-full' : ''}" aria-label="Energía del remate">
        <span>🔋</span><div class="st-battery-bar"><i style="width:${S.energy}%"></i></div>
        <b>${full ? '¡REMATE DOBLE LISTO!' : 'Arma frases y carga tu remate'}</b></div>
    <div class="st-missions">${missions.map((m) => `
      <div class="st-mission st-mission-${m.kind}">
        <span class="st-mission-tag">${m.kind === 'long' ? '💥 Frase larga · remate doble' : '⚡ Frase corta · rápida'}</span>
        <span class="st-mission-es">${esc(m.prompt)}</span>
        <b class="st-mission-built">${esc(m.built.join(' '))}${m.built.length ? ' ' : ''}${'___ '.repeat(m.words.length - m.built.length).trim()}</b>
      </div>`).join('')}</div>
    <div class="st-grid">${bank.filter((w) => !w.used).map((w) => {
      const guide = guideWord && w.text === guideWord && !guidedUsed;
      if (guide) guidedUsed = true;
      return `<button type="button" class="st-card${guide ? ' st-guide' : ''}" data-word="${esc(w.uid)}">
        ${guide ? '<span class="st-guide-hand">👉</span>' : ''}${esc(w.text)}</button>`;
    }).join('')}</div>`;
  }

  // --- Diálogo: escuchar / vender --------------------------------------------
  function dialogueTurn() {
    if (id === 'exp-cliente') {
      const c = CLIENTES[Math.floor(S.turn / 3) % CLIENTES.length];
      return { ...c.turns[S.turn % 3], who: c.name, face: c.face };
    }
    return CONVERSA[S.turn % CONVERSA.length];
  }
  function dialogueHtml() {
    const turn = dialogueTurn();
    const patienceFace = S.patience > 60 ? '😊' : S.patience > 30 ? '😐' : '😡';
    const scene = id === 'exp-cliente'
      ? `<div class="st-scene"><span class="st-scene-face">${turn.face}</span>
           <div class="st-scene-info"><b>${esc(turn.who)} quiere comprar</b>
           <div class="st-patience"><i style="width:${S.patience}%"></i></div>
           <small>${patienceFace} Paciencia · 💵 Ventas ${S.sales}/3</small></div></div>`
      : `<div class="st-scene"><span class="st-scene-face">${turn.face}</span>
           <div class="st-scene-info"><b>${esc(turn.who)} te habla en inglés</b>
           <small>👂 Escúchalo y respóndele · ${S.turn + 1}/10</small></div></div>`;
    let guidedUsed = false;
    return `${scene}
    <button type="button" class="st-bubble st-bubble-rival${S.guided ? ' st-guide' : ''}" data-say>
      ${S.guided ? '<span class="st-guide-hand">👉</span>' : ''}🔊 “${esc(turn.say)}”</button>
    <div class="st-options">${shuffle(turn.opts.map(([t, v]) => ({ t, v }))).map((o) => {
      const guide = S.guided && o.v > 0 && !guidedUsed;
      if (guide) guidedUsed = true;
      return `<button type="button" class="st-card st-option st-bubble-me${guide ? ' st-guide' : ''}"
        data-option="${esc(o.t)}" data-value="${o.v}">${guide ? '<span class="st-guide-hand">👉</span>' : ''}${esc(o.t)}</button>`;
    }).join('')}</div>`;
  }

  // --- Swipe ------------------------------------------------------------------
  function swipeCard() {
    const w = pick(words);
    const trap = rng() < 0.35;
    const shown = trap ? pick(words.filter((x) => norm(x.es) !== norm(w.es))).es : w.es;
    card = { word: w, shown, trap };
    since = performance.now();
    speak(w.en, 'en');
  }
  function swipeHtml() {
    return `<div class="st-swipe-card" data-swipe>
        <b>${esc(card.word.en)}</b>
        ${card.word.phonetic ? `<span class="st-phonetic">${esc(card.word.phonetic)}</span>` : ''}
        <span class="st-swipe-eq">= ${esc(card.shown)} ?</span>
        <small>↑ desliza si es verdad · ↓ si es trampa</small>
      </div>
      <div class="st-yesno">
        <button type="button" class="st-card st-no${S.guided && card.trap ? ' st-guide' : ''}" data-verdict="trap">${S.guided && card.trap ? '👉 ' : ''}✖ Es trampa</button>
        <button type="button" class="st-card st-yes${S.guided && !card.trap ? ' st-guide' : ''}" data-verdict="real">${S.guided && !card.trap ? '👉 ' : ''}✔ Es verdad</button>
      </div>`;
  }

  // --- Crush ------------------------------------------------------------------
  function crushSetup() {
    const short = words.filter((w) => w.en.length <= 7 && w.es.length <= 8);
    crushWords = shuffle(short.length >= 6 ? short : words).slice(0, 6);
    for (let attempt = 0; attempt < 60; attempt++) {
      grid = [];
      for (let i = 0; i < 36; i++) {
        let pair = Math.floor(rng() * 6);
        for (let t = 0; t < 20; t++) {
          const left = i % 6 >= 2 && grid[i - 1]?.pair === pair && grid[i - 2]?.pair === pair;
          const up = i >= 12 && grid[i - 6]?.pair === pair && grid[i - 12]?.pair === pair;
          if (!left && !up) break;
          pair = Math.floor(rng() * 6);
        }
        const lang = rng() < 0.5 ? 'en' : 'es';
        grid.push({ pair, lang, text: crushWords[pair][lang] });
      }
      if (crushGuideSwap()) return; // siempre hay una jugada que enseñar
    }
  }
  function crushMatches(g = grid) {
    const hit = new Set();
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      const i = r * 6 + c;
      if (g[i] && g[i + 1] && g[i + 2] && g[i].pair === g[i + 1].pair && g[i].pair === g[i + 2].pair) {
        hit.add(i); hit.add(i + 1); hit.add(i + 2);
      }
    }
    for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) {
      const i = r * 6 + c;
      if (g[i] && g[i + 6] && g[i + 12] && g[i].pair === g[i + 6].pair && g[i].pair === g[i + 12].pair) {
        hit.add(i); hit.add(i + 6); hit.add(i + 12);
      }
    }
    return hit;
  }
  function crushGuideSwap() {
    for (let i = 0; i < 36; i++) {
      for (const j of [i + 1, i + 6]) {
        if (j >= 36 || (j === i + 1 && Math.floor(i / 6) !== Math.floor(j / 6))) continue;
        const g = [...grid]; [g[i], g[j]] = [g[j], g[i]];
        if (crushMatches(g).size) return [i, j];
      }
    }
    return null;
  }
  function crushHtml() {
    const guide = S.guided ? crushGuideSwap() : null;
    return `<div class="st-crush-legend">${crushWords.map((w, i) =>
      `<span class="st-pair-${i}">${esc(w.en)} = ${esc(w.es)}</span>`).join('')}</div>
    <div class="st-crush">${grid.map((c, i) => `
      <button type="button" class="st-crush-cell st-pair-${c.pair}${selected === i ? ' st-selected' : ''}${guide?.includes(i) ? ' st-guide' : ''}"
        data-cell="${i}">${guide?.includes(i) ? '<span class="st-guide-hand">👉</span>' : ''}${esc(c.text)}</button>`).join('')}</div>`;
  }

  function boardHtml() {
    switch (id) {
      case 'exp-frase-remate': return fraseHtml();
      case 'exp-voz-rival': case 'exp-cliente': return dialogueHtml();
      case 'exp-swipe': return swipeHtml();
      case 'exp-crush': return crushHtml();
      default: return fraseHtml();
    }
  }

  function render() {
    root.innerHTML = `<div class="st-lab st-exp-${id.replace('exp-', '')}">
      <p class="st-goal">${esc(meta.goal)}</p>
      <div class="st-hud">
        <span class="st-face">${S.done ? '😵' : '🥊'}</span>
        <div class="st-bars">
          <label>Rival</label>
          <div class="st-hpbar rival"><i style="width:${(S.rivalHp / 1000) * 100}%"></i></div>
          <label>Tú ${S.combo >= 2 ? `🔥 ×${S.combo}` : ''}</label>
          <div class="st-hpbar"><i style="width:${(S.hp / 1000) * 100}%"></i></div>
        </div>
        ${S.pop ? `<b class="st-popnum" aria-hidden="true">−${S.pop}</b>` : ''}
      </div>
      <div data-exp-board>${boardHtml()}</div>
      <p class="st-explain" role="status">${esc(S.feedback)}</p>
    </div>`;
    bind();
  }

  function bindFrase() {
    root.querySelectorAll('[data-word]').forEach((el) => {
      const tile = bank.find((w) => w.uid === el.dataset.word);
      el.addEventListener('pointerdown', () => tile && speak(tile.text, 'en'));
      el.addEventListener('click', () => {
        if (S.done || !tile || tile.used) return;
        const mi = missions.findIndex((m) => m.words[m.built.length] === tile.text);
        if (mi < 0) { miss('Esa palabra no sigue ninguna frase.'); render(); return; }
        const m = missions[mi];
        tile.used = true; m.built.push(tile.text);
        S.energy = Math.min(100, S.energy + 14);
        if (m.built.length === m.words.length) {
          speak(m.words.join(' '), 'en');
          let dmg = m.kind === 'long' ? 90 : 40;
          let label = m.kind === 'long' ? '¡Frase larga, remate!' : 'Frase cerrada';
          if (S.energy >= 100) { dmg *= 2; label = '¡REMATE DOBLE!'; S.energy = 0; }
          damage(dmg, label);
          comboMissions();
        } else {
          damage(17, 'Bien, sigue');
        }
        render();
      });
    });
  }
  function bindDialogue() {
    const turn = dialogueTurn();
    root.querySelector('[data-say]')?.addEventListener('click', () => speak(turn.say, 'en'));
    if (!S.guided) speak(turn.say, 'en');
    root.querySelectorAll('[data-option]').forEach((el) => {
      el.addEventListener('pointerdown', () => speak(el.dataset.option, 'en'));
      el.addEventListener('click', () => {
        if (S.done) return;
        const value = Number(el.dataset.value);
        if (value > 0) {
          damage(value === 2 ? 45 : 30, value === 2 ? '¡Respuesta perfecta!' : (id === 'exp-cliente' ? '¡Bien vendido!' : '¡Buena respuesta!'));
          S.turn++;
          if (id === 'exp-cliente') {
            S.patience = Math.min(100, S.patience + 12);
            if (S.turn % 3 === 0) { S.sales++; S.patience = 100; }
            if (S.sales >= 3) { S.done = true; S.feedback = '🏆 ¡3 ventas cerradas en inglés!'; }
          } else if (S.turn >= 10) {
            S.done = true; S.feedback = '🏆 Conversación completa. ¿Se sintió real?';
          }
        } else {
          miss(id === 'exp-cliente' ? 'El cliente se impacienta…' : 'Eso no responde lo que dijo.');
          if (id === 'exp-cliente' && S.patience <= 0) {
            S.done = true; S.feedback = '🚶 Se fue sin comprar. Revancha con ↻.';
          }
        }
        render();
      });
    });
  }
  function bindSwipe() {
    const judge = (saysTrap) => {
      if (S.done) return;
      speak(card.word.en, 'en');
      if (saysTrap === card.trap) {
        const secs = (performance.now() - since) / 1000;
        damage(24 * Math.max(0.85, Math.min(1.3, 1.6 / Math.max(0.5, secs)))
          * Math.min(1.8, 1 + Math.floor(S.combo / 3) * 0.15),
        card.trap ? '¡Trampa cazada!' : '¡Verdad!');
      } else {
        miss(`Era ${card.trap ? 'trampa' : 'verdad'}: ${card.word.en} = ${card.word.es}`);
      }
      swipeCard(); render();
    };
    root.querySelectorAll('[data-verdict]').forEach((el) => {
      el.addEventListener('click', () => judge(el.dataset.verdict === 'trap'));
    });
    const el = root.querySelector('[data-swipe]');
    let startY = null;
    el?.addEventListener('pointerdown', (e) => { startY = e.clientY; speak(card.word.en, 'en'); });
    el?.addEventListener('pointerup', (e) => {
      if (startY === null) return;
      const dy = e.clientY - startY; startY = null;
      if (Math.abs(dy) >= 48) judge(dy > 0);
    });
  }
  function crushResolve(cascade = 1) {
    const hit = crushMatches();
    if (!hit.size) return;
    const wordsHit = [...new Set([...hit].map((i) => crushWords[grid[i].pair].en))];
    wordsHit.forEach((w, i) => setTimeout(() => speak(w, 'en'), i * 160));
    damage(hit.size * 18 * Math.min(2.5, 1 + (cascade - 1) * 0.5),
      cascade > 1 ? `¡Cascada ×${cascade}!` : '¡Explosión!');
    for (const i of hit) grid[i] = null;
    for (let c = 0; c < 6; c++) {
      const col = [];
      for (let r = 5; r >= 0; r--) if (grid[r * 6 + c]) col.push(grid[r * 6 + c]);
      for (let r = 5; r >= 0; r--) {
        if (col.length) grid[r * 6 + c] = col.shift();
        else {
          const pair = Math.floor(rng() * 6);
          const lang = rng() < 0.5 ? 'en' : 'es';
          grid[r * 6 + c] = { pair, lang, text: crushWords[pair][lang] };
        }
      }
    }
    render();
    setTimeout(() => { if (!destroyed) crushResolve(cascade + 1); }, 420);
  }
  function bindCrush() {
    root.querySelectorAll('[data-cell]').forEach((el) => {
      const i = Number(el.dataset.cell);
      el.addEventListener('pointerdown', () => {
        const c = grid[i];
        if (c) speak(c.lang === 'es' ? crushWords[c.pair].en : c.text, 'en');
      });
      el.addEventListener('click', () => {
        if (S.done) return;
        if (selected === null) { selected = i; render(); return; }
        const a = selected; selected = null;
        const adjacent = (Math.abs(a - i) === 1 && Math.floor(a / 6) === Math.floor(i / 6))
          || Math.abs(a - i) === 6;
        if (!adjacent) { render(); return; }
        [grid[a], grid[i]] = [grid[i], grid[a]];
        if (!crushMatches().size) {
          [grid[a], grid[i]] = [grid[i], grid[a]];
          miss('Esas no explotan. Busca 3 iguales.');
          render(); return;
        }
        S.guided = false;
        render();
        setTimeout(() => { if (!destroyed) crushResolve(1); }, 180);
      });
    });
  }
  function bind() {
    if (id === 'exp-frase-remate') bindFrase();
    else if (id === 'exp-voz-rival' || id === 'exp-cliente') bindDialogue();
    else if (id === 'exp-swipe') bindSwipe();
    else if (id === 'exp-crush') bindCrush();
  }

  if (id === 'exp-frase-remate') comboMissions();
  else if (id === 'exp-swipe') swipeCard();
  else if (id === 'exp-crush') crushSetup();
  render();

  const timer = setInterval(() => {
    if (destroyed || S.done) return;
    if (id === 'exp-cliente') {
      S.patience = Math.max(0, S.patience - 4);
      if (S.patience <= 0) {
        S.done = true; S.feedback = '🚶 Se fue sin comprar. Revancha con ↻.';
      }
      render();
      return;
    }
    if (rng() < 0.5) {
      const dmg = Math.round(8 + rng() * 12);
      S.hp = Math.max(0, S.hp - dmg);
      if (S.hp <= 0) { S.done = true; S.feedback = '💥 KO. ¿Revancha? ↻'; }
      render();
    }
  }, 3200);

  return {
    destroy() { destroyed = true; clearInterval(timer); root.innerHTML = ''; },
  };
}
