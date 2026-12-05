import {Transfer, digest} from './p2p-transfer.js';
import {deviceStore, signDescription, verifyDescription} from './p2p-identity.js';

export function selectedRoute(report) {
  const stats = [...report.values()];
  const transport = stats.find(s => s.type === 'transport' && s.selectedCandidatePairId);
  const pair = transport ? report.get(transport.selectedCandidatePairId) : stats.find(s => s.type === 'candidate-pair' && s.selected === true);
  if (!pair || pair.state !== 'succeeded') return {route: 'unknown', rttMs: null, bandwidthMbps: null, packetLoss: null};
  const local = report.get(pair.localCandidateId), remote = report.get(pair.remoteCandidateId);
  const relay = local?.candidateType === 'relay' || remote?.candidateType === 'relay';
  const route = !local || !remote ? 'unknown' : relay ? 'relay' :
    local.candidateType === 'host' && remote.candidateType === 'host' ? 'direct-host' : 'direct-internet';
  return {route, pairId: pair.id, localType: local?.candidateType, remoteType: remote?.candidateType,
    protocol: local?.protocol, rttMs: Number.isFinite(pair.currentRoundTripTime) ? pair.currentRoundTripTime * 1000 : null,
    bandwidthMbps: Number.isFinite(pair.availableOutgoingBitrate) ? pair.availableOutgoingBitrate / 1e6 : null,
    bytesSent: pair.bytesSent ?? 0, bytesReceived: pair.bytesReceived ?? 0, packetLoss: null};
}

// One transport for Transfer, Remote, AI, Meet and future applications.
// request implements the Remote broker contract over authenticated HTTPS.
export class P2PEngine {
  constructor({request, ownerId = () => 'local-owner', onStatus = () => {}, onMetrics = () => {}, onTransfer = () => {}, onOffer = () => {}, Peer = globalThis.RTCPeerConnection} = {}) {
    Object.assign(this, {request, ownerId, onStatus, onMetrics, onTransfer, onOffer, Peer});
    this.state = 'disconnected'; this.reconnections = 0; this.closed = true;
    this.generation = 0; this.pendingConnection = false;
    this.channels = new Map(); this.samples = new Map(); this.directBytes = 0; this.relayBytes = 0; this.unknownBytes = 0;
  }
  status(state, reason = '') { this.state = state; this.reason = reason; this.onStatus(this.getConnectionStatus()); }
  getConnectionStatus() { return {state: this.state, reason: this.reason, role: this.role, sessionId: this.sessionId, safetyCode: this.safetyCode, peerId: this.peerId, verified: this.verified}; }
  getConnectionMetrics() { return this.metrics || {route: 'unknown'}; }
  async discoverDevices() {
    const devices = await deviceStore(this.ownerId()).list();
    return devices.map(device => ({...device, connected: device.id === this.peerId && this.pc?.connectionState === 'connected', availability: device.id === this.peerId ? this.state : 'unknown'}));
  }
  async trustDevice(name) {
    if (!this.verified || !this.peerId) throw Error('verify-peer-first');
    await this.store.trust(this.peerId, name);
  }
  async forgetDevice(id) {
    await deviceStore(this.ownerId()).revoke(id);
    if (id === this.peerId) await this.disconnectDevice('device-trust-revoked');
  }
  async pairDevice() {
    if (!this.closed || this.pendingConnection) throw Error('disconnect-first');
    this.pendingConnection = true; const generation = ++this.generation;
    try {
      const created = await this.request('/sessions', {});
      if (generation !== this.generation) throw Error('connection-cancelled');
      this.iceServers = created.iceServers;
      this.sessionId = created.sessionId; this.token = created.hostToken; this.role = 'host';
      this.start(); this.status('waiting'); return {sessionId: created.sessionId, code: created.code};
    } finally { this.pendingConnection = false; }
  }
  async connectDevice({sessionId, code}) {
    if (!this.closed || this.pendingConnection) throw Error('disconnect-first');
    this.pendingConnection = true; const generation = ++this.generation;
    try {
      const joined = await this.request('/sessions/authorize', {sessionId, code});
      if (generation !== this.generation) throw Error('connection-cancelled');
      this.iceServers = joined.iceServers;
      this.sessionId = joined.sessionId; this.token = joined.viewerToken; this.role = 'viewer';
      this.start(); this.status('connecting');
    } finally { this.pendingConnection = false; }
  }
  start({local = false} = {}) {
    this.closed = false; this.local = local; this.since = 0; this.pendingIce = []; this.verified = false; this.safetyCode = '';
    this.store = deviceStore(this.ownerId()); this.keys = null; this.peerId = ''; this.peerCounter = -1; this.counter = 0;
    this.lastSignal = Date.now(); this.started = Date.now(); this.reconnections = 0; this.channels.clear(); this.samples.clear();
    this.directBytes = this.relayBytes = this.unknownBytes = 0;
    this.pc = new this.Peer({iceServers: local ? [] : this.iceServers || [], iceTransportPolicy: 'all'});
    this.pc.onicecandidate = e => {
      if (e.candidate && !this.local) this.signal('ice', e.candidate.toJSON()).catch(e => this.status('signaling-error', e.message));
    };
    this.pc.ondatachannel = e => this.register(e.channel);
    this.pc.onconnectionstatechange = () => {
      if (this.closed) return;
      if (this.pc.connectionState === 'connected') {
        this.status(this.verified ? 'connected' : 'verify-peer'); this.measure().catch(() => {});
        for (const item of this.transfer?.items.values() || []) if (item.state === 'interrupted') this.transfer.resume(item.id);
      }
      if (['disconnected', 'failed'].includes(this.pc.connectionState)) {
        this.status('reconnecting', 'ICE disconnected; comprobando otra ruta');
        clearTimeout(this.retryTimer);
        this.retryTimer = setTimeout(() => this.reconnect().catch(e => this.status('nat-error', e.message)), 1500);
      }
    };
    this.statsTimer = setInterval(() => this.measure().catch(() => {}), 2000);
    this.expiryTimer = setTimeout(() => this.disconnectDevice('session-expired'), 7200000);
    if (!local) this.poll();
  }
  register(channel) {
    if (this.channels.has(channel.label)) { channel.close(); return; }
    this.channels.set(channel.label, channel);
    if (channel.label === 'kelo-transfer-v1') {
      this.transfer = new Transfer(channel, {onChange: this.onTransfer, onOffer: this.onOffer,
        maxMessageSize: () => this.pc.sctp?.maxMessageSize ?? 16 * 1024 + 512});
      channel.addEventListener('open', () => this.status(this.verified ? 'connected' : 'verify-peer'));
    }
  }
  openDataChannel(label, options = {}) {
    if (!this.pc || this.closed) throw Error('not-connected');
    if (this.channels.has(label)) return this.channels.get(label);
    const channel = this.pc.createDataChannel(label, {ordered: true, ...options}); this.register(channel); return channel;
  }
  sendData(label, data) {
    if (!this.verified) throw Error('verify-peer-first');
    const channel = this.channels.get(label);
    if (channel?.readyState !== 'open' || channel.bufferedAmount > 256 * 1024) throw Error('channel-unavailable-or-busy');
    channel.send(data);
  }
  receiveData(label, callback) {
    const channel = this.channels.get(label); if (!channel) throw Error('unknown-channel');
    const handler = e => { if (this.verified) callback(e.data); };
    channel.addEventListener('message', handler); return () => channel.removeEventListener('message', handler);
  }
  openMediaStream(stream) {
    if (!this.verified || this.role !== 'host') throw Error('verified-host-required');
    for (const track of stream.getTracks()) this.pc.addTrack(track, stream);
    return this.offer();
  }
  sendFile(file) { if (!this.verified) throw Error('verify-peer-first'); return this.transfer.sendFile(file); }
  receiveFile(id, sink) { if (!this.verified) throw Error('verify-peer-first'); return this.transfer.accept(id, sink); }
  verifyPeer() { if (!this.safetyCode || this.pc?.connectionState !== 'connected') throw Error('peer-not-ready'); this.verified = true; this.status('connected'); }
  async signal(type, payload) { if (this.closed) return; await this.request('/signals', {token: this.token, type, payload}); }
  async offer() {
    if (this.offering || this.closed || this.pc.signalingState !== 'stable') return;
    this.offering = true;
    try { await this.pc.setLocalDescription(await this.pc.createOffer()); await this.signal('offer', await this.signedLocal()); }
    finally { this.offering = false; }
  }
  async signedLocal() {
    this.keys ||= await this.store.identity();
    return signDescription(this.keys, this.pc.localDescription.toJSON(), this.sessionId + ':' + this.role, ++this.counter);
  }
  async description(payload) {
    const peer = await verifyDescription(payload, this.sessionId + ':' + (this.role === 'host' ? 'viewer' : 'host'), this.peerCounter);
    if (this.peerId && this.peerId !== peer.id) throw Error('device-identity-changed');
    this.peerId = peer.id; this.peerCounter = peer.counter;
    await this.pc.setRemoteDescription({type: payload.type, sdp: payload.sdp});
    for (const candidate of this.pendingIce.splice(0)) await this.pc.addIceCandidate(candidate);
    if (payload.type === 'offer') { await this.pc.setLocalDescription(await this.pc.createAnswer()); if (!this.local) await this.signal('answer', await this.signedLocal()); }
    const fingerprints = [this.pc.localDescription?.sdp, this.pc.remoteDescription?.sdp].map(s => s?.match(/a=fingerprint:sha-256 ([^\r\n]+)/i)?.[1]);
    if (fingerprints.every(Boolean)) {
      const code = (await digest(new TextEncoder().encode(fingerprints.sort().join('|')))).slice(0, 24).match(/.{4}/g).join('-');
      if (this.safetyCode && code !== this.safetyCode) { this.verified = false; this.transfer?.close('peer-identity-changed'); }
      this.safetyCode = code; this.onStatus(this.getConnectionStatus());
    }
    if ((await this.store.list()).some(device => device.id === this.peerId)) {
      this.verified = true; this.status(this.pc.connectionState === 'connected' ? 'connected' : 'connecting');
    }
  }
  async poll() {
    if (this.closed) return;
    try {
      const result = await this.request('/signals/pull', {token: this.token, since: this.since});
      if (this.closed) return;
      this.lastSignal = Date.now();
      if (['revoked', 'expired', 'ended'].includes(result.state)) { await this.disconnectDevice(result.state, false); return; }
      if (this.role === 'host' && result.state === 'authorized' && !this.pc.localDescription) {
        this.openDataChannel('kelo-transfer-v1'); await this.offer(); this.status('connecting');
      }
      for (const message of result.messages) {
        if (message.type === 'offer' || message.type === 'answer') await this.description(message.payload);
        else if (message.type === 'ice') {
          if (this.pc.remoteDescription) await this.pc.addIceCandidate(message.payload); else this.pendingIce.push(message.payload);
        } else if (message.type === 'bye') { await this.disconnectDevice('peer-ended', false); return; }
        this.since = Math.max(this.since, message.seq);
      }
      if (this.state === 'connecting' && Date.now() - this.started > 45000) this.status('nat-error', 'ICE no ha encontrado una ruta. No hay TURN configurado; también puede faltar el otro dispositivo.');
    } catch (error) {
      if (this.closed) return;
      if (Date.now() - this.lastSignal > 30000) { await this.disconnectDevice('authorization-lease-lost', false); return; }
      this.status('signaling-error', error.message);
    } finally { if (!this.closed) this.pollTimer = setTimeout(() => this.poll(), this.pc?.connectionState === 'connected' ? 5000 : 1000); }
  }
  async reconnect() {
    if (this.closed) throw Error('session-ended');
    if (this.local) throw Error('local-mode-requires-new-description-exchange');
    if (this.pc.connectionState === 'connected') return;
    if (++this.reconnections > 3) { this.status('nat-error', 'ICE agotó tres reintentos; sin ruta directa comprobada.'); return; }
    if (this.role === 'host') { this.pc.restartIce(); await this.offer(); }
    this.retryTimer = setTimeout(() => this.reconnect().catch(e => this.status('nat-error', e.message)), 10000);
  }
  async measure() {
    if (this.closed) return;
    const metrics = selectedRoute(await this.pc.getStats());
    if (metrics.pairId) {
      const total = metrics.bytesSent + metrics.bytesReceived;
      const previous = this.samples.get(metrics.pairId) || 0;
      const delta = Math.max(0, total - previous); this.samples.set(metrics.pairId, total);
      if (metrics.route === 'relay') this.relayBytes += delta;
      else if (metrics.route.startsWith('direct-')) this.directBytes += delta;
      else this.unknownBytes += delta;
    }
    this.metrics = {...metrics, directBytes: this.directBytes, relayBytes: this.relayBytes, unknownBytes: this.unknownBytes,
      reconnections: this.reconnections, bufferedBytes: [...this.channels.values()].reduce((n, c) => n + c.bufferedAmount, 0),
      cpuPercent: null, heapBytes: globalThis.performance?.memory?.usedJSHeapSize ?? null, disconnectReason: this.reason};
    this.onMetrics(this.metrics);
  }
  async revokeDevice() {
    if (this.role !== 'host') throw Error('host-required');
    try { if (this.peerId) await this.store.revoke(this.peerId); if (!this.local) await this.request('/revoke', {hostToken: this.token}); }
    finally { await this.disconnectDevice('revoked', false); }
  }
  async disconnectDevice(reason = 'disconnected', notify = true) {
    this.generation++;
    if (this.closed) return;
    this.closed = true; clearTimeout(this.pollTimer); clearTimeout(this.retryTimer); clearTimeout(this.expiryTimer); clearInterval(this.statsTimer);
    this.transfer?.close(reason); this.pc?.close(); this.verified = false; this.status('disconnected', reason);
    const token = this.token; this.token = ''; this.sessionId = '';
    if (notify && !this.local) await this.request('/end', {token}).catch(() => {});
  }
  // Advanced LAN fallback: copy SDP via a trusted local channel. No Render or STUN.
  async createLocalOffer() {
    if (!this.closed) throw Error('disconnect-first');
    this.sessionId = 'local-' + crypto.randomUUID();
    this.role = 'host'; this.start({local: true}); this.openDataChannel('kelo-transfer-v1');
    await this.pc.setLocalDescription(await this.pc.createOffer()); await this.gather(); return this.signedLocal();
  }
  async acceptLocalOffer(offer) {
    if (!this.closed) throw Error('disconnect-first');
    if (!/^local-[a-f0-9-]{36}:host$/.test(offer.identity?.context || '')) throw Error('local-session-invalid');
    this.sessionId = offer.identity.context.slice(0, -5);
    this.role = 'viewer'; this.start({local: true}); await this.description(offer); await this.gather(); return this.signedLocal();
  }
  async acceptLocalAnswer(answer) { if (!this.local || this.role !== 'host') throw Error('local-host-required'); await this.description(answer); }
  async gather() {
    if (this.pc.iceGatheringState === 'complete') return;
    await new Promise((resolve, reject) => {
      const pc = this.pc, timer = setTimeout(() => { pc.removeEventListener('icegatheringstatechange', check); reject(Error('ice-gather-timeout')); }, 10000);
      function check() { if (pc.iceGatheringState === 'complete') { clearTimeout(timer); pc.removeEventListener('icegatheringstatechange', check); resolve(); } }
      pc.addEventListener('icegatheringstatechange', check); check();
    });
  }
}
