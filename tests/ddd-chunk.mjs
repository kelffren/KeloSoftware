import assert from 'node:assert/strict';import {chunk,plan,assemble} from '../scripts/ddd-chunk.mjs';
let x=123;const base=Buffer.from(Array.from({length:1024*1024},()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return x&255}));
const next=Buffer.concat([base.subarray(0,200000),Buffer.from('new content'),base.subarray(200000)]);
const p=plan(base,next);const objects=new Map(chunk(base).map(c=>[c.hash,c.data]));for(const [h,c] of p.missing)objects.set(h,c.data);
assert.deepEqual(assemble(p,objects),next);assert.equal(plan(base,base).transferBytes,0);assert.ok(p.transferBytes<next.length);assert.equal(chunk(Buffer.alloc(0)).length,0);assert.throws(()=>chunk(base,{avg:3}));const bad=new Map(objects);bad.set(p.chunks[0].hash,Buffer.alloc(p.chunks[0].bytes));assert.throws(()=>assemble(p,bad));console.log(JSON.stringify({full:next.length,delta:p.transferBytes,manifestBytes:Buffer.byteLength(JSON.stringify({hash:p.hash,bytes:p.bytes,chunks:p.chunks}))}));
