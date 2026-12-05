import {mediaScreen} from './media-ui.mjs';
import {tutorScreen} from './tutor-ui.mjs';
import {coursePercent,resumeLesson} from './learning-tools.mjs';
import {practiceScreen,achievementScreen,reflectionPanel,authorScreen} from './tools-ui.mjs';
import {original} from './original.mjs';
import {validateCatalog,searchCourses,createStore,courseProgress,lessonKey,recordAnswer,learningStats} from './engine.mjs';
const $=s=>document.querySelector(s), box=$('#content'), status=$('#status');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(text,fn,cls)=>{const n=el('button',text,cls);n.type='button';n.onclick=fn;return n};
let storage;try{storage=localStorage}catch{storage={getItem(){throw Error()},setItem(){throw Error()}}}
const store=createStore(storage);
let courses=[], view='discover',query='',category='',offset=0,active=null;
if(window.parent!==window)$('#back').hidden=true;
function persist(s){if(!store.save(s))status.textContent='No se pudo guardar el progreso; seguirá disponible durante esta sesión.'}
if(!store.persistent())status.textContent='Modo invitado · almacenamiento local no disponible.';
function show(name){view=name;active=null;for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.dataset.view===name));render()}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>show(b.dataset.view);
function clear(){box.replaceChildren()}
function card(c){const n=el('article',undefined,'card');const done=courseProgress(store.get(),c);n.append(el('span','Gratis · '+(c.language==='en'?'Inglés':'Español'),'chip'),el('h2',c.title),el('p',c.description),el('small',c.kind==='adapted'?'Lecturas adaptadas de Microsoft':'Contenido original KELO'),el('p',done+' de '+c.lessons.length+' lecciones dominadas · '+coursePercent(done,c.lessons.length)+'%','muted'));const p=el('progress');p.max=c.lessons.length;p.value=done;p.setAttribute('aria-label','Progreso');n.append(p,btn(done?'Continuar':'Empezar',()=>openCourse(c),'primary'));return n}
function render(){
 clear();const state=store.get(), stats=learningStats(state,courses);
 if(view==='discover'){
 const hero=el('div',undefined,'hero');hero.append(el('span','TU FUTURO EMPIEZA AQUÍ','chip'),el('h1','Aprende habilidades reales'),el('p',courses.length+' rutas gratuitas · '+courses.reduce((s,c)=>s+c.lessons.length,0)+' lecciones internas · sin salir de KELO'));box.append(hero);
 if(state.last){const [ci,li]=state.last.split('/');const c=courses.find(x=>x.id===ci),l=c?.lessons.find(x=>x.id===li);if(l)box.append(btn('Continuar última lección',()=>openLesson(c,l),'primary'))}
 const filters=el('div',undefined,'filters'), input=el('input');input.placeholder='Buscar una habilidad…';input.setAttribute('aria-label','Buscar cursos');input.value=query;const sel=el('select');sel.setAttribute('aria-label','Categoría');for(const k of ['',...new Set(courses.map(c=>c.category))]){const o=el('option',k||'Todas las categorías');o.value=k;sel.append(o)}sel.value=category;filters.append(input,sel);box.append(filters);
 const results=el('div');box.append(results);
 function paint(){results.replaceChildren();const r=searchCourses(courses,{query,category,offset,limit:6});results.append(el('p',r.total+' resultados','muted'));const grid=el('div',undefined,'grid');for(const item of r.items)grid.append(card(courses.find(c=>c.id===item.id)));results.append(grid);if(!r.total)results.append(el('p','No hay cursos con estos filtros.'));if(offset>0)results.append(btn('Anterior',()=>{offset-=6;paint()}));if(offset+6<r.total)results.append(btn('Siguiente',()=>{offset+=6;paint()}))}
 input.oninput=()=>{query=input.value;offset=0;paint()};sel.onchange=()=>{category=sel.value;offset=0;paint()};paint();
 }else if(view==='mine'){
 box.append(el('h1','Mi aprendizaje'),el('p',stats.xp+' XP · Nivel '+stats.level+' · '+stats.completed+' rutas completadas'),el('p','El progreso y los logros son locales, no certificaciones verificadas.','muted'));const grid=el('div',undefined,'grid');for(const c of courses.filter(c=>c.lessons.some(l=>state.lessons[lessonKey(c,l)]||state.bookmarks[lessonKey(c,l)]||state.last===lessonKey(c,l))))grid.append(card(c));box.append(grid);if(!grid.children.length)box.append(btn('Explorar cursos',()=>show('discover'),'primary'));
 }else if(view==='achievements'){achievementScreen(box,state,courses);
 }else if(view==='author'){authorScreen(box,storage);
 }else if(view==='media'){mediaScreen(box,storage);
 }else if(view==='tutor'){tutorScreen(box,courses,state);
 }else{
 box.append(el('h1','Repaso espaciado'),el('p','Vuelve a practicar cuando las preguntas estén programadas.'));for(const c of courses)for(const l of c.lessons)if(stats.due.includes(lessonKey(c,l)))box.append(btn(c.title+' · '+l.title,()=>openLesson(c,l)));if(!stats.due.length)box.append(el('p','No hay repasos pendientes.'));
 }}
function openCourse(c){clear();box.append(btn('← Volver',render),el('h1',c.title),el('p',c.description),el('p',c.kind==='adapted'?'Ruta adaptada de lecturas MIT. No es el curso completo ni una acreditación de Microsoft.':'Ruta práctica original de KELO.'));const progress=el('progress');progress.max=c.lessons.length;progress.value=courseProgress(store.get(),c);progress.setAttribute('aria-label','Progreso de la ruta');box.append(progress,btn('Retomar ruta',()=>openLesson(c,resumeLesson(c,store.get())),'primary'),btn('Examen de práctica',()=>practiceScreen(box,c,store,persist,()=>openCourse(c))));const list=el('div',undefined,'lesson-list');for(const l of c.lessons)list.append(btn((store.get().lessons[lessonKey(c,l)]?.mastered?'✓ ':'')+l.title,()=>openLesson(c,l)));box.append(list)}
function renderText(body,parent){let code=false,lines=[];function flush(){if(lines.length){parent.append(el(code?'pre':'p',lines.join('\n')));lines=[]}}for(const line of body.split('\n')){if(/^\s*```/.test(line)){flush();code=!code;continue}if(!code&&/^#{1,6} /.test(line)){flush();parent.append(el('h2',line.replace(/^#+\s+/,'')))}else if(!code&&!line.trim())flush();else lines.push(line)}flush()}
function openLesson(c,l){clear();const k=lessonKey(c,l);persist({...store.get(),last:k});active=k;box.append(btn('← Temario',()=>openCourse(c)));const reader=el('article',undefined,'reader');reader.append(el('span',c.language==='en'?'Lectura en inglés · evaluación en español':'Lección en español','chip'),el('h1',l.title));renderText(l.body,reader);reader.append(btn('Consultar tutor de esta lección',()=>tutorScreen(box,courses,store.get(),c,l),'primary'));
 if(l.source){const d=el('details'),sum=el('summary','Autoría y licencia MIT');d.append(sum,el('p',l.source.author+' · '+l.source.repository+' / '+l.source.path),el('p','Blob: '+l.source.blob+' · '+l.source.adaptation),el('pre',l.source.licenseNotice));reader.append(d)}
 const form=el('form',undefined,'quiz');form.append(el('h2','Comprueba lo aprendido'),el('p',l.quiz.question));l.quiz.options.forEach((o,i)=>{const label=el('label'),radio=el('input');radio.type='radio';radio.name='answer';radio.value=String(i);radio.required=true;label.append(radio,el('span',o));form.append(label)});const submit=el('button','Comprobar respuesta','primary');submit.type='submit';const feedback=el('div',undefined,'feedback');feedback.setAttribute('role','status');feedback.hidden=true;form.append(submit,feedback);form.onsubmit=e=>{e.preventDefault();const answer=form.querySelector('input:checked');if(!answer)return;const {state,result}=recordAnswer(store.get(),c,l,Number(answer.value));persist(state);feedback.hidden=false;feedback.textContent=(result.passed?'Correcto. ':'Inténtalo de nuevo. ')+result.explanation;submit.disabled=result.passed;};reader.append(form,reflectionPanel(k,store,persist));
 const notes=el('textarea');notes.placeholder='Apuntes de esta lección';notes.setAttribute('aria-label','Apuntes');notes.value=store.get().notes[k]||'';notes.maxLength=8000;notes.oninput=()=>persist({...store.get(),notes:{...store.get().notes,[k]:notes.value}});const mark=btn(store.get().bookmarks[k]?'Quitar marcador':'Guardar marcador',()=>{const s=store.get(),saved=!s.bookmarks[k];persist({...s,bookmarks:{...s.bookmarks,[k]:saved}});mark.textContent=saved?'Quitar marcador':'Guardar marcador'});reader.append(el('h2','Mis apuntes'),notes,mark);
 const next=c.lessons[c.lessons.indexOf(l)+1];reader.append(el('div',undefined,'actions'));const prev=c.lessons[c.lessons.indexOf(l)-1];if(prev)reader.lastChild.append(btn('Lección anterior',()=>openLesson(c,prev)));reader.lastChild.append(btn(next?'Siguiente lección':'Volver al temario',()=>next?openLesson(c,next):openCourse(c),'primary'));box.append(reader);window.scrollTo(0,0);
}
try{const response=await fetch('./imported.json');if(!response.ok)throw Error('No se pudo cargar material externo');courses=validateCatalog([...original,...await response.json()]);}catch{courses=validateCatalog(original);status.textContent+=' · Material externo temporalmente no disponible.'}render();
