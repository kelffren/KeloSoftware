
/** TTS nivel ligero (§10). HONESTIDAD TÉCNICA:
 * speechSynthesis reproduce en el altavoz local pero NO expone el flujo PCM -> NO se puede transmitir a una sala.
 * Por eso capturable:false siempre aquí. Transmisión de voz sintetizada = Fase 3, bloqueada hasta proveedor ONNX (Sherpa/Kokoro) que entregue PCM vía MediaStreamAudioDestinationNode. */
export class SystemTTSProvider{
 constructor(ctx){this.ctx=ctx||null}
 voices(lang){ return speechSynthesis.getVoices().filter(v=>v.lang?.startsWith(lang)) } // offline-capable no garantizable por API; se prefieren localService
 async speak(text,{lang='en',signal}={}){
   if(!('speechSynthesis' in window)) throw new Error('speechSynthesis UNSUPPORTED');
   return new Promise((res,rej)=>{ const u=new SpeechSynthesisUtterance(text); u.lang=lang==='en'?'en-US':'es-ES'; const vs=this.voices(lang); const local=vs.find(v=>v.localService); if(local)u.voice=local;
     u.onend=()=>res({played:true,capturable:false,voice:u.voice?.name||'default'}); u.onerror=e=>rej(e);
     if(signal) signal.addEventListener('abort',()=>{speechSynthesis.cancel();rej(new Error('ABORTED'))},{once:true});
     speechSynthesis.speak(u); });
 }
 /** Interfaz PCM futura: crea el destino capturable; hoy sin motor ONNX devuelve null documentado. */
 pcmDestination(){ if(!this.ctx) return null; const d=this.ctx.createMediaStreamDestination(); return {stream:d.stream,destination:d,engineConnected:false,note:'Sin motor ONNX conectado: no hay muestras PCM que capturar todavía'} }
}
export class VoiceCloningStub{ // §11 - fuera del camino crítico, gate de consentimiento
 async createProfile({consent}={}){ if(consent!==true) throw new Error('CONSENT_REQUIRED: clonación requiere consentimiento explícito del propietario de la voz'); return {available:false,reason:'OpenVoice no integrado; no probado en iPhone; usar voz sintética normal'} }
 async deleteProfile(){ return {deleted:true,note:'Sin perfil almacenado en MVP'} }
}
