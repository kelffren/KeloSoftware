
/** Pipeline (§7): captura -> VAD -> segmento -> ASR -> traducción -> TTS.
 * Reglas: no sintetizar parciales, IDs de secuencia, cancelar traducción obsoleta, anti-eco: pausa captura mientras suena TTS. */
import {EnergyVAD} from './providers/vad-energy.mjs';
export class InterventionSequencer{ constructor(){this.next=1;this.latest=0} issue(){const id=this.next++; this.latest=id; return id} isCurrent(id){return id===this.latest} cancelObsolete(id){return id!==this.latest} }
export class LocalVoicePipeline{
 constructor({asr,translator,tts,vad=new EnergyVAD({}),onState,onSubtitle}={}){Object.assign(this,{asr,translator,tts,vad,onState,onSubtitle}); this.seq=new InterventionSequencer(); this.buffer=[]; this.speaking=false; this.currentAbort=null}
 feed(samples){ if(this.speaking) return; // protección anti-bucle: no capturar mientras se reproduce voz sintetizada
   const r=this.vad.push(samples); if(r.isSpeech) this.buffer.push(...samples); if(r.shouldSegment && this.buffer.length){ const seg=new Float32Array(this.buffer); this.buffer=[]; this.processSegment(seg) } }
 async processSegment(audio){
   const id=this.seq.issue(); this.currentAbort?.abort(); const ac=new AbortController(); this.currentAbort=ac;
   try{ this.onState?.('Escuchando'); const asrRes=await this.asr.transcribe(audio,{signal:ac.signal}); if(!asrRes.text) return;
     this.onSubtitle?.({id,text:asrRes.text,final:false});
     this.onState?.('Traduciendo'); const tr=await this.translator.translate(asrRes.text,{signal:ac.signal});
     if(this.seq.cancelObsolete(id) && id!==this.seq.latest) return; // traducción obsoleta descartada
     this.onSubtitle?.({id,text:tr.text,source:asrRes.text,final:true});
     if(tr.text){ this.onState?.('Generando voz'); this.speaking=true; try{ await this.tts.speak(tr.text,{signal:ac.signal}) } finally{ this.speaking=false } }
     this.onState?.('Escuchando');
   }catch(e){ if(e?.code!=='ABORTED') this.onState?.('Modo no disponible'); }
 }
}
