/**
 * KELO Academy — Sonidos de la videollamada de Kelffren (nivel Zoom profesional).
 *
 * Qué es: efectos cortos y suaves generados en local con WebAudio. Sin assets
 * de pago, sin claves, sin red y sin coste. Nada de síntesis de voz y nada de
 * «onda de voz» del fundador (vetado): esto son solo tonos de interfaz.
 *
 * Cuándo suena cada efecto:
 *  - ring:    timbre de videollamada entrante (dos tonos suaves, se repite).
 *  - connect: conexión al aceptar la llamada (subida breve).
 *  - click:   clic sutil al tocar un control de la barra.
 *  - hangup:  bajada breve al colgar o declinar.
 *  - chime:   campanita suave al completar el plan.
 *
 * Reglas de navegador y de respeto: el contexto de audio se crea/reanuda solo
 * tras un gesto del usuario (política de autoplay), el volumen es bajo
 * (ganancia 0.07) y si el dispositivo no soporta WebAudio, todo calla sin error.
 * SOUND_CUES es data pura (frecuencias/duraciones) para poder probarla en Node.
 */
export const SOUND_CUES=Object.freeze({
 ring:Object.freeze({notes:Object.freeze([{f:880,t:0,d:.35},{f:1174,t:.42,d:.5}]),gap:2200}),
 connect:Object.freeze({notes:Object.freeze([{f:660,t:0,d:.12},{f:990,t:.13,d:.22}]),gap:0}),
 click:Object.freeze({notes:Object.freeze([{f:1200,t:0,d:.05}]),gap:0}),
 hangup:Object.freeze({notes:Object.freeze([{f:880,t:0,d:.12},{f:587,t:.13,d:.25}]),gap:0}),
 chime:Object.freeze({notes:Object.freeze([{f:1318,t:0,d:.3},{f:1568,t:.18,d:.45}]),gap:0}),
});
const MASTER_GAIN=0.07;
let ctx=null;
function audioContext(){
 try{
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!AC)return null;
  if(!ctx)ctx=new AC();
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  return ctx.state==='running'?ctx:null;
 }catch{return null}
}
/** Reproduce un efecto por nombre. Devuelve true si sonó; false si no se pudo
 *  (sin WebAudio o aún sin gesto del usuario). Nunca lanza. */
export function playCallSound(name){
 const cue=SOUND_CUES[name];if(!cue)return false;
 const ac=audioContext();if(!ac)return false;
 try{
  const gain=ac.createGain();gain.gain.value=MASTER_GAIN;gain.connect(ac.destination);
  const t0=ac.currentTime+0.01;
  for(const n of cue.notes){
   const osc=ac.createOscillator(),g=ac.createGain();
   osc.type='sine';osc.frequency.value=n.f;
   g.gain.setValueAtTime(0,t0+n.t);
   g.gain.linearRampToValueAtTime(1,t0+n.t+0.02);
   g.gain.exponentialRampToValueAtTime(0.001,t0+n.t+n.d);
   osc.connect(g);g.connect(gain);osc.start(t0+n.t);osc.stop(t0+n.t+n.d+0.05);
  }
  return true;
 }catch{return false}
}
