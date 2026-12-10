
/** Captura: getUserMedia -> AudioContext -> AudioWorklet si disponible, fallback Analyser/Script.
 * Buffer circular limitado + backpressure: si la cola supera maxSegments, se descarta el segmento más viejo y se cuenta. */
export class CircularBuffer{ constructor(max=50){this.max=max;this.q=[];this.dropped=0} push(x){this.q.push(x); if(this.q.length>this.max){this.q.shift();this.dropped++}} shift(){return this.q.shift()} get size(){return this.q.length} }
export async function createCapture({onChunk}={}){
 const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
 const ctx=new AudioContext({sampleRate:16000}); const src=ctx.createMediaStreamSource(stream);
 let worklet=false;
 try{ await ctx.audioWorklet.addModule(new URL('../workers/pcm-worklet.js',import.meta.url)); const node=new AudioWorkletNode(ctx,'kelo-pcm'); node.port.onmessage=e=>onChunk?.(e.data); src.connect(node); worklet=true }catch{ /* fallback abajo */ }
 if(!worklet){ const an=ctx.createAnalyser(); an.fftSize=2048; src.connect(an); const buf=new Float32Array(an.fftSize); const tick=()=>{an.getFloatTimeDomainData(buf); onChunk?.(buf.slice(0,1024));}; const iv=setInterval(tick,64); return {stream,ctx,worklet:false,stop(){clearInterval(iv);stream.getTracks().forEach(t=>t.stop());ctx.close()}} }
 return {stream,ctx,worklet:true,stop(){stream.getTracks().forEach(t=>t.stop());ctx.close()}};
}
