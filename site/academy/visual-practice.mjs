// Práctica visual de Academy. Reutiliza @kelo/visual (las mismas ilustraciones que KeloLingo).
// No es un curso distinto: una ronda corta de vocabulario con imágenes CC-BY, guardada en este navegador.
import { getVisualComponent, preloadPractice } from '../shared/kelo-visual/src/index.js';

export const ROUND = {
  prompt: '¿Cuál es «the dog»?',
  options: [
    { id: 'vocab.cat', label: 'the cat', correct: false },
    { id: 'vocab.dog', label: 'the dog', correct: true },
    { id: 'vocab.house', label: 'the house', correct: false },
  ],
};
const KEY = 'kelo-visual-practice';

/** Monta la ronda. Devuelve el contenedor. El resultado queda en localStorage. */
export function mountVisualPractice(parent, storage = globalThis.localStorage, doc = parent.ownerDocument) {
  const host = doc.createElement('section');
  host.className = 'card visual-practice';
  const title = doc.createElement('h2');
  title.textContent = 'Práctica visual';
  const note = doc.createElement('p');
  note.className = 'muted';
  note.textContent = 'Ilustraciones CC-BY de game-icons.net (atribución en la biblioteca visual). El resultado se guarda solo en este navegador.';
  const status = doc.createElement('p');
  status.className = 'muted';
  status.setAttribute('role', 'status');
  host.append(title, note, status);
  parent.append(host);
  preloadPractice().then(() => {
    getVisualComponent('picture-choice').mount(host, {
      ...ROUND,
      doc,
      onPick(option) {
        const ok = option.correct === true;
        status.textContent = ok ? 'Correcto. La imagen corresponde a «the dog».' : 'Esa no es. Busca al perro.';
        try { storage?.setItem(KEY, JSON.stringify({ ok, id: option.id, at: Date.now() })); } catch { /* el aviso de modo invitado ya existe */ }
      },
    });
  }).catch(err => { status.textContent = 'No se pudieron cargar las ilustraciones. ' + (err?.message || ''); });
  return host;
}
