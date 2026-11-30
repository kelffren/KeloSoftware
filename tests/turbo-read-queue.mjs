import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';const src=await readFile('site/core/turbo-read-queue.js','utf8');const {createReadQueue}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));const q=createReadQueue({limit:2,delay:async()=>{}});let active=0,peak=0;await Promise.all(Array.from({length:8},()=>q.submit(async()=>{peak=Math.max(peak,++active);await Promise.resolve();active--})));assert.equal(peak,2);let attempts=0;assert.equal(await q.submit(async()=>{if(++attempts<3)throw Object.assign(Error('temporary'),{retryable:true});return 7}),7);assert.equal(attempts,3);await assert.rejects(q.submit(async()=>{throw Error('permanent')}));assert.equal(q.metrics().retried,2);
// Regression coverage for invalid configuration and non-Error rejections.
for(const limit of [0,-1,1.5,NaN,Infinity])assert.throws(()=>createReadQueue({limit}),RangeError);
for(const retries of [-1,1.5,NaN,Infinity])assert.throws(()=>createReadQueue({retries}),RangeError);
await assert.rejects(q.submit(null),TypeError);
for(const reason of [null,undefined,'failure',{retryable:'true'}]){
 let calls=0;
 await q.submit(async()=>{calls++;throw reason}).then(()=>assert.fail('expected rejection'),error=>assert.equal(error,reason));
 assert.equal(calls,1);
}
const priorityQueue=createReadQueue({limit:1});
const order=[];let release;
const first=priorityQueue.submit(()=>new Promise(resolve=>{release=resolve}));
const low=priorityQueue.submit(()=>order.push('low'),'low');
const high=priorityQueue.submit(()=>order.push('high'));
release();await Promise.all([first,low,high]);
assert.deepEqual(order,['high','low']);
console.log('Read queue PASS');
