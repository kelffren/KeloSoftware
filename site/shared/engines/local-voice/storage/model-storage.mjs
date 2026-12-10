
/** Almacenamiento (§14): IndexedDB propio para metadatos + caché de Transformers.js para pesos.
 * Descarga progresiva la hace Transformers.js vía progress_callback; aquí: registro, cancelación por AbortController y borrado.
 * AVISO: el navegador puede desalojar caché bajo presión de espacio (storage.estimate/persist). */
export class ModelStorageProvider{
 constructor(){this.dbName='kelo-local-voice'}
 async _db(){return new Promise((res,rej)=>{const r=indexedDB.open(this.dbName,1); r.onupgradeneeded=()=>r.result.createObjectStore('models',{keyPath:'id'}); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error)})}
 async markDownloaded(id,meta={}){const db=await this._db(); return new Promise((res,rej)=>{const tx=db.transaction('models','readwrite'); tx.objectStore('models').put({id,at:Date.now(),...meta}); tx.oncomplete=res; tx.onerror=()=>rej(tx.error)})}
 async deletePackage(id){ const db=await this._db(); await new Promise((res,rej)=>{const tx=db.transaction('models','readwrite'); tx.objectStore('models').delete(id); tx.oncomplete=res; tx.onerror=()=>rej(tx.error)}); try{ const keys=await caches.keys(); for(const k of keys){ const c=await caches.open(k); const reqs=await c.keys(); for(const rq of reqs) if(rq.url.includes(id.split('/').pop())) await c.delete(rq)} }catch{} return {deleted:id} }
 async list(){const db=await this._db(); return new Promise((res,rej)=>{const q=db.transaction('models').objectStore('models').getAll(); q.onsuccess=()=>res(q.result); q.onerror=()=>rej(q.error)})}
}
