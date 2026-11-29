import assert from 'node:assert/strict';
import {createRenewal} from '../site/core/token-renewal.js';
let epoch=0,calls=0;const jobs=[],saved=[];
const renew=createRenewal({getEpoch:()=>epoch,save:s=>saved.push(s),requestToken:()=>{calls++;return new Promise(resolve=>jobs.push(resolve))}});
const a=renew('a'),b=renew('a');assert.equal(calls,1);jobs[0]('first');await Promise.all([a,b]);assert.deepEqual(saved,['first']);
const stale=renew('old');const rejected=assert.rejects(stale,/Sesión cerrada/);epoch++;const fresh=renew('new');assert.equal(calls,3);jobs[1]('stale');await rejected;jobs[2]('fresh');await fresh;assert.deepEqual(saved,['first','fresh']);
console.log('token renewal PASS');
