
/** Contratos de proveedores / Provider contracts (JSDoc typedefs).
 * Cada proveedor: métodos async con {signal, timeoutMs} -> {value,ms} o KeloVoiceError.
 * Sustituir un proveedor NO debe tocar la UI (desacople pedido en §6).
 * @typedef {Object} OpOpts @property {AbortSignal} [signal] @property {number} [timeoutMs]
 * AudioCaptureProvider: start({onChunk,signal}) -> stop()
 * VoiceActivityProvider: push(samples)->{isSpeech,shouldSegment}
 * SpeechRecognitionProvider: load(opts), transcribe(Float32Array, {language,signal})->{text,language,ms}
 * LanguageDetectionProvider: detect(textOrAudio)->{language,confidence} (MVP: idioma elegido por usuario + Whisper language field)
 * TranslationProvider: load(pair,opts), translate(text,{from,to,signal})->{text,skipped,deduped}
 * SpeechSynthesisProvider: speak(text,{lang,signal})->{played, capturable:boolean}
 * VoiceCloningProvider: DISABLED stub, requiere consentimiento explícito.
 * DeviceCapabilityProvider: probe()->{tier,webgpu,simd,cores,workers,storageMB}
 * ModelStorageProvider: download(id,{onProgress,signal}), delete(id), list()
 * RoomTransportProvider: Fase 2 implementada en laboratorio (transport/room-transport.mjs):
 *   WebRTCRoomTransport {host({localStream,roomId})->inviteCode, join(code,{localStream})->answerCode,
 *   acceptAnswer(code), sendIntervention(msg), close(), state} + señalización por enlace
 *   (transport/signaling.mjs) o PollingSignalingProvider (interfaz, NO desplegada).
 */
export const CONTRACT_VERSION='1.0.0';
