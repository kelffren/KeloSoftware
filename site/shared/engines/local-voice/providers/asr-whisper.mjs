
/** ASR local Whisper tiny multilingüe vía Transformers.js (§8). Llamada real a pipeline, sin mock.
 * WebGPU solo si probe lo aprueba; fallback WASM. Audio nunca sale del dispositivo tras descargar el modelo. */
import {KeloVoiceError,E,withTimeout} from '../errors.mjs';
export class WhisperASRProvider{
 constructor({device='wasm'}={}){this.device=device;this.pipe=null}
 async load({signal,timeoutMs=180000,onProgress}={}){
   if(this.pipe) return {ready:true};
   const lib=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.3.1/+esm');
   lib.env.allowLocalModels=false;
   try{ const {value,ms}=await withTimeout(lib.pipeline('automatic-speech-recognition','onnx-community/whisper-tiny',{device:this.device,dtype:'q8',progress_callback:onProgress}),timeoutMs,signal); this.pipe=value; return {ready:true,ms,device:this.device} }
   catch(e){ if(this.device==='webgpu'){ this.device='wasm'; return this.load({signal,timeoutMs,onProgress}) } throw new KeloVoiceError(E.MODEL,'Whisper load failed',e) }
 }
 async transcribe(audio,{language='spanish',signal,timeoutMs=60000}={}){
   if(!this.pipe) await this.load({signal});
   const {value,ms}=await withTimeout(this.pipe(audio,{language,task:'transcribe',chunk_length_s:30}),timeoutMs,signal);
   return {text:(value.text||'').trim(),language,ms};
 }
}
