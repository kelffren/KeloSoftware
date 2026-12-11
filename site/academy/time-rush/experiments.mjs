// KELO Time Rush · Laboratorio de mecánicas adictivas (TOP-10, 2026-12-11)
// ============================================================================
// Doctrina RETENCIÓN PRIMERO (docs/KELO-RETENCION-PRIMERO.md): experimentos
// jugables en <10 s sin tutorial para la prueba de emoción del fundador y su
// hermana. Nada de esto entra a la rotación PvP oficial. Todo toque suena en
// inglés; rival IA que reacciona en vivo; reinicio y volver sin recargar.
// Specs: catálogo de 50 mecánicas evaluadas, top-10 con cobertura de familias.
// ============================================================================
import { buildSpeakIndex, resolveSpeakText } from './combat.mjs?v=combat9';
import { strategyRng } from './strategy-engine.mjs?v=combat9';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[c]));

export const EXPERIMENTS = Object.freeze([
  { id: 'exp-frase-remate', n: 1, name: '🎯 Frase Remate', family: 'Frases',
    idea: 'Corta segura o larga guardable: tú decides cuándo rematar.' },
  { id: 'exp-carga-descarga', n: 2, name: '🔋 Carga o Descarga', family: 'Estrategia',
    idea: 'Aguantar la carga a 100 duplica el remate… si no te la roban.' },
  { id: 'exp-remontada', n: 3, name: '🔥 Remontada Cargada', family: 'Riesgo',
    idea: 'Perdiendo aparecen objetivos ×3: remontar exige acertar lo difícil.' },
  { id: 'exp-rompeguardia', n: 4, name: '🛡 Rompeguardia', family: 'Estrategia',
    idea: 'Parejas con tipos y guardia rival: rompe y aprieta en la ventana.' },
  { id: 'exp-lee-rival', n: 5, name: '👀 Lee al Rival', family: 'Estrategia',
    idea: 'Cargando, en guardia o expuesto: cambia tu objetivo según su estado.' },
  { id: 'exp-voz-rival', n: 6, name: '🗣 La Voz del Rival', family: 'Audio',
    idea: 'El rival habla en inglés; responde la réplica que sigue la conversa.' },
  { id: 'exp-cliente', n: 7, name: '🛍 El Cliente Difícil', family: 'Frases',
    idea: 'Vende en inglés antes de que el cliente pierda la paciencia.' },
  { id: 'exp-pregunta', n: 8, name: '💬 Pregunta y Respuesta', family: 'Frases',
    idea: 'Diálogo de 8 turnos: la respuesta en contexto avanza la historia.' },
  { id: 'exp-swipe', n: 9, name: '📱 Swipe & Strike', family: 'Scroll infinito',
    idea: 'Feed infinito: desliza si la traducción es real, descarta la trampa.' },
  { id: 'exp-crush', n: 10, name: '🍬 Time Crush Parejas', family: 'Match',
    idea: 'Match-3 EN/ES: alinea parejas, explota y busca la cascada grande.' },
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

export function mountExperiment(root, id, { corpus, isSoundEnabled, onEvent } = {}) {
  const meta = EXPERIMENTS.find((e) => e.id === id) ?? EXPERIMENTS[0];
  const index = buildSpeakIndex(corpus);
  const words = (corpus.words ?? []).filter((w) => w.en && w.es && w.audio);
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

  // Estado común: pelea viva contra IA que reacciona.
  const S = {
    hp: 1000, rivalHp: 1000, combo: 0, energy: 0, guard: 100,
    patience: 100, turn: 0, done: false, explain: meta.idea,
    state: 'open', stateUntil: 0,
  };
  if (id === 'exp-remontada') { S.hp = 620; S.rivalHp = 950; }
  let destroyed = false;
  let selected = null;
  let board = [];
  let missions = [];
  let bank = [];
  let card = null;
  let grid = [];
  let crushWords = [];
  let since = performance.now();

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
    S.rivalHp -= dmg; S.combo++;
    S.energy = Math.min(100, S.energy + 12);
    S.explain = `💥 −${dmg} ${label}`;
    onEvent?.({ type: 'COMBAT_HIT', mechanic: id, damage: dmg, combo: S.combo });
    if (S.rivalHp <= 0) { S.done = true; S.explain = '🏆 ¡KO! ¿Te emocionó? Prueba otro o revancha con ↻.'; }
    since = performance.now();
  }
  function miss(label = 'Fallo: combo a cero, el rival aprieta.') {
    S.combo = 0; S.explain = `✖ ${label}`;
    if (id === 'exp-carga-descarga') S.energy = Math.max(0, S.energy - 25);
    if (id === 'exp-cliente') S.patience = Math.max(0, S.patience - 18);
  }

  // --- Generadores -----------------------------------------------------------
  function pairCards(types) {
    const used = new Set(); const out = [];
    for (const type of types) {
      let w = pick(words);
      for (let i = 0; i < 40 && (used.has(w.en) || used.has(w.es)); i++) w = pick(words);
      used.add(w.en); used.add(w.es);
      const pair = `p${Math.floor(rng() * 1e9)}`;
      out.push({ uid: `${pair}a`, pair, type, text: w.en, lang: 'en', zone: w.zone },
        { uid: `${pair}b`, pair, type, text: w.es, lang: 'es', zone: w.zone });
    }
    return shuffle(out);
  }
  function comboMissions(shortLen = 4) {
    const short = builds.filter((b) => b.en.split(/\s+/).length <= shortLen);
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
  function swipeCard() {
    const w = pick(words);
    const trap = rng() < 0.35;
    const shown = trap ? pick(words.filter((x) => x.es !== w.es)).es : w.es;
    card = { word: w, shown, trap };
    since = performance.now();
    speak(w.en, 'en');
  }
  function crushSetup() {
    crushWords = shuffle(words).slice(0, 6);
    grid = [];
    for (let i = 0; i < 36; i++) {
      let pair = Math.floor(rng() * 6);
      // Sin triples iniciales: la primera explosión la buscas tú.
      for (let t = 0; t < 20; t++) {
        const left = i % 6 >= 2 && grid[i - 1]?.pair === pair && grid[i - 2]?.pair === pair;
        const up = i >= 12 && grid[i - 6]?.pair === pair && grid[i - 12]?.pair === pair;
        if (!left && !up) break;
        pair = Math.floor(rng() * 6);
      }
      const lang = rng() < 0.5 ? 'en' : 'es';
      grid.push({ pair, lang, text: crushWords[pair][lang] });
    }
  }
  function setup() {
    selected = null; S.turn = 0;
    if (id === 'exp-frase-remate' || id === 'exp-carga-descarga') comboMissions();
    else if (id === 'exp-remontada') {
      board = pairCards(['comeback', 'comeback', 'fast', 'fast', 'heavy', 'heal']);
    } else if (id === 'exp-rompeguardia' || id === 'exp-lee-rival') {
      board = pairCards(['fast', 'fast', 'heavy', 'breaker', 'heal', 'burn']);
    } else if (id === 'exp-swipe') swipeCard();
    else if (id === 'exp-crush') crushSetup();
    since = performance.now();
  }

  // --- Tableros ---------------------------------------------------------------
  const TYPE_ICON = { fast: '⚡', heavy: '💥', breaker: '🛡', heal: '❤️', burn: '🔥', comeback: '🔥' };
  const TYPE_DMG = { fast: 30, heavy: 55, breaker: 18, heal: 20, burn: 24, comeback: 90 };
  function pairsHtml() {
    return `<div class="st-grid">${board.map((c) => `
      <button type="button" class="st-card st-type-${c.type === 'comeback' ? 'burn' : c.type}${selected?.uid === c.uid ? ' st-selected' : ''}"
        data-uid="${esc(c.uid)}" data-pair="${esc(c.pair)}" data-type="${c.type}" data-lang="${c.lang}">
        <span class="st-badge">${TYPE_ICON[c.type] ?? ''}</span>${esc(c.text)}
        <span class="st-potential">≈${S.guard > 0 && c.type !== 'breaker' && id === 'exp-rompeguardia'
          ? Math.round(TYPE_DMG[c.type] / 2) : TYPE_DMG[c.type]}</span>
      </button>`).join('')}</div>`;
  }
  function comboHtml() {
    const finisher = (m) => id === 'exp-carga-descarga'
      ? (S.energy >= 100 ? 128 : S.energy >= 50 ? 64 : 40)
      : (m.kind === 'long' ? 90 : 40);
    return `<div class="st-missions">${missions.map((m, i) => `
      <button type="button" class="st-mission" data-mission="${i}">
        <span>${m.kind === 'long' ? '💥' : '⚡'} ${esc(m.prompt)}
          <span class="st-potential">remate ≈${finisher(m)}</span></span>
        <b>${esc(m.built.join(' ') || '…')} ${'___ '.repeat(m.words.length - m.built.length)}</b>
      </button>`).join('')}</div>
    <div class="st-grid">${bank.filter((w) => !w.used).map((w) => `
      <button type="button" class="st-card" data-word="${esc(w.uid)}">${esc(w.text)}</button>`).join('')}</div>`;
  }
  function dialogueHtml(turn, speaker, face) {
    return `<div class="st-trans">
      <button type="button" class="st-trans-word" data-say>${face} ${esc(speaker)}</button>
      <p class="st-prompt">“${esc(turn.say)}”</p></div>
    <div class="st-options">${shuffle(turn.opts.map(([t, v]) => ({ t, v }))).map((o) => `
      <button type="button" class="st-card st-option" data-option="${esc(o.t)}" data-value="${o.v}">${esc(o.t)}</button>`).join('')}</div>`;
  }
  function boardHtml() {
    switch (id) {
      case 'exp-frase-remate': return `<p class="st-prompt">🎯 Corta remata 40 · larga 90 guardable. Cambia de frase cuando quieras.</p>${comboHtml()}`;
      case 'exp-carga-descarga': return `<p class="st-prompt">🔋 Carga ${Math.floor(S.energy)}/100 — a 50 remate 64, a 100 remate 128. Fallar te roba 25.</p>${comboHtml()}`;
      case 'exp-remontada': return `<p class="st-prompt">🔥 Vas perdiendo: los objetivos 🔥 pegan ×3 hasta empatar.</p>${pairsHtml()}`;
      case 'exp-rompeguardia': return `<p class="st-prompt">🛡 Guardia rival ${Math.ceil(S.guard)}/100 — con guardia tu daño se parte; rómpela y aprieta.</p>${pairsHtml()}`;
      case 'exp-lee-rival': return `<p class="st-prompt">👀 Lee su estado y elige el objetivo que lo contrarresta.</p>${pairsHtml()}`;
      case 'exp-voz-rival': {
        const turn = VOZ[S.turn % VOZ.length];
        return `<p class="st-prompt">🗣 Intercambio ${S.turn + 1}/10 — toca al rival para repetir.</p>`
          + dialogueHtml(turn, 'Rival', '🥊');
      }
      case 'exp-cliente': {
        const c = CLIENTES[Math.floor(S.turn / 3) % CLIENTES.length];
        const turn = c.turns[S.turn % 3];
        return `<p class="st-prompt">🛍 ${esc(c.name)} · paciencia ${Math.ceil(S.patience)}/100 · cliente ${Math.floor(S.turn / 3) + 1}/3</p>`
          + dialogueHtml(turn, c.name, c.face);
      }
      case 'exp-pregunta': {
        const turn = HISTORIA[S.turn % HISTORIA.length];
        return `<p class="st-prompt">💬 Turno ${S.turn + 1}/8 con Maria, tu vecina.</p>`
          + dialogueHtml(turn, 'Maria', '👩');
      }
      case 'exp-swipe': return `<p class="st-prompt">📱 ¿Traducción real o trampa? Desliza ↑ real · ↓ trampa.</p>
        <div class="st-swipe-card" data-swipe>
          <b>${esc(card.word.en)}</b>
          ${card.word.phonetic ? `<span class="st-phonetic">${esc(card.word.phonetic)}</span>` : ''}
          <span>= ${esc(card.shown)} ?</span>
          <span class="st-potential">≈${24 + S.combo * 2}</span>
        </div>
        <div class="st-yesno">
          <button type="button" class="st-card" data-verdict="trap">✖ Trampa</button>
          <button type="button" class="st-card" data-verdict="real">✔ Real</button>
        </div>`;
      case 'exp-crush': return `<p class="st-prompt">🍬 Toca dos fichas vecinas para intercambiar: alinea 3+ de la misma pareja EN/ES.</p>
        <div class="st-crush">${grid.map((c, i) => `
          <button type="button" class="st-crush-cell st-pair-${c.pair}${selected === i ? ' st-selected' : ''}"
            data-cell="${i}" data-pair="${c.pair}" data-lang="${c.lang}">${esc(c.text)}</button>`).join('')}</div>`;
      default: return '';
    }
  }

  function render() {
    root.innerHTML = `<div class="st-lab">
      <div class="st-rival">
        <span class="st-face">${S.done ? '😵' : S.state === 'charging' ? '🔥' : S.state === 'exposed' ? '😵' : '🥊'}</span>
        <div class="st-bars">
          <label>Rival <b>${Math.ceil(S.rivalHp)}/1000</b></label>
          <div class="st-hpbar rival"><i style="width:${(S.rivalHp / 1000) * 100}%"></i></div>
          ${id === 'exp-rompeguardia' ? `<div class="st-guardbar"><i style="width:${S.guard}%"></i></div>
          <small>${S.guard > 0 ? `🛡 Guardia ${Math.ceil(S.guard)}/100 · daño ×0,5` : '🛡 ¡GUARDIA ROTA! ventana ×1,4'}</small>` : ''}
        </div>
      </div>
      <p class="st-state" data-exp-state>${esc(stateText())}</p>
      <div data-exp-board>${boardHtml()}</div>
      <div class="st-bars">
        <label>Tú <b>${Math.ceil(S.hp)}/1000</b> ${S.combo >= 2 ? `🔥 Combo ×${S.combo}` : ''}</label>
        <div class="st-hpbar"><i style="width:${(S.hp / 1000) * 100}%"></i></div>
        <div class="st-energybar"><i style="width:${S.energy}%"></i></div>
        <small>🔋 Energía ${Math.floor(S.energy)}/100</small>
      </div>
      <p class="st-explain" role="status">${esc(S.explain)}</p>
    </div>`;
    bind();
  }
  function stateText() {
    if (S.done) return '🏆 Fin del experimento. ¿Emoción? Revancha con ↻ o prueba otro.';
    if (id === 'exp-lee-rival') {
      return S.state === 'charging' ? '🔥 ¡CARGANDO! Acierta 2 rápidos para interrumpir'
        : S.state === 'guarding' ? '🛡 EN GUARDIA: solo 🛡 pega completo'
          : S.state === 'exposed' ? '😵 ¡EXPUESTO! Contra ×1,5 ahora'
            : '🥊 Rival en vivo…';
    }
    return `${meta.name} · ${meta.family}`;
  }

  // --- Acciones ---------------------------------------------------------------
  function pairHit(card) {
    let dmg = TYPE_DMG[card.type] ?? 30;
    if (id === 'exp-rompeguardia') {
      if (card.type === 'breaker') {
        S.guard = Math.max(0, S.guard - 50);
        damage(dmg, S.guard <= 0 ? '¡guardia rota! ventana ×1,4' : 'rompiendo guardia');
        return;
      }
      if (S.guard > 0) dmg = Math.round(dmg / 2);
      else dmg = Math.round(dmg * 1.4);
    }
    if (id === 'exp-lee-rival') {
      if (S.state === 'exposed') dmg = Math.round(dmg * 1.5);
      else if (S.state === 'guarding' && card.type !== 'breaker') dmg = Math.round(dmg / 2);
      else if (S.state === 'charging') {
        S.interrupts = (S.interrupts ?? 0) + 1;
        dmg = Math.round(dmg * 1.25);
        if (S.interrupts >= 2) { S.state = 'exposed'; S.stateUntil = Date.now() + 3000; S.interrupts = 0; }
      }
    }
    if (card.type === 'heal') S.hp = Math.min(1000, S.hp + 40);
    if (card.type === 'burn') S.energy = Math.min(100, S.energy + 20);
    damage(dmg, TYPE_ICON[card.type] ?? '');
  }
  function bindPairs() {
    root.querySelectorAll('[data-uid]').forEach((el) => {
      const card = board.find((c) => c.uid === el.dataset.uid);
      el.addEventListener('pointerdown', () => card && speak(card.text, card.lang));
      el.addEventListener('click', () => {
        if (S.done || !card) return;
        if (!selected) { selected = card; render(); return; }
        if (selected.uid === card.uid) { selected = null; render(); return; }
        const first = selected; selected = null;
        if (first.pair !== card.pair) { miss(); render(); return; }
        const used = new Set(board.filter((c) => c.pair !== card.pair).map((c) => c.text));
        const fresh = pairCards([card.type]);
        board = board.map((c) => (c.uid === first.uid ? fresh[0]
          : c.uid === card.uid ? fresh[1] : c)).filter(Boolean);
        void used;
        pairHit(card);
        render();
      });
    });
  }
  function bindCombo() {
    root.querySelectorAll('[data-mission]').forEach((el) => {
      el.addEventListener('pointerdown', () => {
        const m = missions[Number(el.dataset.mission)];
        if (m) speak(m.words.join(' '), 'en');
      });
    });
    root.querySelectorAll('[data-word]').forEach((el) => {
      const tile = bank.find((w) => w.uid === el.dataset.word);
      el.addEventListener('pointerdown', () => tile && speak(tile.text, 'en'));
      el.addEventListener('click', () => {
        if (S.done || !tile || tile.used) return;
        const mi = missions.findIndex((m) => m.words[m.built.length] === tile.text);
        if (mi < 0) { miss(); render(); return; }
        const m = missions[mi];
        tile.used = true; m.built.push(tile.text);
        S.energy = Math.min(100, S.energy + (tile.text.length >= 7 ? 18 : 12));
        if (m.built.length === m.words.length) {
          speak(m.words.join(' '), 'en');
          let dmg;
          if (id === 'exp-carga-descarga') {
            dmg = S.energy >= 100 ? 128 : S.energy >= 50 ? 64 : 40;
            S.energy = 0;
          } else {
            dmg = m.kind === 'long' ? 90 : 40;
            if (m.kind === 'long' && S.guard <= 0) dmg = Math.round(dmg * 1.4);
          }
          damage(dmg, m.kind === 'long' ? '¡frase remate larga!' : 'frase corta cerrada');
          comboMissions();
        } else {
          damage(17, 'palabra colocada');
        }
        render();
      });
    });
  }
  function bindDialogue() {
    const turn = id === 'exp-voz-rival' ? VOZ[S.turn % VOZ.length]
      : id === 'exp-cliente'
        ? CLIENTES[Math.floor(S.turn / 3) % CLIENTES.length].turns[S.turn % 3]
        : HISTORIA[S.turn % HISTORIA.length];
    root.querySelector('[data-say]')?.addEventListener('click', () => speak(turn.say, 'en'));
    speak(turn.say, 'en');
    root.querySelectorAll('[data-option]').forEach((el) => {
      el.addEventListener('pointerdown', () => speak(el.dataset.option, 'en'));
      el.addEventListener('click', () => {
        if (S.done) return;
        const value = Number(el.dataset.value);
        if (value > 0) {
          damage(value === 2 ? 45 : 30, value === 2 ? '¡réplica perfecta!' : 'en contexto');
          if (id === 'exp-cliente') S.patience = Math.min(100, S.patience + 12);
          S.turn++;
          if (id === 'exp-voz-rival' && S.turn >= 10) { S.done = true; S.explain = '🏆 10 intercambios. ¿Se sintió conversación?'; }
          if (id === 'exp-pregunta' && S.turn >= 8) { S.done = true; S.explain = '🏆 Historia completa. ¿Quieres otra?'; }
          if (id === 'exp-cliente' && S.turn >= 9) { S.done = true; S.explain = '🏆 ¡3 ventas cerradas!'; }
        } else {
          miss(id === 'exp-pregunta' ? 'Fuera de contexto: no avanza la historia.' : 'Esa no sigue la conversa.');
          if (id === 'exp-cliente' && S.patience <= 0) {
            S.done = true; S.explain = '🚶 El cliente se fue. Revancha con ↻.';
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
        card.trap ? '¡trampa cazada!' : '¡real!');
      } else {
        miss(`Era ${card.trap ? 'trampa' : 'real'}: ${card.word.en} = ${card.word.es}.`);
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
  function crushMatches() {
    const hit = new Set();
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      const i = r * 6 + c;
      if (grid[i].pair === grid[i + 1].pair && grid[i].pair === grid[i + 2].pair) {
        hit.add(i); hit.add(i + 1); hit.add(i + 2);
      }
    }
    for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) {
      const i = r * 6 + c;
      if (grid[i].pair === grid[i + 6].pair && grid[i].pair === grid[i + 12].pair) {
        hit.add(i); hit.add(i + 6); hit.add(i + 12);
      }
    }
    return hit;
  }
  function crushResolve(cascade = 1) {
    const hit = crushMatches();
    if (!hit.size) return;
    const wordsHit = [...new Set([...hit].map((i) => crushWords[grid[i].pair].en))];
    wordsHit.forEach((w, i) => setTimeout(() => speak(w, 'en'), i * 160));
    damage(hit.size * 18 * Math.min(2.5, 1 + (cascade - 1) * 0.5),
      cascade > 1 ? `¡cascada ×${cascade}!` : '¡explosión de parejas!');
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
        speak(c.lang === 'es' ? crushWords[c.pair].en : c.text, 'en');
      });
      el.addEventListener('click', () => {
        if (S.done) return;
        if (selected === null) { selected = i; render(); return; }
        const a = selected; selected = null;
        const adjacent = Math.abs(a - i) === 1 && Math.floor(a / 6) === Math.floor(i / 6)
          || Math.abs(a - i) === 6;
        if (!adjacent) { render(); return; }
        [grid[a], grid[i]] = [grid[i], grid[a]];
        if (!crushMatches().size) {
          [grid[a], grid[i]] = [grid[i], grid[a]];
          miss('Ese intercambio no alinea parejas.');
          render(); return;
        }
        render();
        setTimeout(() => { if (!destroyed) crushResolve(1); }, 180);
      });
    });
  }
  function bind() {
    if (['exp-remontada', 'exp-rompeguardia', 'exp-lee-rival'].includes(id)) bindPairs();
    else if (['exp-frase-remate', 'exp-carga-descarga'].includes(id)) bindCombo();
    else if (['exp-voz-rival', 'exp-cliente', 'exp-pregunta'].includes(id)) bindDialogue();
    else if (id === 'exp-swipe') bindSwipe();
    else if (id === 'exp-crush') bindCrush();
  }

  setup();
  render();
  // Rival en vivo: ataca, cambia de estado (Lee al Rival) y aprieta.
  const timer = setInterval(() => {
    if (destroyed || S.done) return;
    const now = Date.now();
    if (id === 'exp-lee-rival' && now >= S.stateUntil) {
      const states = ['charging', 'guarding', 'exposed', 'open'];
      S.state = states[Math.floor(rng() * states.length)];
      S.stateUntil = now + 2800;
      S.interrupts = 0;
      render();
      return;
    }
    if (rng() < 0.55) {
      const dmg = Math.round(10 + rng() * 14);
      S.hp = Math.max(0, S.hp - dmg);
      if (S.hp <= 0) { S.done = true; S.explain = '💥 KO. ¿Revancha con otra estrategia? ↻'; }
      render();
    }
    if (id === 'exp-cliente') {
      S.patience = Math.max(0, S.patience - 4);
      if (S.patience <= 0 && !S.done) {
        S.done = true; S.explain = '🚶 El cliente se fue. Revancha con ↻.';
        render();
      }
    }
  }, 3000);

  return {
    destroy() { destroyed = true; clearInterval(timer); root.innerHTML = ''; },
  };
}
