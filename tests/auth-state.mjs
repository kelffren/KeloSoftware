import assert from 'node:assert/strict';
import {createAuthState} from '../site/core/auth-state.js';
let stored=null,calls=0;
const make=(token,role='kelo_admin')=>({access_token:token,refresh_token:'r',expires_at:0,user:{app_metadata:{[role]:true}}});
const auth=createAuthState({storage:{save:t=>stored=t,forget:()=>stored=null,read:()=>stored},requestToken:async()=>{calls++;return make('new')},now:()=>1000});
assert.equal(auth.token(),'');assert.equal(auth.isAdmin(),false);assert.throws(()=>auth.save({user:{}}),/no autorizado/);
auth.setRemember(true);auth.save(make('old'));assert.equal(stored,'r');assert.equal(auth.isAdmin(),true);await auth.ensure();assert.equal(calls,1);assert.equal(auth.token(),'new');assert.equal(auth.clear(),'new');assert.equal(stored,null);assert.equal(auth.token(),'');auth.save(make('seller','kelo_seller'));assert.equal(auth.isAdmin(),false);assert.equal(stored,null);
console.log('auth state PASS');
