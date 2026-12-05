/**
 * @kelo/visual — biblioteca visual de KELO.
 *
 * Identificadores estables (`lingo.mascot`, `vocab.apple`). No dependen de la ruta upstream.
 * El catálogo (metadatos y licencia) es pequeño y estático. El markup SVG entra por grupos
 * (`characters`, `chrome`, `vocab`) solo cuando alguien llama a preload.
 *
 * Entrada: ver README.md. Prueba: `node --test tests/visual-extract.test.mjs`.
 */
import { CATALOG } from './catalog.js';
import { getAnimation, getDesignTokens, getSoundEffect, getTheme } from './theme.js';

const cache = new Map();
const loading = new Map();
const GROUPS = {
  characters: () => import('./groups/characters.js'),
  chrome: () => import('./groups/chrome.js'),
  vocab: () => import('./groups/vocab.js'),
};

function remember(mod) {
  for (const [id, asset] of Object.entries(mod.assets)) cache.set(id, asset);
}

/** Carga un grupo. La segunda llamada reutiliza la misma promesa. */
export function preloadGroup(name) {
  if (!GROUPS[name]) throw new RangeError('Grupo visual desconocido: ' + name);
  if (!loading.has(name)) loading.set(name, GROUPS[name]().then(remember));
  return loading.get(name);
}

/** Grupos que usan KeloLingo y la práctica visual de Academy. No carga el resto de la biblioteca. */
export function preloadPractice() {
  return Promise.all(['characters', 'chrome', 'vocab'].map(preloadGroup));
}

export function listVisualAssets() {
  return Object.keys(CATALOG.assets);
}

export function getAssetLicense(id) {
  const meta = CATALOG.assets[id];
  if (!meta) throw new RangeError('Recurso visual desconocido: ' + id);
  return { id, license: meta.license, authorization: meta.authorization, attribution: meta.attribution, repository: meta.repository, commit: meta.commit, hash: meta.hash };
}

function cached(id) {
  const asset = cache.get(id);
  if (!asset) throw new Error(`El recurso ${id} no está en memoria. Llama antes a preloadPractice() o preloadGroup().`);
  if (asset.authorization === 'unknown' || asset.authorization === 'denied') throw new Error('Recurso no publicable: ' + id);
  return asset;
}

/** Metadatos + markup. Exige preload del grupo. */
export function getVisualAsset(id) { return cached(id); }
export function getIllustration(id) {
  const asset = cached(id);
  if (asset.type !== 'illustration' && asset.type !== 'icon') throw new RangeError('No es una ilustración: ' + id);
  return asset.markup;
}

/** Elemento SVG a partir de markup propio ya autorizado. No interpreta HTML arbitrario de fuera del catálogo. */
export function illustrationElement(id, label, doc = globalThis.document) {
  const holder = doc.createElement('span');
  holder.className = 'kelo-visual';
  holder.innerHTML = getIllustration(id);
  const svg = holder.firstElementChild;
  if (label && svg) svg.setAttribute('aria-label', label);
  if (id.startsWith('vocab.') && svg) svg.classList.add('kelo-visual-ink');
  return holder;
}

/**
 * Componente visual mínimo: rejilla de elección por imagen.
 * Recibe { prompt, options:[{id, label, correct}], onPick }.
 * Devuelve el contenedor. No habla con red ni con cuentas.
 */
export function getVisualComponent(id) {
  if (id !== 'picture-choice') throw new RangeError('Componente visual desconocido: ' + id);
  return { id, mount: mountPictureChoice, license: 'UNLICENSED', origin: 'Componente KELO; las imágenes salen de getIllustration.' };
}

export function mountPictureChoice(parent, { prompt, options, onPick, doc = parent.ownerDocument }) {
  const box = doc.createElement('div');
  box.className = 'kelo-picture-choice';
  const title = doc.createElement('p');
  title.className = 'kelo-picture-prompt';
  title.textContent = prompt;
  const grid = doc.createElement('div');
  grid.className = 'kelo-picture-grid';
  for (const option of options) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'kelo-picture-option';
    button.append(illustrationElement(option.id, option.label, doc));
    const caption = doc.createElement('span');
    caption.textContent = option.label;
    button.append(caption);
    button.onclick = () => onPick?.({ ...option, correct: !!option.correct });
    grid.append(button);
  }
  box.append(title, grid);
  parent.append(box);
  return box;
}

export { getTheme, getDesignTokens, getAnimation, getSoundEffect, CATALOG };
export { AUDIO, audioIds, getAudioUrl, getAudioLicense, playSound, VOICES } from './audio.js';
export { SPEECH, listSpeechClips, getSpeechClip, getSpeechUrl, playSpeech, unlockAudio } from './speech.js';
