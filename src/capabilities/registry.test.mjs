import {test} from 'node:test';import assert from 'node:assert/strict';import {createRegistry,KELO} from './registry.mjs';
test('lazy shared adapter',async()=>{const r=createRegistry();let loads=0;r.register('x',()=>{loads++;return x=>x+1});assert.equal(loads,0);assert.equal(await r.call('x',1),2);assert.equal(await r.call('x',2),3);assert.equal(loads,1);r.release('x');await r.call('x',0);assert.equal(loads,2);});
test('max bid',async()=>assert.deepEqual(await KELO.call('prediction.maxBid',{resale:6500,costs:1000,profit:3000}),{maxBid:2500,viable:true}));
test('unknown capability',async()=>assert.rejects(KELO.call('missing',{})));
