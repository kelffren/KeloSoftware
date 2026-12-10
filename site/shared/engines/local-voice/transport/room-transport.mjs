/**
 * RoomTransportProvider — Fase 2 IMPLEMENTADA en el laboratorio (no portada al repo, no probada físicamente).
 *
 * Qué hace de verdad:
 * - RTCPeerConnection con ICE_SERVERS (STUN públicos + TURN Open Relay gratuito best-effort, ver ice-config.mjs).
 * - Señalización por enlace/código (signaling.mjs): offer/answer con candidatos ICE ya reunidos
 *   (se espera a iceGatheringState=complete, con timeout, porque sin servidor no hay trickle posible).
 * - DataChannel "kelo-interventions": intervenciones como JSON {seq, mode, sourceLang, targetLang,
 *   sourceText, translatedText, asrMs, mtMs}. En English Only / modo traducido, el EMISOR reconoce y
 *   traduce en su dispositivo (§16) y envía el texto; el RECEPTOR sintetiza localmente con su TTS.
 *   El audio sintetizado NO viaja por la red: transmitir PCM sintetizado espera al proveedor TTS
 *   ONNX de Fase 3 (ver providers/tts.mjs). Lo que viaja en modo traducido es texto, no audio.
 * - Pista de audio WebRTC para VOZ NATURAL: el micrófono va directo, sin ASR/MT/TTS en el camino.
 * - Nunca se mezclan ambos: el llamante decide el modo por intervención; `mode` viaja en cada mensaje.
 *
 * Si la conexión ICE falla (directo imposible + relay gratuito sin responder), el estado pasa a
 * "failed" con el error real NO_RELAY_OR_UNREACHABLE. Sin TURN propio no se puede garantizar
 * conexión universal: eso es exactamente el primer gasto futuro cuando haya alumnos de pago.
 */
import { KeloVoiceError } from '../errors.mjs';
import { ICE_SERVERS, ICE_CONFIG_NOTE } from './ice-config.mjs';
import { LinkSignalingProvider } from './signaling.mjs';

export const TRANSPORT_STATES = ['new', 'connecting', 'connected', 'disconnected', 'failed', 'closed'];
const ALLOWED = {
  new: ['connecting', 'closed'],
  connecting: ['connected', 'disconnected', 'failed', 'closed'],
  connected: ['disconnected', 'failed', 'closed'],
  disconnected: ['connecting', 'connected', 'failed', 'closed'],
  failed: ['connecting', 'closed'],
  closed: [],
};

/** Máquina de estados pura (testeable en Node sin WebRTC). Rechaza transiciones imposibles. */
export class TransportStateMachine {
  constructor(onChange) { this.state = 'new'; this.history = ['new']; this.onChange = onChange || null; }
  transition(to) {
    if (to === this.state) return this.state;
    if (!ALLOWED[this.state]?.includes(to))
      throw new KeloVoiceError('TRANSPORT_STATE', `transición no permitida: ${this.state} -> ${to}`);
    this.state = to; this.history.push(to); this.onChange?.(to); return to;
  }
}

export class WebRTCRoomTransport {
  /**
   * @param {Object} [opts]
   * @param {Function} [opts.peerConnectionFactory] inyectable para tests; por defecto RTCPeerConnection del navegador.
   * @param {Object} [opts.signaling] proveedor con encode/decode (por defecto LinkSignalingProvider).
   * @param {number} [opts.iceGatherTimeoutMs] tope de espera reuniendo candidatos para la invitación.
   */
  constructor({ peerConnectionFactory, signaling, iceServers = ICE_SERVERS, iceGatherTimeoutMs = 4000, onState, onMessage, onRemoteTrack, onError } = {}) {
    this.factory = peerConnectionFactory || ((cfg) => new RTCPeerConnection(cfg));
    this.signaling = signaling || new LinkSignalingProvider();
    this.iceServers = iceServers; this.iceGatherTimeoutMs = iceGatherTimeoutMs;
    this.onMessage = onMessage || null; this.onRemoteTrack = onRemoteTrack || null; this.onError = onError || null;
    this.sm = new TransportStateMachine(onState);
    this.pc = null; this.dc = null; this.mode = 'natural';
  }
  get state() { return this.sm.state; }
  get iceNote() { return ICE_CONFIG_NOTE; }

  _newPeerConnection() {
    const pc = this.factory({ iceServers: this.iceServers });
    pc.oniceconnectionstatechange = () => {
      const s = pc.iceConnectionState;
      if (s === 'checking') this.sm.transition('connecting');
      else if (s === 'connected' || s === 'completed') { if (this.state !== 'closed') this.sm.transition('connected'); }
      else if (s === 'disconnected') { if (this.state === 'connected') this.sm.transition('disconnected'); }
      else if (s === 'failed') {
        const err = new KeloVoiceError('NO_RELAY_OR_UNREACHABLE',
          'La conexión directa falló y el TURN gratuito compartido no respondió. Sin TURN propio no hay conexión garantizada en esta red.');
        if (this.state !== 'closed') this.sm.transition('failed');
        this.onError?.(err);
      }
    };
    pc.ontrack = (ev) => this.onRemoteTrack?.(ev.streams?.[0] || null, ev);
    return pc;
  }
  _wireDataChannel(dc) {
    this.dc = dc;
    dc.onmessage = (ev) => {
      let msg; try { msg = JSON.parse(ev.data); } catch { return; } // texto no-JSON se ignora, no rompe la sala
      this.onMessage?.(msg);
    };
  }
  _addLocalTracks(localStream) { localStream?.getTracks?.().forEach((t) => this.pc.addTrack(t, localStream)); }
  /** Espera a reunir candidatos ICE (sin trickle: la invitación debe llevarlos dentro del SDP). */
  _waitIceComplete() {
    if (this.pc.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise((res) => {
      const done = () => { cleanup(); res(); };
      const onChange = () => { if (this.pc.iceGatheringState === 'complete') done(); };
      const timer = setTimeout(done, this.iceGatherTimeoutMs); // con timeout: candidatos parciales > quedarse colgado
      const cleanup = () => { clearTimeout(timer); this.pc.removeEventListener?.('icegatheringstatechange', onChange); };
      this.pc.addEventListener('icegatheringstatechange', onChange);
    });
  }

  /** Anfitrión: crea la sala y devuelve el código de invitación (offer) para compartir. */
  async host({ localStream, roomId, ttlMs } = {}) {
    if (this.state !== 'new') throw new KeloVoiceError('TRANSPORT_STATE', `host() desde estado ${this.state}`);
    this.sm.transition('connecting');
    this.pc = this._newPeerConnection();
    this._wireDataChannel(this.pc.createDataChannel('kelo-interventions'));
    this._addLocalTracks(localStream);
    await this.pc.setLocalDescription(await this.pc.createOffer());
    await this._waitIceComplete();
    return this.signaling.encode({ kind: 'offer', roomId, sdp: this.pc.localDescription }, { ttlMs });
  }

  /** Invitado: acepta una offer y devuelve el código de respuesta (answer) para devolver al anfitrión. */
  async join(offerCode, { localStream } = {}) {
    if (this.state !== 'new') throw new KeloVoiceError('TRANSPORT_STATE', `join() desde estado ${this.state}`);
    const invite = this.signaling.decode(offerCode);
    if (invite.kind !== 'offer') throw new KeloVoiceError('SIGNAL_FORMAT', 'este código es una answer, no una offer');
    this.sm.transition('connecting');
    this.pc = this._newPeerConnection();
    this.pc.ondatachannel = (ev) => this._wireDataChannel(ev.channel);
    this._addLocalTracks(localStream);
    await this.pc.setRemoteDescription(invite.sdp);
    await this.pc.setLocalDescription(await this.pc.createAnswer());
    await this._waitIceComplete();
    return this.signaling.encode({ kind: 'answer', roomId: invite.roomId, sdp: this.pc.localDescription });
  }

  /** Anfitrión: completa el apretón de manos con la answer del invitado. */
  async acceptAnswer(answerCode) {
    const invite = this.signaling.decode(answerCode);
    if (invite.kind !== 'answer') throw new KeloVoiceError('SIGNAL_FORMAT', 'este código es una offer, no una answer');
    if (!this.pc) throw new KeloVoiceError('TRANSPORT_STATE', 'acceptAnswer() sin host() previo');
    await this.pc.setRemoteDescription(invite.sdp);
  }

  /**
   * Envía una intervención por DataChannel.
   * mode 'natural': el audio ya viaja por la pista WebRTC; aquí solo va el subtítulo opcional (sourceText).
   * mode 'translated': el emisor ya reconoció+tradujo en local; el receptor sintetiza al recibir.
   */
  sendIntervention(msg) {
    if (!this.dc || this.dc.readyState !== 'open')
      throw new KeloVoiceError('TRANSPORT_NOT_CONNECTED', `DataChannel no abierto (estado transporte: ${this.state})`);
    const payload = { type: 'intervention', sentAt: Date.now(), ...msg };
    this.dc.send(JSON.stringify(payload));
    return payload;
  }
  close() {
    try { this.dc?.close(); } catch {}
    try { this.pc?.close(); } catch {}
    if (this.state !== 'closed') this.sm.transition('closed');
  }
}

/**
 * Interfaz SOLO (no desplegado): señalización por polling siguiendo el patrón de KELO Meet
 * sobre el backend existente kelo-software-inbox (salas en memoria, token de sala, polling
 * del invitado), el mismo patrón que usa el PvP de Time Rush. NO se inventa ningún endpoint:
 * hasta que no exista en ese backend, cada método lanza SIGNALING_NOT_DEPLOYED.
 * Cuando se porte al repo, esta clase es la que se implementa; LinkSignalingProvider
 * seguirá sirviendo para pruebas sin servidor.
 */
export class PollingSignalingProvider {
  constructor({ baseUrl = null } = {}) { this.baseUrl = baseUrl; }
  _notDeployed() {
    throw new KeloVoiceError('SIGNALING_NOT_DEPLOYED',
      'PollingSignalingProvider es solo interfaz: el endpoint de señalización de salas en kelo-software-inbox aún no existe. Piloto: usa LinkSignalingProvider ($0, sin servidor).');
  }
  async createRoom() { this._notDeployed(); }
  async sendDescription() { this._notDeployed(); }
  async pollDescription() { this._notDeployed(); }
}

/**
 * Ruta anterior conservada por compatibilidad con la UI de Fase 1:
 * el stub que lanzaba PHASE2_NOT_IMPLEMENTED ya NO es el camino por defecto;
 * queda documentado en AUDIT.md y en git conceptual de la Fase 1. Usar WebRTCRoomTransport.
 * @deprecated usar WebRTCRoomTransport
 */
export class RoomTransportStub {
  async join() { throw new Error('PHASE2_SUPERSEDED: usa WebRTCRoomTransport (Fase 2 implementada en el laboratorio; ver PILOT-10.md)'); }
}
export const ROOMS = [{ id: 'english-coffee', name: 'English Coffee' }, { id: 'beginners-english', name: 'Beginners English' }, { id: 'business-english', name: 'Business English' }, { id: 'job-interview', name: 'Job Interview' }, { id: 'natural-english', name: 'Natural English' }, { id: 'global-lounge', name: 'Global Lounge' }];
