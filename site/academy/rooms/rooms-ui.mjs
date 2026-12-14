// KELO Global Rooms — sala estilo videollamada. Conserva: motor local-voice, intérprete, DataChannel
// kelo-interventions, guardar frases y piloto (señalización por código, $0 sin servidor).
import { WebRTCRoomTransport, ROOMS } from '../../shared/engines/local-voice/transport/room-transport.mjs';
import { SystemTTSProvider } from '../../shared/engines/local-voice/providers/tts.mjs';
import { gridFor, initials, formatDuration, pickActive, sanitizeControl } from './rooms-layout.mjs';
import { MeshRoomTransport } from './mesh-transport.mjs';
import { RoomsApiClient, normalizeCode, prettyCode, roomLink, codeFromUrl, apiBaseFrom } from './rooms-net.mjs';

const $ = (id) => document.getElementById(id);
const ICONS = {
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg>',
  'mic-off': '<svg viewBox="0 0 24 24"><path d="M3 3l18 18"/><path d="M9 9v2a3 3 0 0 0 5 2.2M15 9.3V5a3 3 0 0 0-5.7-1.3"/><path d="M5 11a7 7 0 0 0 11.3 5.5M19 11a7 7 0 0 1-.6 2.8M12 18v4"/></svg>',
  video: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="M16 10l6-3v10l-6-3z"/></svg>',
  'video-off': '<svg viewBox="0 0 24 24"><path d="M3 3l18 18"/><path d="M16 11V8a2 2 0 0 0-2-2H7M2 8v8a2 2 0 0 0 2 2h10"/><path d="M16 10l6-3v10l-3.5-1.8"/></svg>',
  users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z"/></svg>',
  share: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4M12 13V8M9.5 10.5L12 8l2.5 2.5"/></svg>',
  smile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M8 14a4.5 4.5 0 0 0 8 0M9 9.5h.01M15 9.5h.01"/></svg>',
  globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></svg>',
  speaker: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="12" rx="2"/><rect x="3" y="18" width="5" height="3" rx="1"/><rect x="10" y="18" width="5" height="3" rx="1"/><rect x="17" y="18" width="4" height="3" rx="1"/></svg>',
  cc: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M10 10.5a2.5 2.5 0 1 0 0 3M17 10.5a2.5 2.5 0 1 0 0 3"/></svg>',
  'user-plus': '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6"/></svg>',
  caret: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
const icon = (n) => ICONS[n] || '';

/* ---------------- estado ---------------- */
const S = {
  stream: null, micOn: true, camOn: true, hasAudio: false, hasVideo: false,
  name: '', roomId: 'beginners-english', joinedAt: 0, inCall: false,
  view: 'gallery', pinned: null, captions: true,
  transport: null, peers: new Map(), code: null, sinkId: null, unread: 0, panel: null, sharing: null, levels: {}, active: { id: 'me', since: 0, lastVoice: 0 },
  translating: false, pendingInvite: null,
};
const rooms = ROOMS;
// Modo de audio REAL: solo es «traducida» mientras el intérprete está capturando con ese modo seleccionado
const effMode = () => (capture && $('mode').value === 'translated' ? 'translated' : 'natural');
let capture = null;
let timerId = 0, meterId = 0, analysers = {}, audioCtx = null;

/* ---------------- utilidades ---------------- */
function toast(msg, ms = 3200) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.id); toast.id = setTimeout(() => (t.hidden = true), ms); }
const log = (m) => { const d = document.createElement('div'); const s = document.createElement('small'); s.textContent = m; d.append(s); $('roomLog').append(d); };
function setIcon(el, name) { el.innerHTML = icon(name); }
document.querySelectorAll('[data-i]').forEach((e) => setIcon(e, e.dataset.i));

/* ---------------- medios locales ---------------- */
async function getMedia() {
  const tries = [{ audio: true, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } }, { audio: true }, { video: true }];
  for (const c of tries) { try { return await navigator.mediaDevices.getUserMedia(c); } catch (e) { S.mediaError = e; } }
  return null;
}
async function startPreview() {
  if (!navigator.mediaDevices?.getUserMedia) { $('lobbyMsg').textContent = 'Este navegador no permite cámara/micrófono. Puedes unirte igualmente para chatear y usar el intérprete.'; return; }
  const s = await getMedia();
  if (!s) { $('lobbyMsg').textContent = 'Sin acceso a cámara ni micrófono. Revisa los permisos del navegador; puedes unirte igualmente.'; refreshLobby(); return; }
  S.stream = s; S.hasAudio = s.getAudioTracks().length > 0; S.hasVideo = s.getVideoTracks().length > 0;
  $('preview').srcObject = s; $('preview').play?.().catch(() => {});
  $('lobbyMsg').textContent = S.hasVideo && S.hasAudio ? 'Cámara y micrófono listos.' : S.hasAudio ? 'Solo micrófono disponible (sin cámara).' : 'Solo cámara disponible (sin micrófono).';
  applyTracks(); refreshLobby(); startMeter('me', s);
}
function applyTracks() {
  S.stream?.getAudioTracks().forEach((t) => (t.enabled = S.micOn));
  S.stream?.getVideoTracks().forEach((t) => { if (!S.sharing) t.enabled = S.camOn; });
}
function refreshLobby() {
  const mic = $('lobbyMic'), cam = $('lobbyCam');
  mic.setAttribute('aria-pressed', String(S.micOn && S.hasAudio)); setIcon(mic, S.micOn && S.hasAudio ? 'mic' : 'mic-off'); mic.disabled = !S.hasAudio;
  cam.setAttribute('aria-pressed', String(S.camOn && S.hasVideo)); setIcon(cam, S.camOn && S.hasVideo ? 'video' : 'video-off'); cam.disabled = !S.hasVideo;
  const off = !(S.camOn && S.hasVideo);
  $('preview').classList.toggle('off', off); $('previewAvatar').hidden = !off;
  $('previewInitials').textContent = initials($('nameInput').value || 'Tú');
}
$('lobbyMic').onclick = () => { S.micOn = !S.micOn; applyTracks(); refreshLobby(); };
$('lobbyCam').onclick = () => { S.camOn = !S.camOn; applyTracks(); refreshLobby(); };
$('nameInput').addEventListener('input', refreshLobby);

/* ---------------- detección de voz (nivel de audio) ---------------- */
function ctx() { if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } audioCtx?.state === 'suspended' && audioCtx.resume().catch(() => {}); return audioCtx; }
function startMeter(id, stream) {
  const c = ctx(); if (!c || !stream?.getAudioTracks().length) return;
  stopMeter(id);
  try { const src = c.createMediaStreamSource(new MediaStream(stream.getAudioTracks())); const an = c.createAnalyser(); an.fftSize = 512; src.connect(an); analysers[id] = { an, src, buf: new Uint8Array(an.fftSize) }; } catch {}
  if (!meterId) meterId = setInterval(sampleLevels, 120);
}
function stopMeter(id) { const a = analysers[id]; if (a) { try { a.src.disconnect(); } catch {} delete analysers[id]; delete S.levels[id]; } }
function sampleLevels() {
  for (const [id, a] of Object.entries(analysers)) {
    a.an.getByteTimeDomainData(a.buf); let sum = 0; for (const v of a.buf) { const x = (v - 128) / 128; sum += x * x; }
    let lv = Math.sqrt(sum / a.buf.length); if (id === 'me' && (!S.micOn || S.translating === 'hold')) lv = 0; if (id !== 'me' && S.peers.get(id) && !S.peers.get(id).mic) lv = 0;
    S.levels[id] = lv;
  }
  const lm = $('lobbyMeter'); if (lm && !S.inCall) lm.style.width = Math.min(100, Math.round((S.levels.me || 0) * 600)) + '%';
  if (!S.inCall) return;
  const now = Date.now();
  S.active = pickActive(S.levels, S.active, now, { peers: [...S.peers.keys()] });
  for (const id of ['me', ...S.peers.keys()]) {
    const t = tileEl(id); if (!t) continue;
    const speaking = (S.levels[id] || 0) > 0.02;
    t.classList.toggle('speaking', speaking);
    t.classList.toggle('translating', speaking && id === 'me' && !!S.translating);
  }
  if (S.view === 'speaker' && !S.pinned && S.peers.size && layoutKey() !== S.lastLayoutKey) renderTiles();
}

/* ---------------- tiles ---------------- */
const tiles = {};
const tileEl = (id) => tiles[id]?.el;
function makeTile(id) {
  const el = document.createElement('div'); el.className = 'tile ' + (id === 'me' ? 'me' : 'peer'); el.dataset.peer = id; el.dataset.testid = 'tile-' + id; el.setAttribute('data-testid', 'tile-' + id);
  const v = document.createElement('video'); v.playsInline = true; v.autoplay = true; v.muted = true; v.setAttribute('playsinline', '');
  const av = document.createElement('div'); av.className = 'avatar'; const sp = document.createElement('span'); av.append(sp);
  const np = document.createElement('div'); np.className = 'nameplate'; const mic = document.createElement('span'); mic.className = 'mic'; mic.innerHTML = icon('mic-off'); const nm = document.createElement('span'); nm.className = 'nm'; np.append(mic, nm);
  const badge = document.createElement('span'); badge.className = 'kelo-badge'; badge.hidden = true;
  el.append(v, av, badge, np);
  el.onclick = () => { if (S.view !== 'speaker' || !S.peers.size) return; S.pinned = S.pinned === id ? null : id; renderTiles(); toast(S.pinned ? 'Fijado: ' + peerName(id) : 'Hablante automático'); };
  tiles[id] = { el, v, sp, nm, badge };
  return tiles[id];
}
function paintTile(id) {
  const T = tiles[id] || makeTile(id); const me = id === 'me';
  const P = me ? null : (S.peers.get(id) || newPeerInfo()); const name = me ? S.name + ' (Tú)' : P.name; T.nm.textContent = name; T.sp.textContent = initials(me ? S.name : P.name);
  const camOn = me ? (!!S.sharing || (S.camOn && S.hasVideo)) : (P.cam && !!P.stream?.getVideoTracks?.().length);
  const micOn = me ? (S.micOn && S.hasAudio) : P.mic;
  T.el.classList.toggle('cam-off', !camOn); T.el.classList.toggle('muted', !micOn);
  T.el.classList.toggle('sharing', me ? !!S.sharing : !!P.share);
  T.v.classList.toggle('share', me && !!S.sharing);
  const src = me ? (S.sharing && S.localView ? S.localView : S.stream) : (P.stream || null);
  T.el.classList.toggle('hand', me ? !!S.hand : !!P.hand);
  if (!me) T.el.dataset.q = P.q || ''; T.el.title = !me && P.q === 'bad' ? 'Conexión débil' : '';
  if (T.v.srcObject !== src) { T.v.srcObject = src; T.v.play?.().catch(() => {}); }
  const mode = me ? effMode() : P.audioMode;
  T.badge.hidden = !mode; if (mode) { T.badge.textContent = mode === 'translated' ? 'VOZ TRADUCIDA' : 'VOZ NATURAL'; T.badge.classList.toggle('trad', mode === 'translated'); }
}
const layoutKey = () => [S.view, [...S.peers.keys()].join(','), S.pinned, S.active.id].join('|');
function renderTiles() {
  const ids = ['me', ...S.peers.keys()];
  ids.forEach(paintTile);
  for (const id of Object.keys(tiles)) if (!ids.includes(id)) { tiles[id].el.remove(); delete tiles[id]; }
  const stage = $('stage'), n = ids.length; stage.dataset.n = String(n); stage.dataset.view = S.view; S.lastLayoutKey = layoutKey();
  const portrait = stage.clientHeight > stage.clientWidth;
  const g = gridFor(n, portrait); $('gallery').style.setProperty('--cols', g.cols); $('gallery').style.setProperty('--rows', g.rows);
  if (S.view === 'gallery') ids.forEach((id) => $('gallery').append(tiles[id].el));
  else {
    const main = S.pinned && ids.includes(S.pinned) ? S.pinned : (ids.includes(S.active.id) ? S.active.id : ids[0]);
    $('spkMain').replaceChildren(tiles[main].el); $('strip').replaceChildren(...ids.filter((i) => i !== main).map((i) => tiles[i].el));
  }
  ids.forEach((id) => tiles[id].v.play?.().catch(() => {}));
  renderPeople(); paintBar();
}
new ResizeObserver(() => { if (S.inCall) { const st = $('stage'); const g = gridFor(1 + S.peers.size, st.clientHeight > st.clientWidth); $('gallery').style.setProperty('--cols', g.cols); $('gallery').style.setProperty('--rows', g.rows); } }).observe(document.body);

/* ---------------- barra, vistas, paneles ---------------- */
function paintBar() {
  const mic = $('btnMic'); const micOn = S.micOn && S.hasAudio;
  mic.setAttribute('aria-pressed', String(micOn)); mic.querySelector('.ico').innerHTML = icon(micOn ? 'mic' : 'mic-off'); mic.querySelector('.lbl').textContent = micOn ? 'Silenciar' : 'Reactivar';
  const cam = $('btnCam'); const camOn = S.camOn && S.hasVideo;
  cam.setAttribute('aria-pressed', String(camOn)); cam.querySelector('.ico').innerHTML = icon(camOn ? 'video' : 'video-off'); cam.querySelector('.lbl').textContent = camOn ? 'Detener video' : 'Iniciar video';
  $('btnShare').querySelector('.lbl').textContent = S.sharing ? 'Dejar de compartir' : 'Compartir';
  $('btnShare').classList.toggle('on', !!S.sharing);
  const count = 1 + S.peers.size; $('peopleBadge').textContent = count; $('peopleCount').textContent = count;
  ['btnPeople', 'btnChat', 'btnInterp'].forEach((id) => $(id).classList.toggle('on', S.panel === { btnPeople: 'people', btnChat: 'chat', btnInterp: 'interp' }[id]));
  const v = $('viewBtn'); const spk = S.view === 'speaker'; v.innerHTML = icon(spk ? 'grid' : 'speaker') + '<span>' + (spk ? 'Galería' : 'Vista de hablante') + '</span>'; v.setAttribute('aria-pressed', String(spk));
  $('moreViewTxt').textContent = spk ? 'Vista de galería' : 'Vista de hablante'; $('moreCapTxt').textContent = S.captions ? 'Ocultar subtítulos' : 'Mostrar subtítulos';
}
function initBarIcons() {
  $('btnPeople').querySelector('.ico').innerHTML = icon('users'); $('btnChat').querySelector('.ico').innerHTML = icon('chat'); $('btnShare').querySelector('.ico').innerHTML = icon('share');
  $('btnReact').querySelector('.ico').innerHTML = icon('smile'); $('btnInterp').querySelector('.ico').innerHTML = icon('globe'); $('btnMore').querySelector('.ico').innerHTML = icon('more');
  $('micCaret').innerHTML = icon('caret'); $('camCaret').innerHTML = icon('caret'); $('secBtn').innerHTML = icon('lock');
  document.querySelectorAll('[data-close]').forEach((b) => (b.innerHTML = icon('x')));
}
function openPanel(name) {
  S.panel = name === S.panel ? null : name; closeMenus();
  $('side').hidden = !S.panel; document.querySelectorAll('.panel').forEach((p) => (p.hidden = p.dataset.panel !== S.panel));
  if (S.panel === 'chat') { S.unread = 0; $('chatBadge').hidden = true; setTimeout(() => $('chatInput').focus(), 50); }
  if (S.panel === 'interp') probeTier();
  paintBar(); requestAnimationFrame(() => renderTiles());
}
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => openPanel(S.panel)));
$('btnPeople').onclick = () => openPanel('people'); $('btnChat').onclick = () => openPanel('chat'); $('btnInterp').onclick = () => openPanel('interp');
function toggleView() { S.view = S.view === 'gallery' ? 'speaker' : 'gallery'; S.pinned = null; closeMenus(); renderTiles(); }
$('viewBtn').onclick = toggleView;
$('secBtn').onclick = () => { const p = $('secPop'); p.hidden = !p.hidden; $('secBtn').setAttribute('aria-expanded', String(!p.hidden)); };
function closeMenus() { ['devMenu', 'reactMenu', 'moreMenu'].forEach((m) => ($(m).hidden = true)); }
document.addEventListener('click', (e) => { if (!e.target.closest('.menu,#btnMore,#btnReact,.caret')) closeMenus(); if (!e.target.closest('#secPop,#secBtn')) $('secPop').hidden = true; });

/* micrófono / cámara */
function toggleMic() { if (!S.hasAudio) return toast('No hay micrófono disponible'); S.micOn = !S.micOn; localStorage.setItem('kelo-rooms-av', +S.micOn + ',' + +S.camOn); applyTracks(); renderTiles(); sendState(); if (live.on) { S.micOn ? startRec() : stopRec(); paintLive(); } }
function toggleCam() { if (!S.hasVideo) return toast('No hay cámara disponible'); if (S.sharing) return toast('Deja de compartir pantalla para cambiar la cámara'); S.camOn = !S.camOn; localStorage.setItem('kelo-rooms-av', +S.micOn + ',' + +S.camOn); applyTracks(); renderTiles(); sendState(); }
$('btnMic').onclick = toggleMic; $('btnCam').onclick = toggleCam;
async function deviceMenu(kind, anchor) {
  if (!$('devMenu').hidden && $('devMenu').dataset.kind === kind) return closeMenus();
  closeMenus(); const m = $('devMenu'); m.dataset.kind = kind; m.replaceChildren();
  let devs = []; try { devs = await navigator.mediaDevices.enumerateDevices(); } catch {}
  const want = kind === 'mic' ? 'audioinput' : 'videoinput'; const cur = (kind === 'mic' ? S.stream?.getAudioTracks() : S.stream?.getVideoTracks())?.[0]?.getSettings?.().deviceId;
  const h = document.createElement('h4'); h.textContent = kind === 'mic' ? 'Seleccionar micrófono' : 'Seleccionar cámara'; m.append(h);
  const list = devs.filter((d) => d.kind === want);
  if (!list.length) { const p = document.createElement('p'); p.className = 'fine'; p.style.margin = '8px 10px'; p.textContent = 'No se encontraron dispositivos.'; m.append(p); }
  list.forEach((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = d.label || (kind === 'mic' ? 'Micrófono ' : 'Cámara ') + (i + 1); if (d.deviceId === cur) b.classList.add('sel'); b.onclick = () => { closeMenus(); switchDevice(kind, d.deviceId); }; m.append(b); });
  if (kind === 'mic' && typeof $('remoteAudio').setSinkId === 'function') {
    let outs = devs.filter((d) => d.kind === 'audiooutput'); if (outs.length) { const h2 = document.createElement('h4'); h2.textContent = 'Seleccionar altavoz'; m.append(h2); outs.forEach((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = d.label || 'Altavoz ' + (i + 1); b.onclick = () => { closeMenus(); S.sinkId = d.deviceId; Promise.all([$('remoteAudio'), ...document.querySelectorAll('audio[data-peer]')].map((a) => a.setSinkId?.(d.deviceId))).then(() => toast('Altavoz cambiado'), () => toast('No se pudo cambiar el altavoz')); }; m.append(b); }); }
  }
  const r = anchor.getBoundingClientRect(); const cr = $('call').getBoundingClientRect(); m.hidden = false; m.style.left = Math.max(8, Math.min(r.left - cr.left, cr.width - m.offsetWidth - 8)) + 'px';
}
async function switchDevice(kind, deviceId) {
  try {
    const ns = await navigator.mediaDevices.getUserMedia(kind === 'mic' ? { audio: { deviceId: { exact: deviceId } } } : { video: { deviceId: { exact: deviceId } } });
    const nt = (kind === 'mic' ? ns.getAudioTracks() : ns.getVideoTracks())[0]; const old = (kind === 'mic' ? S.stream.getAudioTracks() : S.stream.getVideoTracks())[0];
    nt.enabled = kind === 'mic' ? S.micOn : (S.sharing ? true : S.camOn);
    if (old) { S.stream.removeTrack(old); old.stop(); } S.stream.addTrack(nt);
    if (!(kind === 'cam' && S.sharing)) await S.transport?.replaceTrack?.(nt.kind, nt);
    if (kind === 'mic') startMeter('me', S.stream); $('preview').srcObject = S.stream; renderTiles(); toast(kind === 'mic' ? 'Micrófono cambiado' : 'Cámara cambiada');
  } catch (e) { toast('No se pudo cambiar el dispositivo'); }
}
$('micCaret').onclick = (e) => { e.stopPropagation(); deviceMenu('mic', e.currentTarget); }; $('camCaret').onclick = (e) => { e.stopPropagation(); deviceMenu('cam', e.currentTarget); };

/* compartir pantalla */
async function toggleShare() {
  if (S.sharing) return stopShare();
  if (!navigator.mediaDevices?.getDisplayMedia) return toast('Este dispositivo no permite compartir pantalla (iPhone/Safari móvil no lo soporta).');
  try {
    const ds = await navigator.mediaDevices.getDisplayMedia({ video: true }); const t = ds.getVideoTracks()[0];
    S.sharing = { track: t, prev: S.stream.getVideoTracks()[0] || null }; t.onended = () => stopShare();
    if (S.transport?.replaceTrack) await S.transport.replaceTrack('video', t);
    const local = new MediaStream([...S.stream.getAudioTracks(), t]); S.localView = local; tiles.me.v.srcObject = local; renderTilesShare(); sendState(); toast('Compartiendo pantalla');
  } catch (e) { toast(e?.name === 'NotAllowedError' ? 'Compartir pantalla cancelado' : 'No se pudo compartir la pantalla'); }
}
function renderTilesShare() { paintBar(); const T = tiles.me; if (T) { T.el.classList.add('sharing'); T.v.classList.add('share'); T.el.classList.remove('cam-off'); } }
async function stopShare() {
  const sh = S.sharing; if (!sh) return; S.sharing = null; sh.track.onended = null; sh.track.stop();
  await S.transport?.replaceTrack?.('video', sh.prev || null);
  tiles.me && (tiles.me.v.srcObject = S.stream); renderTiles(); sendState(); toast('Dejaste de compartir');
}
$('btnShare').onclick = toggleShare;

/* reacciones */
const EMOJIS = ['👍', '👏', '❤️', '😂', '😮', '🎉'];
function buildReactMenu() { const m = $('reactMenu'); m.replaceChildren(); { const h = document.createElement('button'); h.type = 'button'; h.className = 'hand-btn'; h.textContent = '✋'; h.title = 'Levantar / bajar la mano (Alt+Y)'; h.setAttribute('aria-label', 'Levantar o bajar la mano'); h.onclick = () => { closeMenus(); toggleHand(); }; m.append(h); } EMOJIS.forEach((e) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e; b.setAttribute('aria-label', 'Reacción ' + e); b.onclick = () => { closeMenus(); floatEmoji(e); sendCtl({ type: 'react', emoji: e }); }; m.append(b); }); }
function showReactMenu() { const m = $('reactMenu'); const was = !m.hidden; closeMenus(); if (was) return; m.hidden = false; const cr = $('call').getBoundingClientRect(); const b = ($('btnReact').offsetParent ? $('btnReact') : $('btnMore')).getBoundingClientRect(); m.style.left = Math.max(8, Math.min(b.left - cr.left - 40, cr.width - m.offsetWidth - 8)) + 'px'; }
function floatEmoji(e) { const d = document.createElement('div'); d.className = 'float'; d.textContent = e; d.style.left = 10 + Math.random() * 70 + '%'; $('reactions').append(d); setTimeout(() => d.remove(), 2700); }
$('btnReact').onclick = (e) => { e.stopPropagation(); showReactMenu(); };

/* más */
$('btnMore').onclick = (e) => { e.stopPropagation(); const m = $('moreMenu'); const was = !m.hidden; closeMenus(); if (was) return; m.hidden = false; const cr = $('call').getBoundingClientRect(); const b = $('btnMore').getBoundingClientRect(); m.style.left = Math.max(8, Math.min(b.left - cr.left - 100, cr.width - m.offsetWidth - 8)) + 'px'; };
$('moreMenu').addEventListener('click', (e) => {
  const b = e.target.closest('[data-more]'); if (!b) return; const k = b.dataset.more;
  if (k === 'react') { e.stopPropagation(); closeMenus(); showReactMenu(); return; }
  closeMenus();
  if (k === 'chat') openPanel('chat'); else if (k === 'share') toggleShare(); else if (k === 'view') toggleView();
  else if (k === 'captions') { S.captions = !S.captions; $('capToggle').checked = S.captions; $('captions').hidden = !S.captions; paintBar(); }
  else if (k === 'invite') { if (S.panel !== 'people') openPanel('people'); }
});
$('capToggle').onchange = (e) => { S.captions = e.target.checked; $('captions').hidden = !S.captions; paintBar(); };

/* ---------------- participantes ---------------- */
function renderPeople() {
  const ul = $('peopleList'); ul.replaceChildren();
  const row = (id, name, mic, cam, you) => { const li = document.createElement('li'); const av = document.createElement('span'); av.className = 'av'; av.textContent = initials(name); const w = document.createElement('span'); w.className = 'who'; w.textContent = (( you ? S.hand : S.peers.get(id)?.hand) ? '✋ ' : '') + name + (you ? ' (Tú)' : ''); const st = document.createElement('span'); st.className = 'st'; st.innerHTML = '<span class="' + (mic ? '' : 'bad') + '">' + icon(mic ? 'mic' : 'mic-off') + '</span><span class="' + (cam ? '' : 'bad') + '">' + icon(cam ? 'video' : 'video-off') + '</span>'; li.append(av, w, st); li.dataset.testid = 'person-' + id; li.setAttribute('data-testid', 'person-' + id); return li; };
  ul.append(row('me', S.name, S.micOn && S.hasAudio, S.camOn && S.hasVideo, true));
  for (const [id, P] of S.peers) ul.append(row(id, P.name, P.mic, P.cam, false));
}

/* ---------------- chat ---------------- */
function addChat(name, text, mine) {
  const list = $('chatList'); list.querySelector('.empty')?.remove();
  const d = document.createElement('div'); d.className = 'msg' + (mine ? ' mine' : ''); const b = document.createElement('b'); b.textContent = mine ? 'Tú' : name; const t = document.createElement('span'); t.textContent = text; d.append(b, t); d.setAttribute('data-testid', 'chat-msg'); list.append(d); list.scrollTop = list.scrollHeight;
}
$('chatForm').onsubmit = (e) => { e.preventDefault(); const text = $('chatInput').value.trim(); if (!text) return; if (!sendCtl({ type: 'chat', name: S.name, text })) return toast('Invita a alguien para chatear (botón «Invitar»)'); addChat(S.name, text, true); $('chatInput').value = ''; };

/* ---------------- DataChannel de control ---------------- */
function dcOpen() { const dc = S.transport?.dc; return dc && dc.readyState === 'open' ? dc : null; }
function sendCtl(msg) { try { return (S.transport?.sendAll?.(msg) || 0) > 0; } catch { return false; } }
function sendState() { return sendCtl({ type: 'state', name: S.name, mic: S.micOn && S.hasAudio, cam: S.sharing ? true : (S.camOn && S.hasVideo), share: !!S.sharing, audioMode: effMode(), lang: $('speak').value }); }
function onControl(raw, from = 'p2p') {
  const m = sanitizeControl(raw); if (!m) return false;
  const P = addPeer(from);
  if (m.type === 'state') { const first = !P.hello; P.hello = true; Object.assign(P, { name: m.name || P.name, mic: m.mic, cam: m.cam, share: m.share, audioMode: m.audioMode }); if (/^(es|en)$/.test(raw.lang)) P.lang = raw.lang; renderTiles(); if (first) sendState(); }
  else if (m.type === 'chat') { addChat(m.name || P.name, m.text, false); if (S.panel !== 'chat') { S.unread++; $('chatBadge').textContent = S.unread; $('chatBadge').hidden = false; toast((m.name || 'Invitado') + ': ' + m.text.slice(0, 60)); } }
  else if (m.type === 'react') floatEmoji(m.emoji);
  else if (m.type === 'hand') { P.hand = m.up; paintTile(from); renderPeople(); if (m.up) toast('✋ ' + (P.name || 'Invitado') + ' levantó la mano'); }
  return true;
}
function startHello() { let n = 0; clearInterval(startHello.id); startHello.id = setInterval(() => { if ((S.peers.size && [...S.peers.values()].every((p) => p.hello)) || ++n > 15) return clearInterval(startHello.id); sendState(); }, 1000); }

/* ---------------- subtítulos sobre el video ---------------- */
const caps = [];
function pushCaption(who, text, { partial = false } = {}) {
  const box = $('captions'); if (!text) return;
  box.querySelectorAll('.partial').forEach((n) => n.remove());
  const d = document.createElement('div'); const c = document.createElement('span'); c.className = 'cap' + (partial ? ' partial' : ''); const b = document.createElement('b'); b.textContent = who; c.append(b, document.createTextNode(text)); d.append(c); box.append(d);
  if (!partial) { setTimeout(() => d.remove(), 12000); while (box.querySelectorAll('.cap:not(.partial)').length > 3) box.firstElementChild.remove(); }
}

/* ---------------- transporte: enlace único (mesh sobre KELO Meet) + respaldo P2P manual ---------------- */
const newPeerInfo = (name) => ({ name: name || 'Invitado', mic: true, cam: true, share: false, audioMode: null, stream: null, hello: false, lang: null });
const peerName = (id) => (id === 'me' ? 'tú' : S.peers.get(id)?.name || 'Invitado');
function addPeer(id, name) { let P = S.peers.get(id); if (!P) { P = newPeerInfo(name); S.peers.set(id, P); renderTiles(); startHello(); } else if (name && name !== 'Invitado' && P.name === 'Invitado') { P.name = name; renderTiles(); } return P; }
function dropPeer(id, quiet) { const P = S.peers.get(id); if (!P) return; S.peers.delete(id); stopMeter(id); peerAudio(id)?.remove(); renderTiles(); if (!quiet) toast((P.name || 'Invitado') + ' salió de la sala'); }
function peerAudio(id, create) { let a = [...document.querySelectorAll('audio[data-peer]')].find((x) => x.dataset.peer === id); if (!a && create) { a = document.createElement('audio'); a.autoplay = true; a.setAttribute('playsinline', ''); a.dataset.peer = id; $('app').append(a); } return a; }
function onRemoteStream(id, stream) {
  if (!stream) return; const P = addPeer(id); P.stream = stream;
  if (!stream.__keloWatch) { stream.__keloWatch = true; const re = () => { if (S.peers.get(id)?.stream === stream) paintTile(id); }; stream.addEventListener?.('addtrack', re); stream.getTracks().forEach((t) => t.addEventListener?.('unmute', re)); }
  const a = peerAudio(id, true); if (a.srcObject !== stream) { a.srcObject = stream; a.play?.().catch(() => toast('Toca la pantalla para activar el audio')); }
  if (S.sinkId && a.setSinkId) a.setSinkId(S.sinkId).catch(() => {});
  startMeter(id, stream); renderTiles();
}
function onRoomMessage(msg, from) {
  if (onControl(msg, from)) return;
  const P = S.peers.get(from) || addPeer(from);
  if (msg && msg.mode === 'live') { onLiveCaption(msg, from); return; }
  const text = msg.translatedText || msg.sourceText || ''; if (!text) return;
  log(P.name + ': ' + text); pushCaption(P.name, text);
  if (msg.mode) { P.audioMode = msg.mode === 'translated' ? 'translated' : 'natural'; paintTile(from); }
  if (msg.mode === 'translated' && msg.translatedText) { try { new SystemTTSProvider().speak(msg.translatedText, { lang: msg.targetLang || 'en' }); } catch {} }
}
function setRoomState(s) { const el = $('roomState'); el.textContent = s; el.dataset.s = s; }
function showBanner(st) {
  const show = st.showBanner || st.offerRejoin; $('netBanner').hidden = !show;
  $('netText').textContent = st.offerRejoin ? 'Se perdió la conexión.' : st.signaling === 'retrying' ? 'Reconectando con el servidor…' : 'Reconectando…';
  $('rejoinBtn').hidden = !st.offerRejoin;
}
const apiBase = () => apiBaseFrom(location.href);
function shareUrl(code) { const u = new URL(roomLink(location.href, code)); const a = new URLSearchParams(location.search).get('api'); if (a) u.searchParams.set('api', a); return u.toString(); }
function paintCode() { const c = S.code; document.title = (c ? 'Sala ' + prettyCode(c) + ' · ' : '') + 'KELO Global Rooms'; $('shortCode').textContent = c ? prettyCode(c) : '—'; $('inviteLink').value = c ? shareUrl(c) : ''; $('codeChip').hidden = !c; $('copyShortLink').hidden = !c; }
async function startMesh(code) {
  try { S.transport?.close(); } catch {}
  S.code = code; history.replaceState(null, '', shareUrl(code)); paintCode(); setRoomState('conectando');
  const t = new MeshRoomTransport({ api: new RoomsApiClient({ base: apiBase() }), code, name: S.name, localStream: S.stream || undefined,
    onPeerJoined: (id, name) => addPeer(id, name),
    onPeerLeft: (id, reason) => dropPeer(id, reason === 'closed' || reason === 'rejoin'),
    onRemoteTrack: (id, stream) => onRemoteStream(id, stream),
    onPeerState: (id, s) => { if (s === 'connected') { const n = peerName(id); toast(n === 'Invitado' ? 'Conectado' : 'Conectado con ' + n); sendState(); } else if (s === 'recovered') toast('Conexión recuperada'); else if (s === 'channel-open') sendState(); else if (s === 'gaveup' && !S.peers.get(id)?.stream) toast('No se pudo conectar con ' + peerName(id) + '. Revisa la red o pulsa «Volver a entrar».', 6000); },
    onMessage: onRoomMessage,
    onStatus: (st) => { setRoomState(st.connected ? 'conectado · ' + st.total : (st.total > 1 ? 'conectando' : 'esperando')); showBanner(st); },
    onLog: (m) => log(m) });
  S.transport = t; window.__keloSendIntervention = (msg) => t.sendIntervention(msg);
  try { const r = await t.start(); S.iceSource = r.source; log('Sala ' + prettyCode(code) + ' · relay: ' + (r.source || '?')); if (!S.peers.size) setRoomState('esperando'); return t; }
  catch (e) {
    try { t.close(); } catch {} if (S.transport === t) S.transport = null;
    if (e?.status === 409 || e?.status === 404 || e?.status === 410 || e?.status === 400) { const full = e.status === 409; setRoomState(full ? 'sala llena' : 'sala no encontrada'); log((full ? 'Sala llena: ' : 'Sala inexistente o caducada: ') + prettyCode(code)); roomError(full ? 'La sala ' + prettyCode(code) + ' está llena (máximo 6 personas).' : e.status === 400 ? 'El código ' + code + ' no es válido: son 6 letras o números.' : 'La sala ' + prettyCode(code) + ' no existe o ya caducó (duran unas horas).'); throw e; }
    setRoomState('sin servidor'); log('Servidor de salas no disponible: ' + e.message); toast('No se pudo abrir la sala por enlace. Usa el respaldo manual en Participantes.', 6000); if (S.panel !== 'people') openPanel('people'); $('manualBox').open = true; throw e; }
}
function roomError(msg) {
  $('roomErrText').textContent = msg; $('roomErr').hidden = false; $('roomErrNew').focus();

}
async function shareInvite() {
  if (!S.code) return toast('Creando la sala…');
  const url = shareUrl(S.code); const text = 'Únete a mi videollamada KELO (código ' + prettyCode(S.code) + '): ' + url;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'KELO Global Rooms', text, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  copy(url, 'Enlace copiado: pégalo en WhatsApp');
}
$('copyShortLink').onclick = shareInvite; $('inviteCopy').onclick = () => copy($('inviteLink').value, 'Enlace copiado');
$('inviteWa').onclick = () => { if (S.code) window.open('https://wa.me/?text=' + encodeURIComponent('Únete a mi videollamada KELO: ' + shareUrl(S.code)), '_blank', 'noopener'); };
$('rejoinBtn').onclick = async () => { $('netBanner').hidden = true; for (const id of [...S.peers.keys()]) dropPeer(id, true); if (S.code) await startMesh(S.code).catch(() => {}); };
addEventListener('online', () => S.transport?.nudge?.());
addEventListener('pagehide', () => { try { S.transport?.close(); } catch {} });

/* respaldo: P2P manual con código largo (sin servidor), conservado del piloto */
async function newTransport() {
  try { S.transport?.close(); } catch {}
  if (!S.stream) { S.stream = await getMedia(); S.hasAudio = !!S.stream?.getAudioTracks().length; S.hasVideo = !!S.stream?.getVideoTracks().length; applyTracks(); renderTiles(); }
  const PID = 'p2p'; let adapter = null;
  const t = new WebRTCRoomTransport({
    onState: (s) => { setRoomState(s); if (s === 'connected') { addPeer(PID); startHello(); toast('Conectado'); } if ((s === 'disconnected' || s === 'failed' || s === 'closed') && S.transport === adapter && S.peers.has(PID)) { dropPeer(PID, true); toast(s === 'failed' ? 'No se pudo conectar: sin ruta directa ni relay' : 'La otra persona salió de la sala'); } },
    onRemoteTrack: (stream) => onRemoteStream(PID, stream),
    onError: (e) => log('⚠️ ' + e.message),
    onMessage: (msg) => onRoomMessage(msg, PID),
  });
  adapter = { legacy: t, get dc() { return t.dc?.readyState === 'open' ? t.dc : null; }, get state() { return t.state; },
    sendAll: (msg) => { if (t.dc?.readyState !== 'open') return 0; t.dc.send(JSON.stringify(msg)); return 1; },
    sendIntervention: (msg) => t.sendIntervention(msg),
    replaceTrack: async (kind, track) => { const s = t.pc?.getSenders().find((x) => x.track?.kind === kind); if (s) await s.replaceTrack(track).catch(() => {}); },
    close: () => t.close() };
  window.__keloSendIntervention = (msg) => t.sendIntervention(msg);
  S.transport = adapter; return t;
}
const roomStream = () => S.stream || undefined;
$('hostBtn').onclick = async () => { try { const t = await newTransport(); $('roomCode').value = await t.host({ localStream: roomStream(), roomId: S.roomId }); log('Invitación creada: cópiala y pásala a tu pareja. Caducidad 15 min.'); } catch (e) { log('Error: ' + e.message); } };
$('joinBtn').onclick = async () => { try { const t = await newTransport(); $('roomCode').value = await t.join($('roomCode').value.trim(), { localStream: roomStream() }); log('Respuesta generada: devuélvela al anfitrión.'); } catch (e) { log('Error: ' + e.message); } };
$('acceptBtn').onclick = async () => { try { await S.transport.legacy.acceptAnswer($('roomCode').value.trim()); log('Respuesta aceptada: conectando… el estado debe pasar a connected.'); } catch (e) { log('Error: ' + e.message); } };
const copy = async (txt, ok) => { try { await navigator.clipboard.writeText(txt); toast(ok); } catch { $('roomCode').select(); toast('Selecciona y copia el texto manualmente'); } };
$('copyInvite').onclick = () => copy($('roomCode').value, 'Código copiado');
$('copyLink').onclick = () => { const c = $('roomCode').value.trim(); if (!c) return toast('Primero crea la invitación'); copy(location.origin + location.pathname + '#invite=' + c, 'Enlace copiado'); };

/* ---------------- intérprete (motor local-voice, perezoso) ---------------- */
let engine = null, lastPhrase = null, tierProbed = false;
async function probeTier() {
  if (tierProbed) return; tierProbed = true;
  try { const { probeDevice } = await import('../../shared/engines/local-voice/device/device-intelligence.mjs'); const dev = await probeDevice(); engine = engine || {}; engine.dev = dev; $('tier').textContent = dev.tier + ' · WebGPU:' + dev.webgpu + ' · núcleos:' + dev.cores; }
  catch (e) { $('tier').textContent = 'no disponible'; }
}
async function ensureEngine() {
  if (engine?.pipe) return engine;
  await probeTier();
  const [{ WhisperASRProvider }, { OpusMTTranslationProvider }, { LocalVoicePipeline }, { createCapture }, { SystemTTSProvider: Tts }] = await Promise.all([
    import('../../shared/engines/local-voice/providers/asr-whisper.mjs'), import('../../shared/engines/local-voice/providers/translation.mjs'),
    import('../../shared/engines/local-voice/pipeline.mjs'), import('../../shared/engines/local-voice/providers/capture.mjs'), import('../../shared/engines/local-voice/providers/tts.mjs')]);
  const dev = engine?.dev; engine = engine || {}; engine.dev = dev; engine.createCapture = createCapture;
  const pipe = new LocalVoicePipeline({ asr: new WhisperASRProvider({ device: dev?.config?.device }), translator: null, tts: new Tts(),
    onState: (s) => { $('state').textContent = s; S.translating = /traduc|generando/i.test(s) ? s : (capture ? false : false); },
    onSubtitle: ({ text, source, final }) => {
      if (!final) { $('partial').textContent = text; pushCaption('Tú', text, { partial: true }); return; }
      const fin = $('final'); fin.replaceChildren(); const a = document.createElement('div'); a.textContent = source || ''; const b = document.createElement('b'); b.textContent = text; fin.append(a, b);
      lastPhrase = { source, target: text }; $('save').disabled = false; pushCaption('Tú', text);
      // Fase 2: si hay sala conectada, la intervención traducida viaja como TEXTO por DataChannel (§16, emisor procesa)
      try { window.__keloSendIntervention?.({ mode: 'translated', sourceText: source, translatedText: text, sourceLang: $('speak').value, targetLang: $('listen').value }); } catch (e) {}
    } });
  pipe.translator = { translate: async (t, { signal } = {}) => { const from = $('speak').value, to = $('listen').value; const tr = new OpusMTTranslationProvider(); return tr.translate(t, { from, to, signal }); } };
  const origTranscribe = pipe.asr.transcribe.bind(pipe.asr); pipe.asr.transcribe = (a, o) => origTranscribe(a, { ...o, language: $('speak').value === 'es' ? 'spanish' : 'english' }); // idioma elegido
  engine.pipe = pipe; return engine;
}
$('interp').onclick = async () => {
  if (capture) { capture.stop(); capture = null; S.translating = false; $('state').textContent = 'Preparando motor'; $('interp').textContent = '🎙️ Intérprete — Hablar'; renderTiles(); sendState(); return; }
  $('state').textContent = 'Descargando modelo'; const prog = (p) => { if (p?.progress != null) { $('prog').value = p.progress; $('progTxt').textContent = 'Descargando ' + (p.file || '') + ' ' + Math.round(p.progress) + '%'; } };
  try { const e = await ensureEngine(); await e.pipe.asr.load({ onProgress: prog }); } catch (e) { $('state').textContent = 'Modo no disponible'; $('progTxt').textContent = 'No se pudo cargar el motor local en este dispositivo.'; return; }
  capture = await engine.createCapture({ onChunk: (s) => { if ($('mode').value === 'translated') engine.pipe.feed(s); } });
  $('state').textContent = 'Escuchando'; $('interp').textContent = '⏹️ Detener'; renderTiles(); sendState();
};
$('save').onclick = () => { const saved = JSON.parse(localStorage.getItem('kelo-phrases') || '[]'); saved.push(lastPhrase); localStorage.setItem('kelo-phrases', JSON.stringify(saved)); toast('Frase guardada localmente: ' + (lastPhrase?.target || '')); };
$('mode').onchange = () => { renderTiles(); sendState(); };

/* ---------------- traducción en vivo: voz → texto en el teléfono de quien habla; se traduce en el de quien escucha ---------------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const LOCALE = { es: 'es-US', en: 'en-US' };
const live = { on: false, rec: null, translators: {}, seq: 0 };
const liveSupport = () => ({ asr: !!SR, translator: 'Translator' in self, tts: 'speechSynthesis' in self });
function paintLive() {
  const s = liveSupport();
  $('liveSupport').textContent = (s.asr ? '✅ Tu navegador reconoce voz.' : '⚠️ Este navegador no reconoce voz: verás traducidos los subtítulos de los demás, pero los tuyos no se enviarán (usa Chrome en Android o Safari en iPhone).') + ' ' + (s.translator ? '✅ Traductor del navegador.' : 'Traducción por el servidor KELO (gratis).') + (s.tts ? '' : ' ⚠️ Sin voz sintetizada en este navegador.');
  $('liveBtn').textContent = live.on ? '⏹️ Detener mis subtítulos' : '💬 Activar mis subtítulos traducidos'; $('liveBtn').setAttribute('aria-pressed', String(live.on));
  $('liveState').textContent = !live.on ? 'Apagado (sigues viendo los de los demás)' : !SR ? 'No disponible en este navegador' : (S.micOn && S.hasAudio) ? 'Escuchando tu voz…' : 'Micrófono silenciado: no se envía nada';
}
function startRec() {
  if (!SR || live.rec || !live.on || !S.micOn || !S.inCall) return;
  const rec = new SR(); rec.lang = LOCALE[$('speak').value] || 'es-US'; rec.continuous = true; rec.interimResults = true;
  rec.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; const text = (r[0]?.transcript || '').trim(); if (!text) continue; if (r.isFinal) sendLiveFinal(text); else pushCaption('Tú', text, { partial: true }); } };
  rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { live.on = false; toast('El navegador no permitió el reconocimiento de voz'); } else if (e.error !== 'no-speech' && e.error !== 'aborted') $('liveState').textContent = 'Aviso: ' + e.error; paintLive(); };
  rec.onend = () => { if (live.rec === rec) live.rec = null; if (live.on && S.micOn && S.inCall) setTimeout(startRec, 250); };
  try { rec.start(); live.rec = rec; } catch { live.rec = null; }
}
function stopRec() { const r = live.rec; live.rec = null; try { r?.stop(); } catch {} }
function sendLiveFinal(text) {
  const msg = { type: 'intervention', mode: 'live', seq: ++live.seq, sentAt: Date.now(), sourceText: String(text).slice(0, 500), sourceLang: $('speak').value, name: S.name };
  pushCaption('Tú', msg.sourceText); sendCtl(msg); return msg;
}
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
async function translateText(text, from, to) {
  if (!text || from === to) return text;
  // API Translator del navegador solo si el modelo YA está descargado (si no, la descarga puede tardar o colgarse): respaldo por el servidor
  if ('Translator' in self) { try { const k = from + '>' + to; if (live.translators[k] === undefined) { const av = await withTimeout(Translator.availability({ sourceLanguage: from, targetLanguage: to }), 1500); live.translators[k] = av === 'available' ? await withTimeout(Translator.create({ sourceLanguage: from, targetLanguage: to }), 3000) : null; } if (live.translators[k]) return await withTimeout(live.translators[k].translate(text), 3000); } catch { live.translators[from + '>' + to] = null; } }
  const r = await fetch(apiBase() + '/translate?' + new URLSearchParams({ q: text, from, to }), { cache: 'no-store' });
  if (!r.ok) throw new Error('traductor ' + r.status); return (await r.json()).text;
}
async function onLiveCaption(msg, from) {
  const name = S.peers.get(from)?.name || String(msg.name || 'Invitado').slice(0, 40); const src = String(msg.sourceText || '').slice(0, 500); if (!src) return;
  const fromL = msg.sourceLang === 'en' || msg.sourceLang === 'es' ? msg.sourceLang : 'en'; const to = $('listen').value;
  let out = src, note = '';
  try { out = await translateText(src, fromL, to); } catch { note = ' (sin traducir)'; }
  pushCaption(name, out + note); log(name + ': ' + src + (out !== src ? ' → ' + out : ''));
  S.lastLive = { from, src, out, to };
  if ($('liveTts').checked && 'speechSynthesis' in self && out && !note) { try { const u = new SpeechSynthesisUtterance(out); u.lang = LOCALE[to] || to; u.rate = 1.05; speechSynthesis.speak(u); } catch {} }
  return out;
}
$('liveBtn').onclick = () => { live.on = !live.on; if (live.on) { if (!SR) toast('Tu navegador no reconoce voz; verás traducidos los subtítulos de los demás.', 5000); startRec(); } else stopRec(); paintLive(); };
$('speak').addEventListener('change', () => { $('lobbySpeak').value = $('speak').value; stopRec(); setTimeout(startRec, 300); sendState(); });
$('listen').addEventListener('change', () => { $('lobbyListen').value = $('listen').value; });

/* ---------------- entrar / salir ---------------- */
function syncLangFromLobby() { $('speak').value = $('lobbySpeak').value; $('listen').value = $('lobbyListen').value; localStorage.setItem('kelo-rooms-lang', $('lobbySpeak').value + ',' + $('lobbyListen').value); }
async function joinCall(opts = {}) {
  S.name = ($('nameInput').value || '').trim() || 'Invitado KELO'; localStorage.setItem('kelo-rooms-name', S.name);
  S.roomId = $('roomSel').value; $('roomName').textContent = (rooms.find((r) => r.id === S.roomId) || { name: S.roomId }).name;
  syncLangFromLobby();
  S.inCall = true; S.joinedAt = Date.now(); document.body.classList.remove('is-lobby'); $('lobby').hidden = true; $('call').hidden = false;
  ctx(); if (S.stream) startMeter('me', S.stream);
  clearInterval(timerId); timerId = setInterval(() => ($('timer').textContent = formatDuration(Date.now() - S.joinedAt)), 1000); $('timer').textContent = '00:00';
  setRoomState('new'); renderTiles();
  if ($('lobbyLive').checked) live.on = true; startRec(); paintLive();
  if (S.pendingInvite || opts.legacy) { if (S.pendingInvite) $('roomCode').value = S.pendingInvite; openPanel('people'); $('manualBox').open = true; if (S.pendingInvite) log('Invitación recibida por enlace: pulsa «Unirme con este código».'); return; }
  const code = normalizeCode(opts.code) || codeFromUrl(location.href);
  try {
    let c = code; if (!c) { setRoomState('creando sala'); c = await new RoomsApiClient({ base: apiBase() }).create(); }
    if (!S.inCall) return;
    await startMesh(c);
    if (!code) { if (S.panel !== 'people') openPanel('people'); toast('Sala lista: toca «Invitar» y mándale el enlace a tu amigo', 6000); }
  } catch (e) { if (!S.transport) { setRoomState('sin servidor'); toast('No se pudo crear la sala por enlace. Usa el respaldo manual.', 6000); if (S.panel !== 'people') openPanel('people'); $('manualBox').open = true; } }
}
async function leaveCall() {
  closeMenus(); if (S.sharing) await stopShare();
  live.on = false; stopRec();
  try { S.transport?.close(); } catch {} S.transport = null; window.__keloSendIntervention = null; capture?.stop(); capture = null;
  for (const id of [...S.peers.keys()]) dropPeer(id, true);
  Object.keys(analysers).forEach(stopMeter); clearInterval(timerId); clearInterval(startHello.id);
  S.stream?.getTracks().forEach((t) => t.stop()); S.stream = null; S.inCall = false; S.panel = null; S.pinned = null; S.unread = 0; S.translating = false; S.hand = false; S.code = null; document.title = 'KELO Global Rooms';
  Object.values(tiles).forEach((t) => t.el.remove()); Object.keys(tiles).forEach((k) => delete tiles[k]);
  $('side').hidden = true; document.querySelectorAll('.panel').forEach((p) => (p.hidden = true)); $('captions').replaceChildren(); $('chatList').innerHTML = '<p class="fine empty">Los mensajes viajan por el DataChannel de la sala, directo a las demás personas. Se borran al salir.</p>'; $('chatBadge').hidden = true;
  $('roomLog').replaceChildren(); $('roomCode').value = ''; setRoomState('new'); $('netBanner').hidden = true;
  $('call').hidden = true; $('lobby').hidden = false; document.body.classList.add('is-lobby'); S.hasAudio = S.hasVideo = false;
  toast('Saliste de la sala'); refreshLobbyCode(); await startPreview();
}
$('btnLeave').onclick = () => {
  const b = $('btnLeave');
  if (S.peers.size && !b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = '¿Salir? Toca otra vez'; clearTimeout(b.tid); b.tid = setTimeout(() => { b.classList.remove('confirm'); b.textContent = 'Salir'; }, 3500); return; }
  clearTimeout(b.tid); b.classList.remove('confirm'); b.textContent = 'Salir'; leaveCall();
};
$('roomErrNew').onclick = () => { $('roomErr').hidden = true; leaveCall().then(() => { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])r=[^&]*&?/, '$1').replace(/[?&]$/, '')); refreshLobbyCode(); }); };
$('roomErrBack').onclick = () => { $('roomErr').hidden = true; leaveCall(); };
window.addEventListener('beforeunload', (e) => { if (S.inCall && S.peers.size) { e.preventDefault(); e.returnValue = ''; } });
function toggleHand() { if (!S.inCall) return; S.hand = !S.hand; sendCtl({ type: 'hand', up: S.hand }); paintTile('me'); renderPeople(); toast(S.hand ? '✋ Levantaste la mano' : 'Bajaste la mano'); }
document.addEventListener('keydown', (e) => {
  if (!S.inCall || !e.altKey || e.ctrlKey || e.metaKey) return;
  const k = (e.code || '').replace('Key', '').toLowerCase();
  const act = { a: toggleMic, v: toggleCam, h: () => openPanel('chat'), u: () => openPanel('people'), s: toggleShare, y: toggleHand, g: toggleView }[k];
  if (act) { e.preventDefault(); act(); }
});
setInterval(async () => {
  if (!S.inCall || !S.transport?.quality) return;
  try { const q = await S.transport.quality(); for (const [id, v] of Object.entries(q)) { const P = S.peers.get(id); if (P && P.q !== v.level) { P.q = v.level; paintTile(id); } } } catch {}
}, 4000);
$('joinCall').onclick = () => joinCall();
$('joinCodeBtn').onclick = () => { const c = normalizeCode($('codeInput').value); if (!c) return toast('Código no válido: son 6 letras o números (ej. ABC 234)'); joinCall({ code: c }); };
$('codeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('joinCodeBtn').click(); });
$('haveCode').onclick = () => joinCall({ legacy: true });
function refreshLobbyCode() {
  const c = codeFromUrl(location.href);
  $('joinCall').textContent = c ? 'Unirse a la sala ' + prettyCode(c) : 'Nueva reunión';
  $('codeRow').hidden = !!c;
  if (c) $('lobbyMsg').textContent = 'Te invitaron a la sala ' + prettyCode(c) + '. Escribe tu nombre y toca «Unirse».';
}

/* ---------------- arranque ---------------- */
function init() {
  $('roomSel').innerHTML = rooms.map((r) => '<option value="' + r.id + '">' + r.name + '</option>').join('');
  $('rooms').innerHTML = rooms.map((r) => '<li>' + r.name + '</li>').join('');
  const qs = new URLSearchParams(location.search); if (qs.get('room') && rooms.some((r) => r.id === qs.get('room'))) $('roomSel').value = qs.get('room');
  $('nameInput').value = localStorage.getItem('kelo-rooms-name') || '';
  { const av = (localStorage.getItem('kelo-rooms-av') || '1,1').split(','); S.micOn = av[0] !== '0'; S.camOn = av[1] !== '0'; }
  const nav = (navigator.language || 'es').slice(0, 2) === 'en' ? 'en' : 'es';
  const [sp, li] = (localStorage.getItem('kelo-rooms-lang') || (nav + ',' + nav)).split(','); $('lobbySpeak').value = sp === 'en' ? 'en' : 'es'; $('lobbyListen').value = li === 'en' ? 'en' : 'es';
  const m = location.hash.match(/invite=([^&]+)/); if (m) { S.pendingInvite = decodeURIComponent(m[1]); $('lobbyMsg').textContent = 'Tienes una invitación (código largo). Entra y pulsa «Unirme con este código».'; }
  refreshLobbyCode();
  new RoomsApiClient({ base: apiBase() }).ice({ timeoutMs: 60000 }).catch(() => {}); // despierta el servidor gratis de Render mientras eliges
  initBarIcons(); buildReactMenu(); paintBar(); refreshLobby(); paintLive(); startPreview();
  window.__keloRooms = { S, renderTiles, tiles, live, sendLiveFinal, onLiveCaption, translateText, paintLive }; // depuración y pruebas
}
init();
