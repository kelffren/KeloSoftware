import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {scenes,types,exercises} from '../site/academy/misiones-datos.mjs';
import {replicas} from '../site/academy/ganar-mas-dialogo.mjs';
import {DAYS} from '../site/academy/ganar-mas-days.mjs';
import clips from '../site/academy/misiones-clips.mjs';
import {clipFor} from '../site/academy/ganar-mas-audio.mjs';

test('30 conversaciones con cinco retos, respuesta única y consejos distintos',()=>{
  assert.equal(scenes.length,30);
  const tips=new Set();
  for(const [i] of scenes.entries()){
    const tasks=exercises(i);
    assert.equal(tasks.length,5);
    for(const q of tasks){
      assert.ok(q.title&&q.tip&&q.en&&q.es);
      assert.ok(!tips.has(q.tip),q.tip);
      tips.add(q.tip);
      assert.ok(clipFor(q.en,'en'),q.en);
      assert.ok(clipFor(q.tip,'es'),q.tip);
      if(q.words)assert.equal(q.words.join(' '),q.en);
      else assert.equal(new Set(q.choices).size,3);
    }
    const gap=tasks[2];
    assert.equal(gap.title.replace('____',gap.choices[0]),gap.en);
  }
  assert.equal(tips.size,types.length*30);
});

test('cada día tiene réplica del interlocutor y una respuesta de su lección',()=>{
  assert.equal(replicas.length,DAYS.length);
  replicas.forEach(([line,hint,index],i)=>{
    assert.ok(clipFor(line,'en'),line);
    assert.ok(clipFor(hint,'es'),hint);
    assert.ok(DAYS[i].phrases[index]?.[1]);
  });
});

test('cada entrada del índice de audio resuelve a un archivo local',()=>{
  for(const src of Object.values(clips)){
    assert.ok(statSync(new URL('../site/academy/'+src,import.meta.url)).size>1000,src);
  }
});
