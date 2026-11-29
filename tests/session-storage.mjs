import assert from 'node:assert/strict';
import {createSessionStorage,authorized} from '../site/core/session-storage.js';
const map=new Map(), warnings=[];
const s=createSessionStorage({getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},v=>warnings.push(v));
assert.equal(s.read(),null);s.save('test-token');assert.deepEqual(s.read(),{refresh_token:'test-token'});s.forget();assert.equal(s.read(),null);
assert.equal(authorized({app_metadata:{kelo_admin:true}}),true);assert.equal(authorized({app_metadata:{kelo_seller:true}}),true);assert.equal(authorized({user_metadata:{kelo_admin:true}}),false);assert.equal(authorized(null),false);
createSessionStorage({setItem(){throw Error('blocked')}},v=>warnings.push(v)).save('test');assert.equal(warnings.length,1);
console.log('session storage PASS');
