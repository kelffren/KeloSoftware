import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {bank,load,round,grade} from '../site/academy/practica-model.mjs';
import {routeProgress} from '../site/academy/progreso-ruta.mjs';
const library=readFileSync('site/kelo-audio/words-data.js','utf8');
const words=JSON.parse(library.slice(library.indexOf('window.KELO_WORDS = [')+'window.KELO_WORDS = '.length,library.lastIndexOf(']')+1));
const deck=bank(words);
test('Seis situaciones, 693 frases únicas con MP3 y cuatro destrezas por frase',()=>{
 assert.equal(deck.length,2772);
 assert.equal(new Set(deck.map(c=>c.id)).size,2772);
 assert.equal(new Set(deck.map(c=>c.w.zone)).size,6);
 for(const mode of [0,1,2,3]){
  const list=deck.filter(c=>c.mode===mode);
  for(const field of ['phrase','phraseEs'])assert.equal(new Set(list.map(c=>c.w[field])).size,693);
 }
 for(const {w,parts,pos} of deck.filter(c=>!c.mode)){
  assert.equal(parts[pos].replace(/[^a-z']/gi,'').toLowerCase(),w.word.toLowerCase());
  assert.match(w.word,/^[a-z]+$/i);
  assert.equal(parts.join(' '),w.phrase);
  assert.ok(statSync('site/kelo-audio/'+w.audio.enPhrase).size>1000);
 }
});
test('Recorrido completo sin recompensar dos veces, repaso independiente',()=>{
 const s=load(null);
 s.queue=round(deck,s,'Trabajo');
 const id=s.queue[0];
 assert.equal(grade(s,id,false),false);
 assert.ok(grade(s,id,true));
 assert.equal(grade(s,id,true),false);
 assert.deepEqual(s.review,[id]);
 while(s.won.length<deck.length){
  if(!s.queue.length)s.queue=round(deck,s);
  assert.ok(s.queue.length&&grade(s,s.queue[0],true));
 }
 assert.equal(round(deck,s).length,0);
 s.queue=round(deck,s,'',true);
 assert.equal(grade(s,id,true),false);
 assert.deepEqual(s.review,[]);
 assert.equal(s.won.length,2772);
});
test('El progreso de la ruta usa los días realizados',()=>{
 for(const n of [0,1,15,30]){
  const days=Object.fromEntries(Array.from({length:n},(_,i)=>[i+1,{done:true}]));
  const p=routeProgress({getItem:()=>JSON.stringify({days})});
  assert.equal(p.done,n);assert.equal(p.total,30);assert.equal(p.completed,n===30);
 }
});
