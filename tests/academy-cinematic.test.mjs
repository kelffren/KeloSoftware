import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createSceneSession,AI_SCENES,activation} from '../packages/kelo-cinematic/src/engine.mjs';
import {sync} from '../scripts/sync-kelo-shared.mjs';
test('every scene requires a real action and completion cannot be awarded twice',()=>{
 const s=createSceneSession(AI_SCENES);
 assert.equal(s.act(99).passed,false);assert.equal(s.snapshot().index,0);
 for(const scene of AI_SCENES){
  if(scene.kind==='slider'){assert.equal(s.act(74).passed,false);assert.equal(s.act(75).passed,true);}
  else assert.equal(s.act(scene.correct).passed,true);
 }
 assert.equal(s.snapshot().complete,true);assert.equal(s.act(0).passed,false);
 assert.ok(activation(0)<activation(100));
});
test('reviewed assets are hash-verified and do not require temporary source tree',()=>{
 const assets=JSON.parse(readFileSync('docs/KELO-CINEMATIC-ASSET-INVENTORY.json','utf8'));
 for(const a of assets.reviewed){
  assert.ok(!a.permanent.includes('Despiezar'));
  assert.equal(createHash('sha256').update(readFileSync(a.permanent)).digest('hex'),a.hash);
 }
 assert.equal(sync({check:true}).length,0);
});
