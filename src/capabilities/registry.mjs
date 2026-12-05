// Stable capability IDs; adapters are loaded only on demand.
export function createRegistry({maxConcurrent=2}={}) {
 if(!Number.isInteger(maxConcurrent)||maxConcurrent<1) throw new Error('Invalid concurrency');
 const entries=new Map(), loaded=new Map(); let active=0;
 return Object.freeze({
 register(id,loader){if(entries.has(id)||typeof loader!=='function')throw new Error('Invalid or duplicate capability: '+id);entries.set(id,loader);},
 list(){return [...entries.keys()];},
 async call(id,input){if(!entries.has(id))throw new Error('Unknown capability: '+id);if(active>=maxConcurrent)throw new Error('Capability engine busy; retry later');active++;try{if(!loaded.has(id)){const p=Promise.resolve().then(entries.get(id));loaded.set(id,p);p.catch(()=>{if(loaded.get(id)===p)loaded.delete(id);});}const fn=await loaded.get(id);if(typeof fn!=='function')throw new Error('Invalid adapter');return await fn(input);}finally{active--;}},
 release(id){loaded.delete(id);}
 });
}
export const KELO=createRegistry();
KELO.register('prediction.maxBid',()=>import('./valuation.mjs').then(m=>m.maxBid));
KELO.register('prediction.comparables',()=>import('./valuation.mjs').then(m=>m.comparables));
KELO.register('web.extractData',()=>import('./web.mjs').then(m=>m.extractData));
