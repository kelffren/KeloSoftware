// KELO Learn · visual lesson editor (admin only). Build a lesson without programming: lesson data, add any of the
// registered exercise types from a valid template, edit every field with generated forms, reorder, validate live
// against the schema, try it in the REAL player, save on this device and export/import JSON.
//
// Access: only KELO accounts with app_metadata.kelo_admin (same rule as the office). This is a UI gate on a
// static site: drafts stay on the admin's device; publishing for everyone = commit the exported JSON to
// site/academy/learn/lessons/ (see packages/kelo-learn/README.md).
import { validateLesson, listExercises, exerciseTemplate, blankLesson } from '../../../shared/kelo-learn/src/index.js';
import { mountLesson } from '../../../shared/kelo-learn/src/ui.js';
import { playSpeech } from '../../../shared/kelo-visual/src/speech.js';
import { sfx } from '../../sfx.mjs';
import { loadDrafts, saveDraft, deleteDraft, parseImport, exportText, isAdminUser, loadUser } from '../drafts.mjs';

const app = document.getElementById('app');
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
const btn = (text, fn, cls = 'ed-btn') => { const b = el('button', text, cls); b.type = 'button'; b.addEventListener('click', fn); return b; };

/** Spanish labels for the JSON keys the admin sees. Unknown keys show as-is. */
const LABEL = { id: 'Identificador', prompt: 'Instrucción', headline: 'Titular grande', scene: 'Etiqueta de escena', title: 'Título', hint: 'Pista', explain: 'Explicación al corregir', say: 'Frase de audio', speak: 'Audio en opciones', options: 'Opciones', answer: 'Respuesta correcta', statement: 'Afirmación', reasons: 'Justificaciones', reason: 'Justificación correcta (n.º)', text: 'Texto', blanks: 'Respuestas por hueco', bank: 'Banco de palabras', extra: 'Palabras distractoras', alternatives: 'Otras respuestas válidas', items: 'Pasos (en orden correcto)', pairs: 'Parejas', front: 'Cara frontal', back: 'Reverso', situation: 'Situación', choices: 'Reacciones', quality: 'Calidad', consequence: 'Consecuencia', contact: 'Contacto', name: 'Nombre', status: 'Estado', context: 'Mensajes previos', from: 'De', turns: 'Turnos', them: 'Dice la otra persona', replies: 'Respuestas', reply: 'Reacción', effects: 'Efectos en indicadores', meters: 'Indicadores', label: 'Nombre visible', start: 'Inicio', target: 'Meta', better: 'Mejor si', unit: 'Unidad', max: 'Máximo', task: 'Objetivo del turno', accept: 'Palabras clave aceptadas', model: 'Frase modelo', outcome: 'Resultado', win: 'Si gana', lose: 'Si pierde', difficulty: 'Dificultad (1–3)', lang: 'Idioma', course: 'Curso', section: 'Sección', goal: 'Objetivo', minutes: 'Minutos', hearts: 'Vidas', passMastery: 'Dominio para aprobar (0–1)', pace: 'Ritmo (rapid = avance automático)', errors: 'Palabras con error (n.º, 0 = primera)', fix: 'Frase corregida', concepts: 'Ideas clave (grupos de palabras)', min: 'Ideas mínimas', targets: 'Huecos', chips: 'Piezas', categories: 'Categorías', category: 'Categoría (n.º)', image: 'Imagen (ruta en learn/)', alt: 'Texto alternativo', zones: 'Zonas', x: 'X %', y: 'Y %', w: 'Ancho %', h: 'Alto %', tip: 'Consejo', rounds: 'Rondas', a: 'Palabra A', b: 'Palabra B', play: 'Suena (a o b)', rate: 'Velocidad (1–1,6)', briefing: 'Briefing de la misión', objective: 'Objetivo', seconds: 'Segundos (3–10)', source: 'Frase en español', lines: 'Líneas (en orden)', who: 'Quién habla', word: 'Palabra', pictures: 'Imágenes', emoji: 'Emoji', base: 'Frase base', instruction: 'Instrucción' };
const SELECT = { quality: ['best', 'ok', 'bad'], better: ['up', 'down'], lang: ['en-US', 'es-ES'], from: ['them', 'me'], pace: ['normal', 'rapid'], play: ['a', 'b'] };
const OPTIONAL = ['scene', 'headline', 'hint', 'difficulty', 'say', 'lang'];
const LONG = new Set(['prompt', 'explain', 'statement', 'situation', 'consequence', 'goal', 'back', 'reply', 'them', 'hint', 'briefing', 'fix', 'model']);

let lesson, open = -1, user = null;

async function start() {
  user = await loadUser();
  if (!isAdminUser(user)) {
    const box = el('div', undefined, 'ed ed-deny');
    box.append(el('h1', 'Solo administradores'), el('p', user ? 'Tu cuenta KELO no tiene permiso de administrador.' : 'Inicia sesión en KELO con una cuenta de administrador y vuelve a abrir el editor desde la misma pestaña.', 'muted'));
    const back = el('a', '‹ Volver al entrenamiento', 'kl-back'); back.href = '../'; box.append(back);
    return app.replaceChildren(box);
  }
  const drafts = loadDrafts(); const first = Object.values(drafts).sort((a, b) => b.savedAt - a.savedAt)[0];
  lesson = first ? first.lesson : blankLesson();
  render();
}

function render() {
  const page = el('div', undefined, 'ed');
  const back = el('a', '‹ Entrenamiento', 'kl-back'); back.href = '../';
  page.append(back, el('h1', 'Editor de lecciones'), el('p', 'Crea y edita lecciones sin programar. Se guardan en este dispositivo; exporta el JSON para publicarlas.', 'muted'));
  /* drafts bar */
  const bar = el('div', undefined, 'ed-bar');
  bar.append(btn('Nueva lección', () => { lesson = blankLesson(uniqueId()); open = 0; render(); }), btn('Guardar', save, 'ed-btn primary'), btn('Probar', preview), btn('Exportar JSON', download));
  const imp = el('label', 'Importar JSON', 'ed-btn'); imp.style.display = 'inline-flex'; imp.style.alignItems = 'center';
  const file = el('input'); file.type = 'file'; file.accept = 'application/json,.json'; file.hidden = true; file.setAttribute('aria-label', 'Importar JSON'); file.onchange = () => importFile(file.files[0]); imp.append(file); bar.append(imp);
  page.append(bar);
  const msg = el('p', undefined, 'muted'); msg.id = 'ed-msg'; msg.setAttribute('role', 'status'); page.append(msg);
  page.append(errorsBox());
  /* lesson data */
  page.append(el('h2', 'Datos de la lección'));
  const meta = el('div', undefined, 'ed-card');
  for (const k of ['id', 'course', 'section', 'title', 'goal', 'lang', 'minutes', 'hearts', 'passMastery', 'pace']) meta.append(field(lesson, k, () => refreshErrors()));
  page.append(meta);
  /* exercises */
  page.append(el('h2', 'Ejercicios (' + lesson.exercises.length + ')'));
  lesson.exercises.forEach((ex, i) => page.append(exerciseCard(ex, i)));
  const add = el('div', undefined, 'ed-bar');
  const pick = el('select'); pick.setAttribute('aria-label', 'Tipo de ejercicio'); for (const t of listExercises()) { const o = el('option', t.title + ' · ' + t.type); o.value = t.type; pick.append(o); }
  add.append(pick, btn('Añadir ejercicio', () => { lesson.exercises.push(exerciseTemplate(pick.value, lesson.exercises.map(e => e.id))); open = lesson.exercises.length - 1; render(); }, 'ed-btn primary'));
  page.append(add);
  /* saved drafts */
  const drafts = Object.values(loadDrafts()).sort((a, b) => b.savedAt - a.savedAt);
  if (drafts.length) {
    page.append(el('h2', 'Borradores en este dispositivo'));
    const list = el('div', undefined, 'ed-drafts');
    for (const d of drafts) {
      const row = el('div', undefined, 'ed-card ed-ex-head');
      row.append(el('strong', d.lesson.title + ' · ' + d.lesson.id), el('span', d.valid ? 'válida' : 'con errores', 'muted'), btn('Abrir', () => { lesson = structuredClone(d.lesson); open = -1; render(); }), btn('Borrar', () => { if (confirm('¿Borrar el borrador «' + d.lesson.title + '»?')) { deleteDraft(d.lesson.id); render(); } }, 'ed-btn danger'));
      list.append(row);
    }
    page.append(list);
  }
  app.replaceChildren(page);
}

const uniqueId = () => { const used = Object.keys(loadDrafts()); let n = 1; while (used.includes('nueva-leccion-' + n)) n++; return 'nueva-leccion-' + n; };
const say = text => { const m = document.getElementById('ed-msg'); if (m) m.textContent = text; };

function errorsBox() {
  const errors = validateLesson(lesson);
  const box = el('div', undefined, 'ed-errors ' + (errors.length ? 'ko' : 'ok')); box.id = 'ed-errors'; box.setAttribute('aria-live', 'polite');
  if (!errors.length) box.textContent = '✓ La lección es válida y se puede jugar.';
  else { box.append(el('strong', errors.length + (errors.length === 1 ? ' problema' : ' problemas') + ' por corregir:')); const ul = el('ul'); for (const e of errors) ul.append(el('li', e)); box.append(ul); }
  return box;
}
const refreshErrors = () => document.getElementById('ed-errors')?.replaceWith(errorsBox());

function exerciseCard(ex, i) {
  const def = listExercises().find(t => t.type === ex.type);
  const card = el('section', undefined, 'ed-card' + (open === i ? ' open' : '')); card.dataset.ex = ex.id;
  const head = el('div', undefined, 'ed-ex-head');
  const label = el('strong'); label.append(el('span', (def?.title || ex.type), 'ed-type'), el('br'), document.createTextNode((i + 1) + '. ' + (ex.prompt || ex.statement || ex.situation || ex.front || ex.say || ex.id)));
  const move = (d) => { const j = i + d; if (j < 0 || j >= lesson.exercises.length) return; [lesson.exercises[i], lesson.exercises[j]] = [lesson.exercises[j], lesson.exercises[i]]; open = j; render(); };
  const up = btn('↑', () => move(-1), 'ed-icon'); up.setAttribute('aria-label', 'Subir ejercicio ' + (i + 1));
  const down = btn('↓', () => move(1), 'ed-icon'); down.setAttribute('aria-label', 'Bajar ejercicio ' + (i + 1));
  const dup = btn('2×', () => { const c = structuredClone(ex); c.id = exerciseTemplate(ex.type, lesson.exercises.map(e => e.id)).id; lesson.exercises.splice(i + 1, 0, c); open = i + 1; render(); }, 'ed-icon'); dup.setAttribute('aria-label', 'Duplicar ejercicio ' + (i + 1));
  const del = btn('✕', () => { lesson.exercises.splice(i, 1); open = -1; render(); }, 'ed-icon'); del.setAttribute('aria-label', 'Eliminar ejercicio ' + (i + 1));
  const edit = btn(open === i ? 'Cerrar' : 'Editar', () => { open = open === i ? -1 : i; render(); });
  head.append(label, up, down, dup, del, edit); card.append(head);
  if (open === i) {
    const body = el('div');
    for (const k of Object.keys(ex)) if (k !== 'type') body.append(node(ex, k, () => refreshErrors()));
    const opt = el('div', undefined, 'ed-bar');
    for (const k of OPTIONAL) if (!(k in ex)) opt.append(btn('+ ' + (LABEL[k] || k), () => { ex[k] = k === 'difficulty' ? 2 : k === 'lang' ? lesson.lang : ''; render(); }));
    body.append(opt); card.append(body);
  }
  return card;
}

/** Generic form for any value: string, number, boolean, array or object (recursive). */
function node(obj, key, changed) {
  const v = obj[key];
  if (Array.isArray(v)) return listEditor(obj, key, changed);
  if (v && typeof v === 'object') { const g = el('fieldset', undefined, 'ed-group'); g.append(el('legend', typeof key === 'number' ? '#' + (key + 1) : (LABEL[key] || key))); for (const k of Object.keys(v)) g.append(node(v, k, changed)); return g; }
  return field(obj, key, changed);
}
function field(obj, key, changed) {
  const wrap = el('label', undefined, 'ed-field'); wrap.append(el('span', LABEL[key] || String(key)));
  const v = obj[key]; let input;
  if (SELECT[key]) { input = el('select'); for (const o of SELECT[key]) { const op = el('option', o); op.value = o; input.append(op); } input.value = v; input.onchange = () => { obj[key] = input.value; changed(); }; }
  else if (typeof v === 'boolean') { input = el('select'); for (const [t, val] of [['sí / verdadero', 'true'], ['no / falso', 'false']]) { const op = el('option', t); op.value = val; input.append(op); } input.value = String(v); input.onchange = () => { obj[key] = input.value === 'true'; changed(); }; }
  else if (typeof v === 'number') { input = el('input'); input.type = 'number'; input.step = 'any'; input.value = String(v); input.oninput = () => { const n = Number(input.value); obj[key] = input.value === '' || !Number.isFinite(n) ? v : n; changed(); }; }
  else { input = el(LONG.has(key) ? 'textarea' : 'input'); input.value = v ?? ''; input.oninput = () => { obj[key] = input.value; changed(); }; }
  wrap.append(input); return wrap;
}
function listEditor(obj, key, changed) {
  const arr = obj[key]; const g = el('fieldset', undefined, 'ed-group'); g.append(el('legend', (LABEL[key] || key) + ' (' + arr.length + ')'));
  arr.forEach((_, i) => {
    const row = el('div', undefined, 'ed-row');
    const item = node(arr, i, changed);
    if (item.firstChild?.tagName === 'SPAN') item.firstChild.textContent = String(i + 1);
    const rm = btn('✕', () => { arr.splice(i, 1); render(); }, 'ed-icon'); rm.setAttribute('aria-label', 'Quitar ' + (LABEL[key] || key) + ' ' + (i + 1));
    row.append(item, rm); g.append(row);
  });
  const add = btn('+ Añadir', () => { const last = arr[arr.length - 1]; arr.push(last === undefined ? '' : typeof last === 'object' ? structuredClone(last) : typeof last === 'number' ? last : ''); render(); });
  add.setAttribute('aria-label', 'Añadir a ' + (LABEL[key] || key)); g.append(add);
  return g;
}

function save() { saveDraft(structuredClone(lesson)); say('Guardado en este dispositivo · ' + new Date().toLocaleTimeString()); render(); say('Guardado en este dispositivo.'); }
function download() {
  const blob = new Blob([exportText(lesson)], { type: 'application/json' });
  const a = el('a'); a.href = URL.createObjectURL(blob); a.download = lesson.id + '.json'; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000); say('Descargado ' + lesson.id + '.json');
}
async function importFile(f) {
  if (!f) return;
  const { lessons, errors } = parseImport(await f.text());
  if (errors.length) return say('No se importó: ' + errors.slice(0, 3).join('; '));
  for (const l of lessons) saveDraft(l);
  lesson = structuredClone(lessons[0]); open = -1; render(); say('Importadas ' + lessons.length + ' lecciones.');
}
function preview() {
  const errors = validateLesson(lesson);
  if (errors.length) return say('Corrige los problemas antes de probar.');
  const layer = el('div', undefined, 'ed-preview'); document.body.append(layer);
  mountLesson(layer, structuredClone(lesson), { sound: id => sfx(id), speak: (t, l, o) => playSpeech(t, l, o), onExit: () => layer.remove(), assetBase: new URL('../', location.href).href });
}

start();
