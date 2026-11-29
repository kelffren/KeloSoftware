import assert from 'node:assert/strict';
import {loginIdentifier,request} from '../site/core/api-client.js';
assert.equal(loginIdentifier(' Alice '),'alice@seller.kelo.invalid');
assert.equal(loginIdentifier('+1 (555) 123-4567'),'phone-15551234567@seller.kelo.invalid');
assert.equal(loginIdentifier('A@EXAMPLE.COM'),'a@example.com');
const original=globalThis.fetch;
try {globalThis.fetch=async()=>({ok:true,json:async()=>({ok:1})});assert.deepEqual(await request('https://example.invalid',{}),{ok:1});globalThis.fetch=async()=>({ok:false,status:403,json:async()=>({message:'denied'})});await assert.rejects(request('https://example.invalid',{}),/denied/);} finally {globalThis.fetch=original;}
console.log('core smoke PASS');
