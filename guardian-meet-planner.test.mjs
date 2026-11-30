import test from 'node:test';
import assert from 'node:assert/strict';
import {planRelay} from './guardian-meet-planner.mjs';
const nodes=Array.from({length:50},(_,i)=>({id:String(i),consent:true,visible:true,uploadBudgetBps:4500000}));
test('50 nodes, bounded fanout and depth, no cycles',()=>{
 const p=planRelay(nodes,'0',1500000,4);
 assert.equal(p.unserved.length,0);assert.equal(p.edges.length,49);
 const seen=new Set(['0']),counts=new Map();
 for(const e of p.edges){assert.ok(seen.has(e.from));assert.ok(!seen.has(e.to));seen.add(e.to);assert.ok(e.depth<=4);counts.set(e.from,(counts.get(e.from)||0)+1);}
 assert.ok([...counts.values()].every(x=>x<=3));
});
test('no consent means no relay',()=>{const p=planRelay(nodes.map(n=>({...n,consent:n.id==='0'})),'0');assert.equal(p.edges.length,3);assert.equal(p.unserved.length,46);});
test('hidden source has no relay capacity',()=>assert.equal(planRelay(nodes.map(n=>({...n,visible:false})),'0').edges.length,0));
test('insufficient capacity is explicit',()=>assert.equal(planRelay(nodes,'0').unserved.length,10));
