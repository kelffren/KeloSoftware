import test from 'node:test';
import assert from 'node:assert/strict';
import {createRemotePairing} from '../src/remote-pairing.mjs';
test('owner binding and single use',()=>{
 const p=createRemotePairing(), c=p.issue('owner','pc');
 assert.equal(p.redeem({...c,ownerId:'other'}),null);
 assert.equal(p.redeem({...c,secret:'0'.repeat(64),ownerId:'owner'}),null);
 assert.deepEqual(p.redeem({...c,ownerId:'owner'}),{ownerId:'owner',deviceId:'pc'});
 assert.equal(p.redeem({...c,ownerId:'owner'}),null);
});
test('expiry and replacement',()=>{
 let time=0; const p=createRemotePairing({now:()=>time});
 const a=p.issue('owner','pc'), b=p.issue('owner','pc');
 assert.equal(p.redeem({...a,ownerId:'owner'}),null);
 time=120000;
 assert.equal(p.redeem({...b,ownerId:'owner'}),null);
});
test('cancel',()=>{
 const p=createRemotePairing(), c=p.issue('owner','pc');
 p.cancel('owner','pc');
 assert.equal(p.redeem({...c,ownerId:'owner'}),null);
});
