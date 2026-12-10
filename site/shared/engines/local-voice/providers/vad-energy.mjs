
/** VAD por energía + segmentación por pausa (§7). Puro y testeable.
 * Por qué energía primero: Silero ONNX es Fase 5; esto funciona ya sin descargar modelo.
 * No interpreta silencios como palabras: segmentos sin energía suficiente se descartan. */
export class EnergyVAD{
 constructor({threshold=0.02,pauseMs=500,minSpeechMs=300,sampleRate=16000}={}){this.threshold=threshold;this.pauseMs=Math.min(700,Math.max(300,pauseMs));this.minSpeechMs=minSpeechMs;this.sr=sampleRate;this.speechMs=0;this.silenceMs=0;this.inSpeech=false}
 rms(s){let sum=0;for(const v of s)sum+=v*v;return Math.sqrt(sum/s.length)}
 /** @returns {{isSpeech:boolean,shouldSegment:boolean}} */
 push(samples){
   const dur=samples.length/this.sr*1000; const isSpeech=this.rms(samples)>this.threshold;
   if(isSpeech){this.inSpeech=true;this.speechMs+=dur;this.silenceMs=0}else if(this.inSpeech){this.silenceMs+=dur}
   const shouldSegment=this.inSpeech && this.silenceMs>=this.pauseMs && this.speechMs>=this.minSpeechMs;
   if(shouldSegment){this.inSpeech=false;this.speechMs=0;this.silenceMs=0}
   return {isSpeech,shouldSegment};
 }
}
export function shouldSegmentPure({inSpeech,silenceMs,speechMs,pauseMs,minSpeechMs}){return inSpeech&&silenceMs>=pauseMs&&speechMs>=minSpeechMs}
