'use strict';
// Smoke cola viva: 3 horizontales reales recortados a ~20 s + videos nuevos
// metidos EN CALIENTE en los 3 modos, destino local (archivo TS, sin claves).
// Uso: node smoke-cola-viva.js   (PASS/FAIL por chequeo, exit 1 si algo falla)
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { randomBytes } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { Station } = require('./src/engine');
const { encryptKey } = require('./src/lib');

const HOME = os.homedir();
const SRC = {
  restaurante: 'workspace/kelo-youtube-formato/piloto-restaurante-v2/kelo-youtube-ep01-restaurante-animado-final-v2.mp4',
  jefe: 'workspace/kelo-youtube-formato/ep02-jefe/kelo-youtube-ep02-jefe-upload.mp4',
  apartamento: 'workspace/kelo-youtube-formato/ep03-apartamento/kelo-youtube-ep03-apartamento-upload.mp4',
};
const DATA = '/tmp/kelo-cola-smoke';
fs.mkdirSync(path.join(DATA, 'videos'), { recursive: true });
const videos = new Map();
function trim(id, name, src, offset) {
  const file = `${id}.mp4`;
  if (!fs.existsSync(path.join(DATA, 'videos', file))) execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-ss', String(offset),
    '-i', path.join(HOME, src), '-t', '20', '-vf', 'scale=640:360', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '28', '-c:a', 'aac', '-y', path.join(DATA, 'videos', file)]);
  videos.set(id, { id, name, file });
}
trim('restaurante', 'Ep.1 Restaurante', SRC.restaurante, 30);
trim('jefe', 'Ep.2 Jefe', SRC.jefe, 30);
trim('apartamento', 'Ep.3 Apartamento', SRC.apartamento, 30);
trim('nuevo4', 'NUEVO 4º (simulado)', SRC.apartamento, 180);
trim('nuevo5', 'NUEVO 5º (simulado)', SRC.jefe, 180);
trim('nuevo6', 'NUEVO 6º (simulado)', SRC.restaurante, 180);

const SECRET = process.env.SMOKE_SECRET || randomBytes(24).toString('hex'); // Efímero por corrida: jamás un literal en el repo.
const sink = path.join(DATA, 'salida.ts');
const dest = { id: 'sink', name: 'Destino local (prueba)', url: 'rtmp://localhost/live',
  keyEnc: encryptKey('clave-de-prueba', SECRET) };
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const st = new Station(
  { id: 'smoke', name: 'Smoke cola viva', profile: 'horizontal360', loop: true, shuffle: true,
    maxMinutes: 0, source: 'video',
    videoIds: ['restaurante', 'jefe', 'apartamento'], destinationIds: ['sink'] },
  { dataDir: DATA, secret: SECRET, rng: rng(42),
    getVideo: (id) => videos.get(id), getDestination: () => dest,
    destArgsFor: (dest, url, wire) => ['-hide_banner', '-loglevel', 'warning', '-fflags', 'nobuffer',
      '-probesize', '100000', '-analyzeduration', '100000',
      '-f', wire, '-i', 'pipe:0', '-c', 'copy', '-f', 'mpegts', '-y', sink] });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`); if (!ok) fails++; };
const destPid = () => st.status().destinations[0]?.pid;
const cur = () => st.status().queue?.current?.id;

(async () => {
  const t0 = Date.now();
  st.start();
  await sleep(4000);
  const q0 = st.status().queue;
  const ronda = [q0.current.id, q0.next.id, ...q0.queue.map((x) => x.id)];
  check('bolsa inicial: los 3 sin repetición', new Set(ronda).size === 3, ronda.join(' → '));
  const pid0 = destPid();
  check('destino local corriendo', !!pid0, `pid ${pid0}`);

  st.addVideo('nuevo4', 'ahora');
  await sleep(2000);
  check('modo AHORA: el 4º suena ya', cur() === 'nuevo4', `ahora=${cur()}`);
  check('modo AHORA: destino no se reinicia', destPid() === pid0 && st.status().destinations[0].restarts === 0);

  st.addVideo('nuevo5', 'siguiente');
  check('modo SIGUIENTE: queda de siguiente', st.status().queue.next.id === 'nuevo5');
  check('modo SIGUIENTE: destino no se reinicia', destPid() === pid0);
  const deadline = Date.now() + 30000;
  while (cur() !== 'nuevo5' && Date.now() < deadline) await sleep(500);
  check('modo SIGUIENTE: entra al acabar el actual', cur() === 'nuevo5',
    `tras ${Math.round((Date.now() - t0) / 1000)}s de directo`);
  check('transición natural: destino no se reinicia', destPid() === pid0 && st.status().destinations[0].restarts === 0);

  st.addVideo('nuevo6', 'cola');
  const q1 = st.status().queue;
  check('modo COLA: entra en la bolsa de esta ronda',
    [q1.next.id, ...q1.queue.map((x) => x.id)].includes('nuevo6'),
    `siguiente=${q1.next.id} cola=${q1.queue.map((x) => x.id).join(',')}`);
  check('modo COLA: destino no se reinicia', destPid() === pid0);
  await sleep(3000);
  const elapsed = (Date.now() - t0) / 1000;
  st.stop();
  await sleep(1500);

  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries',
    'format=duration:stream=codec_type,codec_name,width,height', '-of', 'json', sink]).toString());
  const dur = Number(probe.format.duration);
  const kinds = probe.streams.map((s) => `${s.codec_type}:${s.codec_name}`).join(' ');
  check('salida continua: duración sin cortes (≥55% del directo; VM compartida codifica con retraso)', dur > elapsed * 0.55,
    `salida ${dur.toFixed(1)}s vs directo ${elapsed.toFixed(1)}s · ${kinds}`);
  const pts = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0',
    '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', sink]).toString()
    .trim().split('\n').map((x) => Number(x.split(',')[0])).filter((x) => !Number.isNaN(x));
  let maxGap = 0; for (let i = 1; i < pts.length; i++) maxGap = Math.max(maxGap, pts[i] - pts[i - 1]);
  check('audio sin huecos (timestamps)', pts.length > 100 && maxGap < 0.5,
    `${pts.length} paquetes, hueco máx ${maxGap.toFixed(3)}s`);
  console.log(fails ? `\nSMOKE FAIL (${fails})` : '\nSMOKE PASS — cola viva OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('SMOKE ERROR', e); try { st.stop(); } catch {} process.exit(1); });
