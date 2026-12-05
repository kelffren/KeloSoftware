// Audio del KELO Visual Extraction Engine.
// Kenney «Interface Sounds» 1.0, CC0 (heart-lost, tap, and fallback for correct/wrong/finish).
// Lingo (t57u, owner-approved 2026-12-05): 9 files from sanidhyy/duolingo-clone @ d55da958,
// MIT LICENSE of that repo; README also credits Freesound and ElevenLabs. correct.wav and
// incorrect.wav were recoded to MP3 (same duration, 128 kbps stereo) for size; the rest are byte-identical.
// Lazy: nothing downloads until the first play().
const KENNEY = { repository: 'kenney.nl Interface Sounds 1.0 (mirror OpenGameArt)', commit: 'zip-sha256:f2193d072726d6758a5f7871b2dcc54dcce0d5c35c6f0a62f92549b327c81232', license: 'CC0-1.0', authorization: 'commercial', attribution: 'Kenney (www.kenney.nl), CC0 1.0. Crédito voluntario.' };
const LINGO = { repository: 'sanidhyy/duolingo-clone', commit: 'd55da9588f92f08b3c704bd7efbf0bf131c0e5ca', license: 'MIT', authorization: 'owner-approved', attribution: 'sanidhyy/duolingo-clone, licencia MIT (LICENSE) @ d55da9588f92f08b3c704bd7efbf0bf131c0e5ca. El dueño de KELO aprobó su uso el 2026-12-05 con esa licencia. El README también acredita Freesound (https://freesound.org/) y ElevenLabs (https://elevenlabs.io/). Conservar este aviso.' };
export const AUDIO = Object.freeze({
  'lingo.sfx.correct': { ...LINGO, file: 'lingo-correct.mp3', originalPath: 'public/correct.wav', hash: '19c5f2febf5b860f93ac9e903f9e40486e8323de1140b1bf4a52f8d401d858e1', recodedFrom: 'pcm_s16le stereo 44100 → mp3 128k' },
  'lingo.sfx.wrong': { ...LINGO, file: 'lingo-wrong.mp3', originalPath: 'public/incorrect.wav', hash: '29ed4d0d57e5a376240ae2b10ba8b10a7974c274356cc20a42e3973ba8412a13', recodedFrom: 'pcm_s16le stereo 44100 → mp3 128k' },
  'lingo.sfx.finish': { ...LINGO, file: 'lingo-finish.mp3', originalPath: 'public/finish.mp3', hash: '2aac70494cfb8e4442b815c9f8b9153ea55dda6626bd676d23cfe4a29a9a50dc' },
  'lingo.voice.boy': { ...LINGO, file: 'lingo-es-boy.mp3', originalPath: 'public/es_boy.mp3', hash: '27aa5c51dcd3efde973009aa139344e01006feb2d68a3ecb5e27d79b16810be4' },
  'lingo.voice.girl': { ...LINGO, file: 'lingo-es-girl.mp3', originalPath: 'public/es_girl.mp3', hash: '4bc0a4c6d821ced0e592891baaa335b6ab9c9dc1498e91645b2ee8dee6eb3a54' },
  'lingo.voice.man': { ...LINGO, file: 'lingo-es-man.mp3', originalPath: 'public/es_man.mp3', hash: 'f26870258c70af81495030205be0fdc295d8dfbfb255d5067905d0707bb824f0' },
  'lingo.voice.woman': { ...LINGO, file: 'lingo-es-woman.mp3', originalPath: 'public/es_woman.mp3', hash: '1bfb75bc7994f0a40eb6c46e8e95daf16665e26d9d13616fac6a546796b1b02d' },
  'lingo.voice.robot': { ...LINGO, file: 'lingo-es-robot.mp3', originalPath: 'public/es_robot.mp3', hash: '0c60834e33f023f647642f30baafe5ec957ed4f5441bbc3431c0eab3600bb9f2' },
  'lingo.voice.zombie': { ...LINGO, file: 'lingo-es-zombie.mp3', originalPath: 'public/es_zombie.mp3', hash: 'aa7f95db2e9126524e03ec3ebb7fe18c110c92ad740d9422a5105e4c68b03e0c' },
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
export const VOICES = Object.freeze(['boy', 'girl', 'man', 'woman', 'robot', 'zombie']);
export function playSound(id, { win = globalThis.window, muted = false, volume = 0.6, fallback } = {}) {
  if (muted || !win?.Audio) return Promise.resolve(false);
  const tryOne = key => {
    try {
      let a = players.get(key);
      if (!a) { a = new win.Audio(getAudioUrl(key)); a.preload = 'auto'; players.set(key, a); }
      a.volume = volume; a.currentTime = 0;
      const p = a.play();
      return p && p.then ? p.then(() => true, () => false) : Promise.resolve(true);
    } catch { return Promise.resolve(false); }
  };
  return tryOne(id).then(ok => ok || (fallback ? tryOne(fallback) : false));
}
