import test from 'node:test';
import assert from 'node:assert/strict';
import {startSession,advance,hint,report,audioLines,validateScenario,getScenario,endSession} from '../site/academy/conversation/engine.mjs';
import {clips,audioFile} from '../site/academy/conversation/audio/index.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {browserLocalStatus,listenBrowserLocal} from '../site/academy/conversation/speech.mjs';
const run=(id,turns,opts)=>turns.reduce((s,a)=>advance(s,a,1000),startSession(id,opts));

test('mechanic: complete five goals from typed natural variants',()=>{
  const s=run('mechanic',["I can't start my car","Yes, I do","What is the cost?","Can I book an appointment tomorrow?","Yes, that's fine"]);
  assert.equal(s.reason,'completed');assert.equal(report(s).achieved,5);assert.equal(s.facts.day,'tomorrow');
});
test('ambiguity and unknown phrases do not silently advance',()=>{
  const s=advance(startSession('mechanic'),'I like pizza');
  assert.equal(s.stage,0);assert.equal(s.unknown,1);
  assert.equal(advance(startSession('restaurant'),'sandwich and soup').stage,0);
});
test('context distinguishes yes, appointment rejection and new date',()=>{
  let s=run('mechanic',['My brakes are making noise','Only sometimes','How much does it cost?','Monday','No']);
  assert.equal(s.stage,3);assert.equal(s.facts.day,undefined);s=advance(s,'tomorrow');s=advance(s,'yes');
  assert.equal(report(s).achieved,5);assert.equal(s.facts.day,'tomorrow');
});
test('asking for an appointment without a date does not complete goal',()=>{
  let s=run('mechanic',['I need an oil change','yes','price','Can I book an appointment?']);
  assert.equal(s.stage,3);assert.equal(report(s).achieved,3);
});
test('restaurant and interview reuse the same pure engine',()=>{
  assert.equal(report(run('restaurant',["I'd like a sandwich",'water please','to go'])).completed,true);
  assert.equal(report(run('interview',['I have no experience','next week','what are the working hours'])).completed,true);
});
test('hints require training, and early hangup does not certify mastery',()=>{
  assert.ok(hint(startSession('mechanic')).text);
  assert.equal(hint(startSession('mechanic',{mode:'evaluation'})).text,null);
  assert.equal(report(endSession(startSession('mechanic'))).completed,false);
  assert.equal(report(startSession('mechanic')).pronunciation,null);
});
test('repeat does not multiply audio or advance, session bounded',()=>{
  let s=startSession('mechanic');for(let i=0;i<55;i++)s=advance(s,'could you repeat that');
  assert.equal(s.stage,0);assert.equal(s.last.length,2);assert.ok(s.history.length<=80);
  for(let i=0;i<7;i++)s=advance(s,'could you repeat that');
  assert.equal(s.done,true);
});
test('each scenario has complete static audible response coverage',()=>{
  assert.equal(audioFile,'dialogue-natural.mp3');
  assert.equal(Object.keys(clips).length,audioLines().length);
  const sound=readFileSync(new URL('../site/academy/conversation/audio/'+audioFile,import.meta.url));
  assert.equal(createHash('sha256').update(sound).digest('hex'),'cf69857ec860a93d52950cce08f1207caf72528d195621791d95b2ab8b029810');
  let previousEnd=0;
  for(const line of audioLines()){
    const [start,duration]=clips[line]??[];
    assert.ok(Number.isFinite(start)&&Number.isFinite(duration)&&duration>0,line);
    assert.ok(start>=previousEnd-0.00001,'Clip overlap: '+line);
    previousEnd=start+duration;
  }
  assert.throws(()=>validateScenario({...getScenario('mechanic'),tasks:[{},{}]}));
});
test('legacy browser recognition must not start without on-device guarantee',async()=>{
  let started=0;
  class Old {start(){started++}}
  const env={SpeechRecognition:Old};
  assert.equal(await browserLocalStatus(env),'unsupported');
  await assert.rejects(()=>listenBrowserLocal({env}),/local/);assert.equal(started,0);
});
test('only installed local speech is allowed, explicitly sets processLocally',async()=>{
  let instance;
  class Local {processLocally=false;static async available(o){assert.equal(o.processLocally,true);return 'available'}start(){instance=this;assert.equal(this.processLocally,true)}abort(){}}
  const stop=await listenBrowserLocal({env:{SpeechRecognition:Local}});
  assert.equal(instance.processLocally,true);stop();
});

test('Evergreen academy.conversation.start / academy.conversation.turn / academy.conversation.report adapters share pure core',async()=>{
  const {CONVERSATION_CAPABILITIES}=await import('../modules/academy/conversation-capabilities.mjs');
  const [start,turn,report]=await Promise.all(CONVERSATION_CAPABILITIES.map(c=>c.load()));
  const s=await start({scenario:'mechanic'});
  const next=await turn({state:s,text:'my car will not start'});
  assert.equal((await report({state:next})).achieved,1);
});
