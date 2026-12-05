import {sfx} from './sfx.mjs';
import {buildPractice,gradePractice,achievements,recordPractice,scoreRubric} from './learning-tools.mjs';
import {blankLesson,loadDraft,saveDraft,moveLesson,validateDraft} from './authoring.mjs';
import {el,button as btn,icon,statChip,medal,emptyState,illustrationElement} from './ui.mjs';
function download(name,text,type='text/plain'){const url=URL.createObjectURL(new Blob([text],{type}));const link=el('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export function practiceScreen(box,course,store,persist,back){
 box.replaceChildren(btn('← Temario',back),el('h1','Examen de práctica'),el('p',course.title+' · 80% para aprobar · orden aleatorio · resultado local'));
 const snapshot=buildPractice(course),form=el('form',undefined,'reader exam'),answers=Object.create(null);
 for(const [index,q] of snapshot.entries()){
  const field=el('fieldset',undefined,'quiz'),legend=el('legend',(index+1)+'. '+q.prompt);field.append(legend);
  for(const o of q.options){const label=el('label'),input=el('input');input.type='radio';input.name='q-'+q.id;input.value=o.id;input.required=true;input.onchange=()=>answers[q.id]=o.id;label.append(input,el('span',o.text));field.append(label)}form.append(field);
 }
 const submit=el('button','Calificar examen','primary');submit.type='submit';const results=el('section',undefined,'exam-result');results.setAttribute('role','status');form.append(submit,results);
 form.onsubmit=e=>{e.preventDefault();if(submit.disabled)return;const result=gradePractice(snapshot,answers);persist(recordPractice(store.get(),course,result));submit.disabled=true;for(const input of form.querySelectorAll('input'))input.disabled=true;
 sfx(result.passed?'kelo.sfx.finish':'kelo.sfx.wrong');
 const summary=el('div',undefined,'result-head'),words=el('div');words.append(el('h2',result.percent+'% · '+(result.passed?'Aprobado':'Sigue practicando')),el('p',result.scorePoints+' de '+result.maxPoints+' respuestas correctas. El examen no concede XP adicional.'));
 if(result.passed){const art=illustrationElement('trophy');art.classList.add('kelo-motion-pop-in');summary.append(art)}summary.append(words);results.append(summary);
 for(const q of result.perQuestion)results.append(el('p',(q.correct?'✓ ':'• ')+snapshot.find(x=>x.id===q.id).title+': '+q.explanation));
 results.append(btn('Repetir examen',()=>practiceScreen(box,course,store,persist,back),'primary'),btn('Volver al temario',back));results.scrollIntoView({block:'nearest'});
 };box.append(form);
}
export function achievementScreen(box,state,courses){
 const a=achievements(state,courses);
 const head=el('div',undefined,'screen-head'),art=el('span',undefined,'ku-empty-art');art.append(icon('achievements',24));const text=el('div');text.append(el('h1','Mis logros'),el('p','Actividad y resultados de este navegador. No son acreditaciones oficiales.'));head.append(art,text);box.append(head);
 const stats=el('div',undefined,'stat-grid');
 stats.append(statChip(a.streak,'Días de racha',{icon:'flame',tone:'gold'}),statChip(a.mastered,'Lecciones dominadas',{icon:'done'}),statChip(a.completed.length,'Rutas completas',{icon:'trophy',tone:'info'}));box.append(stats);
 const badges=el('div',undefined,'grid');for(const b of a.badges)badges.append(medal({title:b.title,earned:b.earned}));box.append(badges,el('h2','Constancias locales'));
 if(!a.completed.length)box.append(emptyState({illustration:'trophy',title:'Aún no hay constancias',description:'Completa todas las lecciones de una ruta para guardar una constancia personal.',compact:true}));
 for(const c of a.completed){const n=el('article',undefined,'card constancia'),info=el('div');info.append(el('h2',c.title),el('p',c.examPassed?'Examen de práctica aprobado':'Examen final pendiente','muted'));n.append(info,btn('Descargar constancia personal',()=>download('KELO-'+c.id+'.txt','KELO Academy\nConstancia personal no verificable\nRuta: '+c.title+'\nTodas las lecciones dominadas según el almacenamiento local.\nExamen de práctica: '+(c.examPassed?'aprobado':'pendiente')+'\nNo es una certificación oficial ni acredita identidad.')));box.append(n)}
}
const CRITERIA=[{id:'concept',title:'Comprendo el concepto',max:2},{id:'application',title:'Puedo aplicarlo a una situación real',max:2},{id:'explain',title:'Puedo explicarlo con mis propias palabras',max:2}];
export function reflectionPanel(key,store,persist){
 const details=el('details',undefined,'reflection');details.append(el('summary','Autoevaluación de mi competencia'),el('p','Valora tu comprensión. No altera las notas ni XP.'));
 const form=el('form',undefined,'rubric'),ratings={};const saved=store.get().reflections?.[key];
 for(const c of CRITERIA){const label=el('label',c.title),select=el('select');select.setAttribute('aria-label',c.title);for(const [value,text] of [[0,'Necesito practicar'],[1,'Con ayuda'],[2,'Sin ayuda']]){const o=el('option',text);o.value=String(value);select.append(o)}select.value=String(saved?.ratings?.[c.id]??0);ratings[c.id]=Number(select.value);select.onchange=()=>ratings[c.id]=Number(select.value);label.append(select);form.append(label)}
 const save=el('button','Guardar autoevaluación');save.type='submit';const feedback=el('p',saved?'Última autoevaluación: '+saved.percent+'%':'','muted');feedback.setAttribute('role','status');form.append(save,feedback);
 form.onsubmit=e=>{e.preventDefault();const result=scoreRubric(CRITERIA,ratings),s=store.get();persist({...s,reflections:{...s.reflections,[key]:{ratings:{...ratings},percent:result.percent}}});feedback.textContent='Autoevaluación guardada: '+result.percent+'%';};details.append(form);return details;
}
export function authorScreen(box,storage){
 let draft=loadDraft(storage);box.append(el('h1','Estudio de autoría'),el('p','Crea cursos propios en este dispositivo. Los borradores no se publican, no son privados y no otorgan XP.'));
 const container=el('section',undefined,'reader author'),message=el('p','','muted');message.setAttribute('role','status');box.append(container,message);
 function field(label,value,change,max,multiline=false){
  const wrap=el('label',label),input=el(multiline?'textarea':'input');input.value=value;input.maxLength=max;input.setAttribute('aria-label',label);input.oninput=()=>{change(input.value);message.textContent=saveDraft(storage,draft)?'Borrador guardado en este dispositivo.':'No se pudo guardar; exporta antes de cerrar.'};wrap.append(input);return wrap;
 }
 function paint(){container.replaceChildren(field('Título del curso',draft.title,v=>draft.title=v,120),field('Descripción',draft.description,v=>draft.description=v,600,true),field('Categoría del curso',draft.category,v=>draft.category=v,60));
  draft.lessons.forEach((l,i)=>{const card=el('section',undefined,'author-lesson');card.append(el('h2','Lección '+(i+1)),field('Título de lección '+(i+1),l.title,v=>l.title=v,120),field('Contenido '+(i+1),l.body,v=>l.body=v,20000,true),field('Pregunta '+(i+1),l.question,v=>l.question=v,500));
   l.options.forEach((o,j)=>card.append(field('Opción '+(j+1)+' · lección '+(i+1),o,v=>l.options[j]=v,250)));
   const label=el('label','Respuesta correcta'),select=el('select');for(let j=0;j<3;j++){const o=el('option','Opción '+(j+1));o.value=String(j);select.append(o)}select.value=String(l.correct);select.onchange=()=>{l.correct=Number(select.value);saveDraft(storage,draft)};label.append(select);card.append(label,field('Explicación '+(i+1),l.explanation,v=>l.explanation=v,1000,true));
   const controls=el('div',undefined,'actions');for(const [name,to] of [['Subir',i-1],['Bajar',i+1]]){const b=btn(name,()=>{draft=moveLesson(draft,i,to);saveDraft(storage,draft);paint()});b.disabled=to<0||to>=draft.lessons.length;controls.append(b)}card.append(controls);container.append(card);
  });
  const add=btn('Añadir lección',()=>{draft.lessons.push(blankLesson());saveDraft(storage,draft);paint()});add.disabled=draft.lessons.length>=30;container.append(add,btn('Vista previa y exportación',()=>preview(),'primary'));
 }
 function preview(){try{validateDraft(draft,{complete:true})}catch(e){message.textContent=e.message;return}container.replaceChildren(el('h2',draft.title),el('p',draft.description),el('p','Vista previa local · '+draft.lessons.length+' lecciones'));
 for(const l of draft.lessons){const c=el('article',undefined,'author-lesson');c.append(el('h2',l.title),el('p',l.body),el('strong',l.question));for(let i=0;i<l.options.length;i++)c.append(el('p',(i===l.correct?'✓ ':'• ')+l.options[i]));c.append(el('p',l.explanation));container.append(c)}
 container.append(btn('Volver a editar',paint),btn('Exportar curso JSON',()=>download('kelo-curso-borrador.json',JSON.stringify({version:1,kind:'local-draft',...draft},null,2),'application/json'),'primary'));message.textContent='Borrador completo. No se ha publicado.';
 }
 paint();
}
