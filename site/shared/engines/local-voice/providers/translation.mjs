
/** Traducción local OPUS-MT vía Transformers.js (§9). ES<->EN únicamente en MVP. */
import {KeloVoiceError,E,withTimeout} from '../errors.mjs';
export function needsTranslation(from,to){return !!from&&!!to&&from!==to}
export function dedupeKey(text,from,to){return `${from}>${to}:${text.trim().toLowerCase()}`}
export class OpusMTTranslationProvider{
 constructor(){this.pipes={};this.cache=new Map();this.lib=null}
 async _loadLib(){ if(!this.lib) this.lib=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.3.1/+esm'); return this.lib }
 async load(from,to,{signal,timeoutMs=120000,onProgress}={}){
   if(!needsTranslation(from,to)) return {skipped:true};
   const id=from==='es'&&to==='en'?'Xenova/opus-mt-es-en':from==='en'&&to==='es'?'Xenova/opus-mt-en-es':null;
   if(!id) throw new KeloVoiceError(E.UNSUPPORTED,`par no soportado en MVP: ${from}->${to}`);
   if(this.pipes[id]) return {model:id};
   const {pipeline,env}=await this._loadLib(); env.allowLocalModels=false;
   const {value,ms}=await withTimeout(pipeline('translation',id,{progress_callback:onProgress}),timeoutMs,signal);
   this.pipes[id]=value; return {model:id,ms};
 }
 async translate(text,{from,to,signal,timeoutMs=30000}={}){
   const clean=(text||'').trim(); if(!clean) return {text:'',skipped:true};
   if(!needsTranslation(from,to)) return {text:clean,skipped:true};
   const key=dedupeKey(clean,from,to); if(this.cache.has(key)) return {text:this.cache.get(key),deduped:true};
   await this.load(from,to,{signal});
   const id=from==='es'?'Xenova/opus-mt-es-en':'Xenova/opus-mt-en-es';
   // Mejor esfuerzo: números y nombres propios se conservan porque OPUS-MT copia tokens desconocidos; sin garantía - documentado.
   const {value,ms}=await withTimeout(this.pipes[id](clean),timeoutMs,signal);
   const out=(Array.isArray(value)?value[0]?.translation_text:value?.translation_text)||'';
   this.cache.set(key,out); if(this.cache.size>200)this.cache.delete(this.cache.keys().next().value);
   return {text:out,ms};
 }
}
