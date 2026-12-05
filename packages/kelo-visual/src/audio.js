// Audio autorizado del KELO Visual Extraction Engine (t56u). Fuente: Kenney «Interface Sounds» 1.0, CC0 1.0
// (License.txt del paquete), descargado de https://opengameart.org/sites/default/files/kenney_interfaceSounds.zip
// (sha256 del zip f2193d072726d6758a5f7871b2dcc54dcce0d5c35c6f0a62f92549b327c81232). Recodificado a MP3 mono 64 kbps para Safari/iOS. Los wav/mp3 de Lingo siguen en
// quarantine/visual (licencia por archivo desconocida); estos los sustituyen. Carga perezosa: nada se descarga
// hasta el primer play().
const KENNEY = { repository: 'kenney.nl Interface Sounds 1.0 (mirror OpenGameArt)', commit: 'zip-sha256:f2193d072726d6758a5f7871b2dcc54dcce0d5c35c6f0a62f92549b327c81232', license: 'CC0-1.0', authorization: 'commercial', attribution: 'Kenney (www.kenney.nl), CC0 1.0. Crédito voluntario.' };
export const AUDIO = Object.freeze({
  'kelo.sfx.correct': { ...KENNEY, file: 'correct.mp3', originalPath: 'Audio/confirmation_001.ogg', hash: '0b2bf8a94aaaef00ba98b4dd8cc3ed6b48d5c6360aeeccf5a6f5b876295c9582', substituteFor: 'sanidhyy/duolingo-clone public/correct.wav' },
  'kelo.sfx.wrong': { ...KENNEY, file: 'wrong.mp3', originalPath: 'Audio/error_006.ogg', hash: '4b06bc85d638a715b4e789e10c6075ab4056ebf5540596bfb4df388668754022', substituteFor: 'sanidhyy/duolingo-clone public/incorrect.wav' },
  'kelo.sfx.finish': { ...KENNEY, file: 'finish.mp3', originalPath: 'Audio/maximize_006.ogg + Audio/confirmation_003.ogg (mezcla KELO)', hash: '6e122ba68b9e5d9a075f12826e2687f3d1149ab6ef9be5576642587e25deb62d', substituteFor: 'sanidhyy/duolingo-clone public/finish.mp3' },
  'kelo.sfx.heart-lost': { ...KENNEY, file: 'heart-lost.mp3', originalPath: 'Audio/error_008.ogg', hash: 'ad9b246772adca0501d7949100357ad763e01037257c25c28d7abd61897bb512', substituteFor: null },
  'kelo.sfx.tap': { ...KENNEY, file: 'tap.mp3', originalPath: 'Audio/click_002.ogg (+120 ms de silencio)', hash: 'f04930aca065a35e4c8ceec2ba0f1a5cbfbf8763792949f5f4954421e771fa49', substituteFor: null },
});
export const audioIds = () => Object.keys(AUDIO);
export function getAudioLicense(id) {
  const a = AUDIO[id]; if (!a) throw new RangeError('Audio desconocido: ' + id);
  return { id, license: a.license, authorization: a.authorization, attribution: a.attribution, repository: a.repository, commit: a.commit, originalPath: a.originalPath, hash: a.hash };
}
export function getAudioUrl(id, base = new URL('./audio/', import.meta.url)) {
  const a = AUDIO[id]; if (!a) throw new RangeError('Audio desconocido: ' + id);
  return new URL(a.file, base).href;
}
const players = new Map();
/** Reproduce un efecto. Devuelve una promesa que resuelve true si sonó; false si está silenciado, no hay Audio o falló (el llamador usa su respaldo). */
export function playSound(id, { win = globalThis.window, muted = false, volume = 0.6 } = {}) {
  if (muted || !win?.Audio) return Promise.resolve(false);
  try {
    let a = players.get(id);
    if (!a) { a = new win.Audio(getAudioUrl(id)); a.preload = 'auto'; players.set(id, a); }
    a.volume = volume; a.currentTime = 0;
    const p = a.play();
    return p && p.then ? p.then(() => true, () => false) : Promise.resolve(true);
  } catch { return Promise.resolve(false); }
}
