
/** AudioWorkletProcessor: envía bloques PCM Float32 al hilo principal. Sin este archivo, capture usa fallback. */
class KeloPCM extends AudioWorkletProcessor{ process(inputs){ const ch=inputs[0]?.[0]; if(ch) this.port.postMessage(ch.slice(0)); return true } }
registerProcessor('kelo-pcm',KeloPCM);
