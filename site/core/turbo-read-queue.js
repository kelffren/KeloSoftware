// Read-only scheduler: bounded concurrency, retry only transient read failures.
export function createReadQueue({limit=4,retries=2,delay=ms=>new Promise(r=>setTimeout(r,ms))}={}){
if(!Number.isSafeInteger(limit)||limit<1)throw new RangeError('limit must be a positive integer');
if(!Number.isSafeInteger(retries)||retries<0)throw new RangeError('retries must be a nonnegative integer');
let active=0;const waiting=[];const metrics={completed:0,retried:0,failed:0};
function pump(){while(active<limit&&waiting.length){const job=waiting.shift();active++;run(job).finally(()=>{active--;pump()})}}
async function run(job){try{for(let i=0;;i++){try{const result=await job.fn();metrics.completed++;job.resolve(result);return}catch(e){if(i>=retries||e?.retryable!==true)throw e;metrics.retried++;await delay(Math.min(2000,250*2**i))}}}catch(e){metrics.failed++;job.reject(e)}}
return {submit(fn,priority){if(typeof fn!=='function')return Promise.reject(new TypeError('read job must be a function'));return new Promise((resolve,reject)=>{const job={fn,resolve,reject,priority};const next=priority==='low'?-1:waiting.findIndex(x=>x.priority==='low');if(next<0)waiting.push(job);else waiting.splice(next,0,job);pump()})},metrics(){return {...metrics,active,waiting:waiting.length}}}}
