// 51 · Escena cinematográfica (KELO Cinematic English): una escena de la serie con narración, a veces una
// línea de diálogo en audio, y UNA decisión con cuenta atrás. Cada opción tiene su consecuencia en la historia.
// Usa las escenas reales de site/academy/cinematic-english/episodio-*.json (las genera scripts/build-kelo-cinematic-lessons.py).
// { "type":"cinematic-scene", "place":"Tu tienda en el Bronx", "narration":"…", "dialogue":{ "who":"Mrs. Johnson", "en":"…", "es":"…" },
//   "prompt":"¿Cómo la saludas?", "seconds":6, "options":["Good morning! Welcome in.","What do you want?"], "meanings":["…","…"],
//   "consequences":["Sonríe…","Se frena…"], "answer":0, "phrase":{ "en":"…", "es":"…" }, "explain":"…" }
import { str, strArr, idx, optionList } from './_shared.js';
export default {
  type: 'cinematic-scene', title: 'Escena de la serie', category: 'simulacion', instant: true,
  description: 'Escena de KELO Cinematic English: narración, diálogo con audio y una decisión con cuenta atrás y consecuencias.',
  validate(ex) {
    const e = [];
    if (!str(ex.narration) && !(ex.dialogue && str(ex.dialogue.en))) e.push('falta narration o dialogue.en');
    if (ex.dialogue !== undefined && !(str(ex.dialogue?.who) && str(ex.dialogue?.en))) e.push('dialogue: who y en');
    if (!str(ex.prompt)) e.push('falta prompt');
    if (!strArr(ex.options, 2) || ex.options.length > 4) e.push('options: 2–4');
    else {
      if (!idx(ex.answer, ex.options)) e.push('answer: índice');
      for (const k of ['meanings', 'consequences']) if (ex[k] !== undefined && !(strArr(ex[k]) && ex[k].length === ex.options.length)) e.push(k + ': una por opción');
    }
    if (ex.seconds !== undefined && !(Number.isFinite(ex.seconds) && ex.seconds >= 3 && ex.seconds <= 10)) e.push('seconds entre 3 y 10');
    if (ex.phrase !== undefined && !(str(ex.phrase?.en) && str(ex.phrase?.es))) e.push('phrase: en y es');
    return e;
  },
  check(ex, a) {
    const c = ex.options[a] !== undefined;
    const story = c ? [ex.consequences?.[a], ex.meanings?.[a] ? '«' + ex.options[a] + '» = ' + ex.meanings[a] : null].filter(Boolean).join(' ') : 'Se acabó el tiempo: en la vida real la conversación sigue sin ti.';
    return { correct: a === ex.answer, expected: ex.options[ex.answer], feedback: story + (a === ex.answer && ex.phrase ? ' Frase ganada: ' + ex.phrase.en + ' = ' + ex.phrase.es : '') };
  },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex kl-cine');
    if (ex.place) node.append(ctx.el('p', '📍 ' + ex.place, 'kl-cine-place'));
    if (ex.narration) node.append(ctx.el('p', ex.narration, 'kl-cine-narration'));
    if (ex.dialogue) {
      const b = ctx.el('div', undefined, 'kl-cine-line'); b.append(ctx.el('strong', ex.dialogue.who), ctx.el('span', ex.dialogue.en), ctx.speakButton(ex.dialogue.en, ex.lang, 'Escuchar a ' + ex.dialogue.who));
      if (ex.dialogue.es) b.append(ctx.el('small', ex.dialogue.es)); node.append(b);
    }
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    let bar, fill, left;
    if (ex.seconds) { bar = ctx.el('div', undefined, 'kl-timer'); bar.setAttribute('role', 'timer'); fill = ctx.el('span'); bar.append(fill); left = ctx.el('span', ex.seconds + ' s', 'kl-timer-label'); node.append(bar, left); }
    const opts = optionList(ctx, ex.options, { name: ex.prompt, speak: ex.speak, lang: ex.lang });
    node.append(opts.node);
    if (ex.dialogue) ctx.autoplay(ex.dialogue.en, ex.lang);
    let done = false, tick;
    if (ex.seconds) {
      const start = Date.now(), total = ex.seconds * 1000;
      tick = setInterval(() => {
        if (done || !node.isConnected && Date.now() - start > 500) { clearInterval(tick); return; }
        const rest = Math.max(0, total - (Date.now() - start));
        fill.style.width = (rest / total * 100) + '%'; left.textContent = Math.ceil(rest / 1000) + ' s'; bar.classList.toggle('low', rest < total * 0.34);
        if (rest === 0) { done = true; clearInterval(tick); ctx.submit(-1); }
      }, 100);
    }
    return { node, ready: () => opts.selected() >= 0, answer: () => opts.selected(), reveal() { done = true; clearInterval(tick); opts.mark(ex.answer); } };
  },
};
