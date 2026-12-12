import test from 'node:test';
import assert from 'node:assert/strict';
import {recordKnowledge,rankKnowledge,selectSentence,ambientScript,retainedPerMinute} from '../packages/kelo-learn/src/memory.js';
test('independent recall schedules review; hints reset streak',()=>{
 const a=recordKnowledge(null,{correct:true,mode:'recall'},0);
 assert.equal(a.due,86400000);
 const b=recordKnowledge(a,{correct:true,mode:'recall',hinted:true},0);
 assert.equal(b.streak,0); assert.equal(b.due,600000);
});
test('overdue knowledge guides sentence selection',()=>{
 const memory={door:{due:0}};
 assert.deepEqual(rankKnowledge(memory,1),['door']);
 const a={knowledge:['door','open']}, b={knowledge:['new']};
 assert.equal(selectSentence([b,a],memory,1),a);
});
test('audio includes retrieval pause',()=>assert.equal(ambientScript([{es:'Puerta',en:'Door'}])[1].pauseMs,4000));
test('KPM counts unique delayed independent retrievals',()=>{
 const a={id:'door',newAtBaseline:true,correct:true,mode:'recall',learnedAt:0,testedAt:604800000};
 assert.equal(retainedPerMinute([a,a],10),0.1);
 assert.equal(retainedPerMinute([{...a,hinted:true}],10),0);
});
