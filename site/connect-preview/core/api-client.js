import {createReadQueue} from '../../core/turbo-read-queue.js';
const queue=createReadQueue();
const inflight=new Map();const stats={requests:0,shared:0,errors:0};
async function perform(url,opts){const r=await fetch(url,{...opts,signal:opts?.signal||AbortSignal.timeout(30000)});const j=await r.json().catch(()=>({}));if(!r.ok){const err=Error([j.msg||j.message||j.error||'HTTP '+r.status,j.code?'Meta '+j.code:'',j.detail||''].filter(Boolean).join(' · '));err.httpStatus=r.status;err.retryable=[502,503,504].includes(r.status);throw err}return j}
export function loginIdentifier(value){const raw=value.trim().toLowerCase();if(raw.includes('@'))return raw;const normalized=/^\+?[\d ()-]{7,25}$/.test(raw)?'phone-'+raw.replace(/\D/g,''):raw;return normalized+'@seller.kelo.invalid'}

export async function request(url,opts={}){const method=(opts.method||'GET').toUpperCase();if(method!=='GET'||opts.body||opts.signal){stats.requests++;return perform(url,opts)}const headers=[...new Headers(opts.headers).entries()].sort();const key=JSON.stringify([String(url),headers,opts.credentials,opts.cache,opts.mode,opts.redirect,opts.referrer,opts.referrerPolicy,opts.integrity]);let pending=inflight.get(key);if(pending){stats.shared++;return structuredClone(await pending)}stats.requests++;pending=queue.submit(()=>perform(url,opts),opts.priority);inflight.set(key,pending);try{return structuredClone(await pending)}catch(e){stats.errors++;throw e}finally{if(inflight.get(key)===pending)inflight.delete(key)}}
export function requestMetrics(){return {...stats,active:inflight.size,queue:queue.metrics()}}
if(typeof window!=='undefined')window.keloRequestMetrics=requestMetrics;
