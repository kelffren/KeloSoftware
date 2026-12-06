import test from 'node:test';
import assert from 'node:assert/strict';
import {startSession,advance,hint,report,audioLines,validateScenario,getScenario,endSession} from '../site/academy/conversation/engine.mjs';
import {clips,audioFile} from '../site/academy/conversation/audio/intent-index.mjs';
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
  assert.equal(audioFile,'dialogue-intent.mp3');
  assert.equal(Object.keys(clips).length,audioLines().length);
  const sound=readFileSync(new URL('../site/academy/conversation/audio/'+audioFile,import.meta.url));
  assert.equal(createHash('sha256').update(sound).digest('hex'),'07135d2739976fe254974c25e9e876af0d3b19589a646eb2c63b1a11c82ee40b');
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

// Authored paraphrase fixtures: exact user report, American/British spellings,
// A1/A2 grammar, synonyms, negation, misspellings and varied scenario vocabulary.
const mechanicCorpus={
  tire:['I got a flat tire','I have flat tire','My tyre has a puncture','A nail is in my tire','My tire blew out','I need new tires','My car has a flta tire','I got a punctuer','Tire pressure is low'],
  general:['my car not working','My car is broken','My vehicle is not running','Something is wrong with my car','My car broke down','My truck is acting up'],
  start:["My car won't start","my engine wont start","I can't start my car","My car no start","My engine is not starting","It won't turn over"],
  brakes:['My brakes are making noise','I have a problem with my brakes','My car is not stopping','The brake pedal is hard','The brakes squeak'],
  battery:['The battery is dead','I need a jump start','My battrey is dead','My alternator is broken'],
  overheat:['My car is overheating','The engine is too hot','My radiator is broken','The temperature is high'],
  warning:['The check engine light is on','There is a warning light','My dashboard light is on'],
  leak:['My car is leaking','There is a puddle','It is losing fluid'],
  noise:['The car is shaking','I hear a rattling sound','The vehicle is making a noise'],
  oil:['I need an oil change','Can you change my oil','My car has low oil'],
  steering:['The steering is stiff','The car is pulling to the left','I need an alignment'],
  transmission:['My transmission is broken','I have a gearbox problem','It is stuck in gear'],
  damage:['I had an accident','The door is dented','My windshield is broken'],
  maintenance:['I need regular maintenance','I want a tune up','Can you service my car']
};
for(const [intent,utterances] of Object.entries(mechanicCorpus)){
  test('mechanic recognizes intent '+intent+' across '+utterances.length+' variants',()=>{
    for(const phrase of utterances){
      const s=advance(startSession('mechanic'),phrase);
      assert.equal(s.facts.problem,intent,phrase);
      assert.equal(s.unknown,0,phrase);
      assert.equal(report(s).achieved,1,phrase);
    }
  });
}
test('beginner grammar is accepted and optionally coached rather than marked wrong',()=>{
  const s=advance(startSession('mechanic'),'my car not working');
  assert.equal(s.feedback,"My car isn't working.");
  assert.equal(advance(startSession('mechanic',{mode:'evaluation'}),'my car not working').feedback,null);
  assert.equal(s.history.at(-2).text,'my car not working');
});
test('reject off-topic, explicitly denied problems and ambiguous alternatives',()=>{
  for(const text of ['I like pizza','I have a fire','I do not have a flat tire','My tire is not flat','My car is not broken',"I can't get my car","My tires are fine","My brakes are working well"]){
    const s=advance(startSession('mechanic'),text);
    assert.equal(report(s).achieved,0,text);
  }
  const ambiguous=advance(startSession('mechanic'),'My brakes or my tire');
  assert.equal(ambiguous.clarifications,1);assert.equal(report(ambiguous).achieved,0);
  const correction=advance(startSession('mechanic'),'Not a flat tire but my brakes make noise');
  assert.equal(correction.facts.problem,'brakes');
});
test('social interaction does not count as failure or falsely complete the task',()=>{
  let s=advance(startSession('mechanic'),'Hello');assert.equal(s.unknown,0);assert.equal(s.stage,0);
  s=advance(s,'Thank you');assert.equal(s.unknown,0);assert.equal(s.stage,0);
});
test('early cost is answered and remembered without forgetting the original problem',()=>{
  let s=advance(startSession('mechanic'),'How much to fix it?');
  assert.equal(s.facts.price,'asked');assert.equal(s.stage,0);
  assert.ok(s.last.includes('The inspection is fifty dollars.'));
  s=advance(s,'I got a flat tire');assert.equal(s.stage,1);
  s=advance(s,'I hit a nail yesterday');assert.equal(s.stage,3);assert.equal(s.facts.symptom,'detail');
  s=advance(s,'Can I come Friday?');assert.equal(s.facts.day,'friday');
  s=advance(s,'That works for me');assert.equal(report(s).achieved,5);
});
test('multiple goals and deferred appointment are held in context across turns',()=>{
  let s=advance(startSession('mechanic'),'My car not working. How much? Can I come Friday?');
  assert.equal(s.facts.problem,'general');assert.equal(s.facts.price,'asked');assert.equal(s.pendingDay,'friday');
  assert.equal(s.stage,1);assert.equal(report(s).achieved,2);
  s=advance(s,'Actually I got a flat tire');
  assert.equal(s.facts.problem,'tire');assert.equal(s.facts.day,'friday');assert.equal(s.stage,4);
  assert.ok(s.last.includes('We have Friday at ten. Does that work?'));
  s=advance(s,'No, Tuesday instead');assert.equal(s.facts.day,'tuesday');assert.equal(s.stage,4);
  s=advance(s,'See you then');assert.equal(report(s).completed,true);
});
test('symptom detail and uncertainty are meaningful replies',()=>{
  for(const [phrase,value] of [['I do not know','unsure'],['It only happens in the morning','sometimes'],['It happened yesterday','detail'],['I do not hear anything','no']]){
    const s=run('mechanic',['I got a flat tire',phrase]);
    assert.equal(s.facts.symptom,value,phrase);
  }
});
test('combined restaurant order and multi-question interview work without scripted answers',()=>{
  const cafe=advance(startSession('restaurant'),'A sandwich and coffee to go please');
  assert.equal(report(cafe).achieved,3);assert.equal(cafe.facts.drink,'coffee');
  const noCoffee=run('restaurant',['sandwich','No, water please','dine in']);
  assert.equal(noCoffee.facts.drink,'water');assert.equal(report(noCoffee).completed,true);
  const interview=run('interview',['I am a cashier','right away','What are the hours and salary?']);
  assert.equal(report(interview).completed,true);
  assert.ok(interview.last.includes('The practice shift is nine to five.'));
  assert.ok(interview.last.includes('The fictional starting pay is twenty dollars per hour.'));
});
