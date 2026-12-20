import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createKelo} from '../packages/kelo-core/src/index.js';
import {ACADEMY_CAPABILITIES} from '../modules/academy/capabilities.mjs';
import {original} from '../site/academy/original.mjs';
import {validateCatalog,searchCourses,recordAnswer,emptyProgress,learningStats,createStore,courseProgress,recordEpisode,reviewPhrase,duePhrases,phraseId,EPISODE_XP} from '../site/academy/engine.mjs';
const imported=JSON.parse(await fs.readFile(new URL('../site/academy/imported.json',import.meta.url),'utf8'));
const courses=[...original,...imported], course=courses[0], l=course.lessons[0];
test('catálogo real con licencias y sin pago; rechaza duplicados o ausencia de licencia',()=>{
 assert.equal(validateCatalog(courses).length,7);assert.equal(courses.reduce((n,c)=>n+c.lessons.length,0),16);
 assert.throws(()=>validateCatalog([...courses,courses[0]]));
 const copy=structuredClone(imported);delete copy[0].lessons[0].source.licenseNotice;assert.throws(()=>validateCatalog(copy));
 assert.throws(()=>validateCatalog([{...course,access:'paid'}]));
});
test('búsqueda con acentos, categorías y paginación',()=>{assert.equal(searchCourses(courses,{query:'economia'}).total,1);assert.equal(searchCourses(courses,{offset:6,limit:6}).items.length,1);assert.equal(searchCourses(courses,{category:'Ventas'}).items[0].id,course.id)});
test('quiz, progreso, XP sin duplicación y repaso',()=>{const now=1700000000000;let s=recordAnswer(emptyProgress(),course,l,1,now);assert.equal(s.result.passed,false);assert.equal(learningStats(s.state,courses,now).xp,0);s=recordAnswer(s.state,course,l,0,now);assert.equal(s.result.passed,true);assert.equal(courseProgress(s.state,course),1);s=recordAnswer(s.state,course,l,0,now);assert.equal(learningStats(s.state,courses,now).xp,10);assert.equal(learningStats(s.state,courses,now+2*86400000).due.length,1);assert.throws(()=>recordAnswer(s.state,course,l,99,now))});
test('persistencia local y fallback si almacenamiento bloqueado',()=>{const cache=new Map(),storage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)};let x=createStore(storage);x.save(recordAnswer(x.get(),course,l,0).state);assert.equal(courseProgress(createStore(storage).get(),course),1);const blocked=createStore({getItem(){throw Error()},setItem(){throw Error()}});assert.equal(blocked.save(emptyProgress()),false)});
test('Cinematic English: XP única, progreso del episodio y frases con repaso 1/2/4/8',()=>{
 const now=1700000000000, day=86400000;
 const episode={id:'t1e01',season:1,number:1,title:'El cliente que entra',lesson:'Saludar y preguntar'};
 const phrase={en:'Good morning! Welcome in.',es:'¡Buenos días! Bienvenida.',pron:'gud mórning, uélcom in'};
 let out=recordEpisode(emptyProgress(),episode,{passed:false,grade:'C',meter:40,accuracy:20,phrases:[phrase]},now);
 assert.equal(out.firstPass,false);assert.equal(out.xpAward,0);assert.equal(out.phrasesAdded,1);
 assert.equal(learningStats(out.state,courses,now).xp,0);
 assert.equal(duePhrases(out.state,now+day-1).length,0);
 assert.equal(duePhrases(out.state,now+day).length,1);
 const id=phraseId('t1e01',phrase.en);assert.equal(duePhrases(out.state,now+day)[0].id,id);
 out=recordEpisode(out.state,episode,{passed:true,grade:'A',meter:75,accuracy:70,phrases:[phrase]},now+1);
 assert.equal(out.firstPass,true);assert.equal(out.xpAward,EPISODE_XP);assert.equal(out.phrasesAdded,0);
 let stats=learningStats(out.state,courses,now+1);assert.equal(stats.xp,EPISODE_XP);assert.equal(stats.level,1);assert.equal(stats.episodesPassed,1);
 const retry=recordEpisode(out.state,episode,{passed:true,grade:'S',meter:90,accuracy:90,phrases:[phrase]},now+2);
 assert.equal(retry.xpAward,0);assert.equal(retry.episode.bestGrade,'S');assert.equal(learningStats(retry.state,courses,now+2).xp,EPISODE_XP);
 let reviewed=reviewPhrase(retry.state,id,true,now+day);
 assert.equal(reviewed.phrases[id].streak,1);assert.equal(reviewed.phrases[id].due,now+2*day);
 reviewed=reviewPhrase(reviewed,id,true,now+2*day);
 assert.equal(reviewed.phrases[id].streak,2);assert.equal(reviewed.phrases[id].due,now+4*day);
 reviewed=reviewPhrase(reviewed,id,false,now+4*day);
 assert.equal(reviewed.phrases[id].streak,0);assert.equal(reviewed.phrases[id].due,now+5*day);
 assert.equal(learningStats(reviewed,courses,now+4*day).phrasesDue.length,0);
 assert.throws(()=>recordEpisode(emptyProgress(),{id:'BAD ID'},{passed:true}));
});
test('la página Cinematic English comparte el estado de Academy',async()=>{
 const html=await fs.readFile(new URL('../site/academy/cinematic-english/index.html',import.meta.url),'utf8');
 assert.match(html,/<script type="module">/);assert.ok(html.includes("await import('../engine.mjs')"));assert.ok(html.includes('recordEpisode('));assert.ok(html.includes('id="academy-save"'));
 const data=JSON.parse(await fs.readFile(new URL('../site/academy/cinematic-english/episodio-01.json',import.meta.url),'utf8'));
 assert.equal(data.id,'t1e01');assert.equal(data.episodio,1);assert.equal(data.titulo,'El cliente que entra');
 assert.ok(html.includes("id:'"+data.id+"'"),'el reproductor y el JSON deben usar el mismo id de episodio');
 const explore=await fs.readFile(new URL('../site/academy/explore.mjs',import.meta.url),'utf8');assert.match(explore,/courseProgress as englishProgress/);
 assert.equal(explore.match(/englishProgress\(state\)/g)?.length,2,'Inicio y Ruta leen el mismo progreso');
 const {courseProgress}=await import('../site/academy/ganar-mas-model.mjs');
 assert.equal(courseProgress({episodes:{[data.id]:{passed:true}}}).done,courseProgress({}).done+1);
 const gm=await fs.readFile(new URL('../site/academy/ganar-mas-model.mjs',import.meta.url),'utf8');assert.ok(gm.includes("episode('t1e01'")&&gm.includes('obj(s.episodes)'),'Explorar (curso Inglés para Ganar Más) lee el episodio del estado de Academy');
 const app=await fs.readFile(new URL('../site/academy/app.mjs',import.meta.url),'utf8');assert.ok(app.includes('openPhrase('));assert.ok(app.includes('phrasesDue'));
});
test('Evergreen academy.catalog.search, academy.assess.answer, academy.review.record',async()=>{const k=createKelo();assert.equal(k.register(ACADEMY_CAPABILITIES).registered,14);for(const [id,params] of [['academy.catalog.search',{courses,query:'ventas'}],['academy.assess.answer',{lesson:l,selection:0}],['academy.review.record',{state:emptyProgress(),course,lesson:l,selection:0,now:1700000000000}]]){const result=await k.execute(id,params);assert.equal(result.ok,true,JSON.stringify(result))}});
test('entradas internas en ambos teléfonos y shell',async()=>{for(const [path,needle] of [['site/index.html',"KeloPhone.open('academy')"],['site/kelo-phone.js',"f.src='./academy/'"],['modules/virtual-office/src/App.tsx',"new URL('../academy/'"],['modules/virtual-office/src/PhoneHome.tsx','onAcademy']])assert.ok((await fs.readFile(new URL('../'+path,import.meta.url),'utf8')).includes(needle));});
test('importador revisado preserva código, no incorpora medios ni enlaces activos',async()=>{const {adaptMarkdown,importReviewedLesson}=await import('../site/academy/importer.mjs');const md='## Tema\nTexto [referencia](https://e.test)\n![foto](a.png)\n```js\nif (x < 3 && y > 1) {}\n```\n## Otra\nNo';const out=adaptMarkdown(md,['Tema']);assert.ok(out.includes('x < 3 && y > 1'));assert.ok(!out.includes('https://'));assert.ok(!out.includes('foto'));assert.ok(!out.includes('Otra'));assert.throws(()=>adaptMarkdown(md,['Falta']));assert.throws(()=>importReviewedLesson({markdown:md,sections:['Tema'],source:{license:'unknown'}}))});

import {buildPractice,gradePractice,recordPractice,activityStreak,calendarDay,achievements,resumeLesson,scoreRubric,coursePercent} from '../site/academy/learning-tools.mjs';
import {blankDraft,blankLesson,moveLesson,validateDraft,loadDraft,saveDraft} from '../site/academy/authoring.mjs';
test('Euron: examen mezclado preserva identidad de respuestas y no duplica XP',()=>{
 const snapshot=buildPractice(course,()=>0), answers=Object.fromEntries(snapshot.map(q=>[q.id,q.options.find(o=>o.correct).id]));
 assert.notEqual(snapshot[0].id,course.lessons[0].id);assert.equal(gradePractice(snapshot,answers).percent,100);
 assert.equal(gradePractice(snapshot,{[snapshot[0].id]:'invented'}).percent,0);
 assert.throws(()=>gradePractice([snapshot[0],snapshot[0]],answers));
 const state=recordPractice(emptyProgress(),course,gradePractice(snapshot,answers),1700000000000);
 assert.equal(state.practice[course.id].bestPercent,100);assert.equal(learningStats(state,courses).xp,0);
 assert.equal(recordPractice(state,course,gradePractice(snapshot,{})).practice[course.id].passed,true);
});
test('progreso, rachas y reanudación',()=>{
 assert.equal(coursePercent(999,1000),99);assert.equal(coursePercent(0,0),0);
 assert.equal(activityStreak(['2026-12-03','2026-12-04','2026-12-04'],'2026-12-05'),2);
 assert.equal(activityStreak(['2026-12-01'],'2026-12-05'),0);
 const now=new Date(2026,11,5,12).getTime();
 const state=recordAnswer(emptyProgress(),course,l,l.quiz.correct,now).state;
 assert.equal(state.activityDays[0],calendarDay(now));assert.equal(resumeLesson(course,state).id,course.lessons[1].id);
 assert.equal(achievements(state,courses,now).badges[0].earned,true);
});
test('Paper: rúbrica limitada a criterios declarados',()=>{
 const c=[{id:'a',max:2},{id:'b',max:2}];assert.equal(scoreRubric(c,{a:2,b:1,extra:99}).percent,75);
 assert.throws(()=>scoreRubric(c,{a:3,b:1}));assert.throws(()=>scoreRubric(c,{a:1}));assert.throws(()=>scoreRubric([c[0],c[0]],{a:1}));
});
test('autoría local: reordenar, persistir y exigir contenido antes de exportación',()=>{
 const d=blankDraft();d.lessons.push({...blankLesson(),title:'Segunda'});
 assert.equal(moveLesson(d,1,0).lessons[0].title,'Segunda');assert.throws(()=>moveLesson(d,0,2));assert.throws(()=>validateDraft(d,{complete:true}));
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 assert.equal(saveDraft(storage,d),true);assert.deepEqual(loadDraft(storage),d);
 const ready={title:'Curso propio',description:'Descripción',category:'Ventas',lessons:[{title:'Lección',body:'Contenido educativo original. '.repeat(5),question:'¿Qué aprendiste?',options:['Uno','Dos','Tres'],correct:0,explanation:'Explicación'}]};
 assert.deepEqual(validateDraft(ready,{complete:true}),ready);assert.throws(()=>validateDraft({...ready,lessons:[{...ready.lessons[0],options:['Uno',' Uno ','Tres']}]},{complete:true}));
});
test('cinco nuevas capacidades Evergreen invocables',async()=>{
 const k=createKelo();k.register(ACADEMY_CAPABILITIES);
 for(const [id,params] of [['academy.practice.build',{course,seed:1}],['academy.practice.grade',{questions:buildPractice(course,()=>0),answers:{}}],['academy.learning.achievements',{state:emptyProgress(),courses,now:1700000000000}],['academy.rubric.score',{criteria:[{id:'a',max:2}],ratings:{a:1}}],['academy.author.validate',{draft:blankDraft()}]]){
  const r=await k.execute(id,params);assert.equal(r.ok,true,JSON.stringify(r));
 }
});
import {emptyMedia,applyMediaTick,mediaProgress,mergeRanges,mediaType,mediaIdentity,createMediaStore} from '../site/academy/media.mjs';
import {tutorContext,studyGuide} from '../site/academy/tutor.mjs';
test('media: cuenta intervalos únicos y no saltos ni repetición',()=>{
 const tick=(s,previous,position,elapsed=1,continuous=true)=>applyMediaTick(s,{previous,position,elapsed,duration:10,continuous});
 let s=tick(emptyMedia(),0,1);assert.equal(mediaProgress(s).percent,10);
 s=tick(s,1,9);assert.equal(mediaProgress(s).percent,10);
 s=tick(s,9,10);assert.equal(mediaProgress(s).percent,20);
 s=tick(s,0,1);assert.equal(mediaProgress(s).percent,20);
 s=tick(s,1,2,1,false);assert.equal(mediaProgress(s).percent,20);
 assert.deepEqual(mergeRanges([[-1,2],[1,4],[9,15],[9,9],[NaN,1]],10),[[0,4],[9,10]]);
 assert.throws(()=>tick(s,1,2,-1));
});
test('media: identidad de contenido y recuperación local, no URLs remotas',async()=>{
 const a=new File(['test bytes'],'a.wav',{type:'audio/wav'}),b=new File(['test bytes'],'b.wav',{type:'audio/wav'});
 assert.equal(mediaType(a),'audio');const id=await mediaIdentity(a);assert.equal(id,await mediaIdentity(b));
 assert.throws(()=>mediaType(new File(['x'],'x.html',{type:'text/html'})));
 const cache=new Map(),storage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)};
 assert.equal(createMediaStore(storage).save(id,{position:2,duration:4,ranges:[[0,1]]}),true);
 assert.equal(createMediaStore(storage).get(id).position,2);
 assert.equal(createMediaStore(storage).get(id).ranges.length,1);
});
test('tutor: contexto acotado, guía auténtica local, no notas ni resultados enviados',()=>{
 const p=tutorContext(course,l,'question','¿Cómo aplicarlo?').prompt;assert.ok(p.includes(l.title));assert.ok(p.includes('¿Cómo aplicarlo?'));assert.ok(p.length<=3900);
 assert.throws(()=>tutorContext(course,l,'question',''));
 assert.throws(()=>tutorContext(course,{...l,id:'wrong'}));
 const state=recordAnswer(emptyProgress(),course,l,l.quiz.correct).state;
 const g=studyGuide(course,l,state);assert.ok(g.steps[0].includes('Recuerda'));assert.ok(g.source.includes('no utiliza IA'));
});
test('tres nuevas capacidades Evergreen multimedia y tutor',async()=>{
 const k=createKelo();k.register(ACADEMY_CAPABILITIES);
 for(const [id,params] of [['academy.media.track',{state:emptyMedia(),tick:{position:1,previous:0,duration:3,elapsed:1,continuous:true}}],['academy.tutor.context',{course,lesson:l}],['academy.tutor.guide',{course,lesson:l,state:emptyProgress()}]]){
  const r=await k.execute(id,params);assert.equal(r.ok,true,JSON.stringify(r));
 }
});

test('site/shared mirrors packages/ (run: node scripts/sync-kelo-shared.mjs)',async()=>{
 const {sync}=await import('../scripts/sync-kelo-shared.mjs');
 assert.deepEqual(sync({check:true}),[]);
});
test('every KELO motion in the catalog is used by a screen or component',async()=>{
 const {MOTIONS}=await import('../packages/kelo-motion/src/index.js');
 const {readdirSync,readFileSync,statSync}=await import('node:fs');
 const {join}=await import('node:path');
 const walk=d=>readdirSync(d).flatMap(n=>{const p=join(d,n);return statSync(p).isDirectory()?walk(p):/\.(m?js|tsx?)$/.test(n)?[p]:[]});
 const sources=['site/academy','packages/kelo-ui/src','packages/kelo-assets/src','modules/virtual-office/src'].flatMap(walk).map(f=>readFileSync(f,'utf8')).join('\n')+readFileSync('site/academy/index.html','utf8');
 const unused=Object.keys(MOTIONS).filter(name=>!sources.includes('kelo-motion-'+name)&&!new RegExp(`(motionClass|playMotion)\\([^)]*['"]${name}['"]`).test(sources));
 assert.deepEqual(unused,[],'motions defined but never used: '+unused);
});

// Imported test registration: the established Academy CI also runs the local call core.
await import('./conversation-engine.test.mjs');

// Cinematic scene and persistent asset regression tests, included by Modular checks.
import "./academy-cinematic.test.mjs";
