// Local curriculum authoring, inspired by Euron Multi-Tenant sortable-curriculum.tsx.
// Drafts remain separate from published learning content and do not grant XP.
export const blankLesson=()=>({title:'',body:'',question:'',options:['','',''],correct:0,explanation:''});
export const blankDraft=()=>({title:'',description:'',category:'',lessons:[blankLesson()]});
export function moveLesson(draft,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||Math.min(from,to)<0||Math.max(from,to)>=draft.lessons.length)throw Error('Posición inválida');
 const lessons=draft.lessons.slice();const [item]=lessons.splice(from,1);lessons.splice(to,0,item);return {...draft,lessons};
}
export function validateDraft(draft,{complete=false}={}){
 const str=(v,n)=>typeof v==='string'&&v.length<=n;
 if(!draft||!str(draft.title,120)||!str(draft.description,600)||!str(draft.category,60)||!Array.isArray(draft.lessons)||draft.lessons.length<1||draft.lessons.length>30)throw Error('Borrador inválido');
 for(const l of draft.lessons){
  if(!l||!str(l.title,120)||!str(l.body,20000)||!str(l.question,500)||!Array.isArray(l.options)||l.options.length!==3||!l.options.every(o=>str(o,250))||!Number.isInteger(l.correct)||l.correct<0||l.correct>2||!str(l.explanation,1000))throw Error('Lección inválida');
  if(complete&&(!l.title.trim()||l.body.trim().length<80||!l.question.trim()||!l.explanation.trim()||l.options.some(o=>!o.trim())||new Set(l.options.map(o=>o.trim().toLowerCase())).size!==3))throw Error('Completa título, texto (80 caracteres), pregunta, tres opciones distintas y explicación de cada lección.');
 }
 if(complete&&(!draft.title.trim()||!draft.description.trim()||!draft.category.trim()))throw Error('Completa título, descripción y categoría.');
 return draft;
}
export function loadDraft(storage){try{return validateDraft(JSON.parse(storage.getItem('kelo-academy-draft-v1')))}catch{return blankDraft()}}
export function saveDraft(storage,draft){validateDraft(draft);try{storage.setItem('kelo-academy-draft-v1',JSON.stringify(draft));return true}catch{return false}}
