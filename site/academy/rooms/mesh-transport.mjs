/**
 * KELO Global Rooms — transporte en MALLA (3–6 personas): un RTCPeerConnection por par.
 * Señalización: protocolo mesh YA existente de KELO Meet (meet.mjs) vía RoomsApiClient (rooms-net.mjs),
 * con el mismo reparto que public/meet-mesh.html (el id menor hace la offer) y ICE trickle.
 * Añade lo que faltaba para Global Rooms:
 *  - DataChannel "kelo-interventions" por par (state/chat/react/subtítulos llegan a TODOS).
 *  - Bitrate/resolución/fps adaptados al tamaño de la sala (meshMediaPlan).
 *  - Reconexión: ICE restart al caer un par, reintento de la señalización con backoff,
 *    recuperación de sesión caducada, y aviso de «abandono» a los ~30 s para ofrecer «Volver a entrar».
 * Sin DOM: timers y RTCPeerConnection inyectables para las pruebas en Node.
 */
import { backoffDelay, meshMediaPlan, shouldOffer, MESH_MAX, RECONNECT_GIVE_UP_MS } from './rooms-net.mjs';

const OK_STATES = new Set(['connected', 'completed']);
/** Nivel de calidad para las barras del tile: buena / regular / mala. */
export function qualityLevel(rtt, loss = 0) {
  if (rtt == null) return 'good';
  if (rtt > 0.6 || loss > 0.1) return 'bad';
  if (rtt > 0.3 || loss > 0.03) return 'fair';
  return 'good';
}

export class MeshRoomTransport {
  constructor({ api, code, name = 'Invitado', localStream = null, iceServers = [], peerConnectionFactory, clock = {}, pollMs = 1000, idlePollMs = 2000, giveUpMs = RECONNECT_GIVE_UP_MS, restartAfterMs = 2500,
    onPeerJoined, onPeerLeft, onPeerState, onRemoteTrack, onMessage, onStatus, onLog } = {}) {
    this.api = api; this.code = code; this.name = name; this.localStream = localStream; this.iceServers = iceServers;
    this.factory = peerConnectionFactory || ((cfg) => new RTCPeerConnection(cfg));
    this.setT = clock.setTimeout || ((f, ms) => setTimeout(f, ms)); this.clearT = clock.clearTimeout || ((id) => clearTimeout(id)); this.now = clock.now || (() => Date.now());
    this.pollMs = pollMs; this.idlePollMs = idlePollMs; this.giveUpMs = giveUpMs; this.restartAfterMs = restartAfterMs;
    this.cb = { onPeerJoined, onPeerLeft, onPeerState, onRemoteTrack, onMessage, onStatus, onLog };
    this.peers = new Map(); this.me = null; this.cursor = 0; this.closed = false; this.pollTimer = 0;
    this.sigFails = 0; this.sigDownSince = 0; this.iceSource = null; this.state = 'new';
  }
  _emit(k, ...a) { try { this.cb[k]?.(...a); } catch (e) { this.cb.onLog?.('callback ' + k + ': ' + e.message); } }
  get dc() { for (const p of this.peers.values()) if (p.dc?.readyState === 'open') return p.dc; return null; } // compatibilidad con la UI de 1 par

  async start() {
    this.state = 'joining';
    const r = await this.api.join(this.code, this.name);
    if (Array.isArray(r.iceServers) && r.iceServers.length) this.iceServers = r.iceServers;
    this.iceSource = r.source || null; this.me = this.api.me; this.state = 'in';
    this._status(); this._schedulePoll(0);
    return r;
  }

  /* ---------- señalización (poll con backoff) ---------- */
  _schedulePoll(ms) { if (this.closed) return; this.clearT(this.pollTimer); this.pollTimer = this.setT(() => this._poll(), ms); }
  async _poll() {
    if (this.closed) return;
    let res;
    try { res = await this.api.poll(this.cursor); }
    catch (e) {
      if (this.closed) return;
      if (e?.status === 403) { // sesión caducada (pestaña dormida, red caída >45 s): volver a entrar con la misma llave
        try { await this.api.enterMesh(); this.me = this.api.me; this.cursor = 0; for (const id of [...this.peers.keys()]) this._removePeer(id, 'rejoin'); this.api.hello(this.name).catch(() => {}); this.sigFails = 0; this.sigDownSince = 0; this._status(); this._schedulePoll(0); return; } catch {}
      }
      this.sigFails++; this.sigDownSince ||= this.now(); this._status();
      this._schedulePoll(backoffDelay(this.sigFails - 1)); return;
    }
    if (this.sigFails) { this.sigFails = 0; this.sigDownSince = 0; this._status(); }
    const members = res.members || [];
    for (const id of [...this.peers.keys()]) if (!members.includes(id)) this._removePeer(id, 'left');
    for (const id of members) if (id !== this.me && !this.peers.has(id)) this._ensurePeer(id);
    for (const m of res.messages || []) { try { await this._onSignal(m); } catch (e) { this._emit('onLog', 'señal ' + m.type + ': ' + e.message); } this.cursor = m.id; }
    this._checkPeers();
    const busy = [...this.peers.values()].some((p) => p.state !== 'connected');
    this._schedulePoll(busy ? this.pollMs : this.idlePollMs);
  }
  async _onSignal(m) {
    if (m.type === 'hello') { const p = this.peers.get(m.from); if (p && m.data?.name) { p.name = m.data.name; this._emit('onPeerJoined', p.id, p.name); } return; }
    if (m.type === 'layout') return;
    const p = this._ensurePeer(m.from); if (!p) return;
    if (m.type === 'ice') { if (!m.data) return; if (p.pc.remoteDescription) await p.pc.addIceCandidate(m.data); else p.ice.push(m.data); return; }
    if (m.type === 'restart') { if (p.offerer) await this._restartIce(p, true); return; }
    if (m.type === 'offer' || m.type === 'answer') {
      if (m.type === 'answer' && p.pc.signalingState !== 'have-local-offer') return;
      await p.pc.setRemoteDescription(m.data);
      if (m.type === 'offer') this._claimTransceivers(p);
      for (const c of p.ice.splice(0)) await p.pc.addIceCandidate(c).catch(() => {});
      if (m.type === 'offer') { await p.pc.setLocalDescription(await p.pc.createAnswer()); await this.api.signal(p.id, 'answer', p.pc.localDescription); }
    }
  }

  /* ---------- pares ---------- */
  _ensurePeer(id, name) {
    if (this.peers.has(id)) return this.peers.get(id);
    if (!id || id === this.me || this.peers.size >= MESH_MAX - 1) return null;
    const pc = this.factory({ iceServers: this.iceServers });
    const p = { id, name: name || 'Invitado', pc, dc: null, ice: [], offerer: shouldOffer(this.me, id), state: 'connecting', createdAt: this.now(), lostSince: 0, everConnected: false, lastRestart: 0, senders: {} };
    this.peers.set(id, p);
    for (const t of this.localStream?.getTracks?.() || []) p.senders[t.kind] = pc.addTrack(t, this.localStream);
    // Sin cámara o sin micro: quien hace la offer reserva igualmente la línea de audio/video, para poder
    // compartir pantalla (o activar la cámara después) con replaceTrack, sin renegociar.
    if (p.offerer && typeof pc.addTransceiver === 'function') for (const kind of ['audio', 'video']) if (!p.senders[kind]) { try { p.senders[kind] = pc.addTransceiver(kind, { direction: 'sendrecv', streams: this.localStream ? [this.localStream] : [] }).sender; } catch {} }
    pc.onicecandidate = (e) => { if (e.candidate) this.api.signal(id, 'ice', e.candidate.toJSON ? e.candidate.toJSON() : e.candidate).catch(() => {}); };
    pc.ontrack = (e) => this._emit('onRemoteTrack', id, e.streams?.[0] || null, e);
    const onConn = () => this._onConnState(p);
    pc.oniceconnectionstatechange = onConn; pc.onconnectionstatechange = onConn;
    if (p.offerer) { this._wireDc(p, pc.createDataChannel('kelo-interventions')); this._negotiate(p).catch((e) => this._emit('onLog', 'offer: ' + e.message)); }
    else pc.ondatachannel = (e) => this._wireDc(p, e.channel);
    this._emit('onPeerJoined', id, p.name); this._applyPlan();
    return p;
  }
  _wireDc(p, dc) {
    p.dc = dc;
    dc.onopen = () => this._emit('onPeerState', p.id, 'channel-open');
    dc.onmessage = (ev) => { let msg; try { msg = JSON.parse(ev.data); } catch { return; } this._emit('onMessage', msg, p.id); };
  }
  /** Lado que responde: adopta las líneas de audio/video que no tienen pista local para poder enviar después. */
  _claimTransceivers(p) {
    if (typeof p.pc.getTransceivers !== 'function') return;
    for (const kind of ['audio', 'video']) {
      if (p.senders[kind]) continue;
      const tr = p.pc.getTransceivers().find((t) => t.receiver?.track?.kind === kind && !t.sender?.track && !t.stopped);
      if (tr) { try { tr.direction = 'sendrecv'; if (this.localStream) tr.sender.setStreams?.(this.localStream); } catch {} p.senders[kind] = tr.sender; }
    }
  }
  /** Calidad de conexión por par (RTT y pérdida) para el indicador de la UI. */
  async quality() {
    const out = {};
    for (const p of this.peers.values()) {
      if (p.state !== 'connected' || typeof p.pc.getStats !== 'function') { out[p.id] = { level: p.state === 'connected' ? 'good' : 'bad' }; continue; }
      try {
        let rtt = null, lost = 0, recv = 0;
        (await p.pc.getStats()).forEach((s) => {
          if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded' && s.currentRoundTripTime != null) rtt = s.currentRoundTripTime;
          if (s.type === 'inbound-rtp' && !s.isRemote) { lost += s.packetsLost || 0; recv += s.packetsReceived || 0; }
        });
        const loss = recv + lost ? lost / (recv + lost) : 0;
        out[p.id] = { rtt, loss, level: qualityLevel(rtt, loss) };
      } catch { out[p.id] = { level: 'good' }; }
    }
    return out;
  }
  async _negotiate(p, { iceRestart = false } = {}) {
    if (p.pc.signalingState !== 'stable' && !iceRestart) return;
    const offer = await p.pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
    await p.pc.setLocalDescription(offer); await this.api.signal(p.id, 'offer', p.pc.localDescription);
  }
  _connState(pc) { return pc.connectionState && pc.connectionState !== 'new' ? pc.connectionState : pc.iceConnectionState; }
  _onConnState(p) {
    if (this.closed || !this.peers.has(p.id)) return;
    const s = this._connState(p.pc);
    if (OK_STATES.has(s)) {
      const recovered = !!p.lostSince; p.lostSince = 0; p.everConnected = true;
      if (p.state !== 'connected') { p.state = 'connected'; this._emit('onPeerState', p.id, recovered ? 'recovered' : 'connected'); this._applyPlan(); this._status(); }
    } else if (s === 'disconnected' || s === 'failed') {
      if (!p.lostSince) p.lostSince = this.now();
      if (p.state !== 'reconnecting' && p.state !== 'gaveup') { p.state = 'reconnecting'; this._emit('onPeerState', p.id, 'reconnecting'); this._status(); }
      if (s === 'failed') this._restartIce(p).catch(() => {});
      else this.setT(() => this._checkPeers(), this.restartAfterMs + 50);
    }
  }
  /** ICE restart: lo hace quien hace las offers; el otro lado se lo pide con «restart». Máx. 1 cada 4 s. */
  async _restartIce(p, force = false) {
    const t = this.now(); if (!force && t - p.lastRestart < 4000) return; p.lastRestart = t;
    if (p.offerer) { this._emit('onLog', 'ICE restart con ' + p.id); await this._negotiate(p, { iceRestart: true }); }
    else await this.api.signal(p.id, 'restart', null);
  }
  /** Revisión periódica (en cada poll): reintentos y abandono a los giveUpMs. */
  _checkPeers() {
    const t = this.now();
    for (const p of this.peers.values()) {
      if (p.state === 'connected' || p.state === 'gaveup') continue;
      const since = p.lostSince || p.createdAt;
      if (t - since > this.giveUpMs) { p.state = 'gaveup'; this._emit('onPeerState', p.id, 'gaveup'); this._status(); continue; }
      if (p.lostSince && t - p.lostSince >= this.restartAfterMs) this._restartIce(p).catch(() => {});
      else if (!p.lostSince && t - p.createdAt > 10000) this._restartIce(p).catch(() => {}); // nunca llegó a conectar
    }
  }
  _removePeer(id, reason) {
    const p = this.peers.get(id); if (!p) return;
    try { p.dc?.close(); } catch {} try { p.pc.close(); } catch {}
    this.peers.delete(id); this._emit('onPeerLeft', id, reason); this._applyPlan(); this._status();
  }

  /* ---------- calidad adaptativa ---------- */
  _applyPlan() {
    const plan = meshMediaPlan(1 + this.peers.size); this.plan = plan;
    for (const p of this.peers.values()) for (const sender of p.pc.getSenders?.() || []) {
      const kind = sender.track?.kind; if (!kind || typeof sender.getParameters !== 'function') continue;
      try {
        const params = sender.getParameters(); if (!params.encodings || !params.encodings.length) params.encodings = [{}];
        for (const enc of params.encodings) { if (kind === 'video') { enc.maxBitrate = plan.maxBitrate; enc.scaleResolutionDownBy = plan.scaleResolutionDownBy; enc.maxFramerate = plan.maxFramerate; } else enc.maxBitrate = plan.audioBitrate; }
        sender.setParameters(params)?.catch?.(() => {});
      } catch {}
    }
    return plan;
  }

  /* ---------- estado agregado para el banner ---------- */
  status() {
    const peers = [...this.peers.values()];
    const reconnecting = peers.filter((p) => p.state === 'reconnecting' && p.everConnected).map((p) => p.id);
    const gaveUp = peers.filter((p) => p.state === 'gaveup').map((p) => p.id);
    const sigDown = this.sigFails >= 2;
    const sigGaveUp = !!this.sigDownSince && this.now() - this.sigDownSince > this.giveUpMs && !peers.some((p) => p.state === 'connected');
    return { me: this.me, connected: peers.filter((p) => p.state === 'connected').length, total: 1 + peers.length, reconnecting, gaveUp, signaling: sigDown ? 'retrying' : 'ok', showBanner: reconnecting.length > 0 || sigDown, offerRejoin: gaveUp.some((id) => this.peers.get(id)?.everConnected) || sigGaveUp, failedToConnect: gaveUp.filter((id) => !this.peers.get(id)?.everConnected) };
  }
  _status() { this._emit('onStatus', this.status()); }
  /** La red del dispositivo volvió (evento online): sondear ya y reintentar ICE de los pares caídos. */
  nudge() { if (this.closed) return; this.sigFails = 0; this._schedulePoll(0); for (const p of this.peers.values()) if (p.state !== 'connected') { p.lastRestart = 0; this._restartIce(p).catch(() => {}); } }

  /* ---------- datos y pistas ---------- */
  sendAll(msg) { const s = JSON.stringify(msg); let n = 0; for (const p of this.peers.values()) if (p.dc?.readyState === 'open') { try { p.dc.send(s); n++; } catch {} } return n; }
  sendIntervention(msg) { const payload = { type: 'intervention', sentAt: Date.now(), ...msg }; if (!this.sendAll(payload)) throw new Error('TRANSPORT_NOT_CONNECTED: ningún DataChannel abierto'); return payload; }
  async replaceTrack(kind, track) { for (const p of this.peers.values()) { const s = p.senders[kind] || p.pc.getSenders?.().find((x) => x.track?.kind === kind); if (s) await s.replaceTrack(track).catch(() => {}); } }
  close() {
    if (this.closed) return; this.closed = true; this.state = 'closed'; this.clearT(this.pollTimer);
    for (const id of [...this.peers.keys()]) this._removePeer(id, 'closed');
    this.api.leave?.();
  }
}
