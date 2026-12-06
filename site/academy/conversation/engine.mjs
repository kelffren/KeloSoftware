// Pure local dialogue engine. No I/O, network, evaluation of user-supplied code or models.
// A scenario describes ordered educational tasks; context limits ambiguous matches.
import {scenarios, common} from './scenarios.mjs';
export const VERSION = 1;
export function normalizeText(value) {
  return String(value ?? '').slice(0, 500).normalize('NFKC').toLowerCase()
    .replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]/g,' ').replace(/\s+/g,' ').trim();
}
/** Validate bounded, locally authored scenarios. Imported regex is disabled until reviewed. */
export function validateScenario(s) {
  if (!s || !/^[a-z][a-z0-9-]{0,39}$/.test(s.id) || !s.title || !s.character || !s.level ||
      !Array.isArray(s.tasks) || !s.tasks.length || s.tasks.length > 24 ||
      !Array.isArray(s.introduction) || !s.introduction.length) throw Error('Escenario inválido');
  const ids = new Set();
  for (const t of s.tasks) {
    if (!/^[a-z][a-z0-9-]{0,39}$/.test(t.id) || ids.has(t.id) || !t.label || !t.hint ||
        !t.prompt?.length || !t.patterns?.length || !t.replies) throw Error('Objetivo inválido');
    ids.add(t.id);
    for (const p of t.patterns) {
      if (!p.value || !Array.isArray(p.expressions) || !p.expressions.length || p.expressions.length > 20) throw Error('Regla inválida');
      for (const e of p.expressions) {
        if (typeof e !== 'string' || e.length > 150) throw Error('Patrón inválido');
        new RegExp(e);
      }
    }
  }
  return s;
}
export function getScenario(id) {
  const s = scenarios.find(x=>x.id===id);
  if (!s) throw Error('Escenario no disponible');
  return validateScenario(s);
}
const choose = (lines, turn=0) => lines?.[turn % (lines?.length || 1)] || '';
const matches = (task,text) => task.patterns.filter(p=>p.expressions.some(e=>new RegExp(e).test(text)));
/** New session holds only local task facts and a bounded transcript. */
export function startSession(id, {mode='training', personality='friendly'}={}) {
  const s=getScenario(id);
  if (!['training','realistic','evaluation'].includes(mode)) throw Error('Modo inválido');
  if (!['friendly','professional'].includes(personality)) throw Error('Personalidad inválida');
  const first=choose(s.introduction, personality==='professional'?1:0);
  return {version:VERSION, scenario:id, mode, personality, turn:0, stage:0, facts:{},
    done:false, reason:null, last:[first], unknown:0, hints:0, repeats:0, history:[{role:'character',text:first}], times:[]};
}
function withReply(state, text, lines, delta={}) {
  const reply=lines.filter(Boolean);
  const history=[...state.history,{role:'student',text},...reply.map(text=>({role:'character',text}))].slice(-80);
  return {...state,...delta,turn:state.turn+1,last:reply,history};
}
export function currentTask(state) {
  return state.done ? null : getScenario(state.scenario).tasks[state.stage] ?? null;
}
/** One turn; ambiguity requests clarification rather than falsely advancing. */
export function advance(state, raw, elapsedMs) {
  if (state.done) return state;
  const text=normalizeText(raw);
  if (!text) return state;
  const s=getScenario(state.scenario), task=currentTask(state);
  if (!task) throw Error('Estado inválido');
  if (state.turn>=60 || /^(?:goodbye|bye|i have to go)$/.test(text))
    return withReply(state,text,common.bye,{done:true,reason:'ended'});
  if (/repeat|say (?:that|it) again|did not understand|didn't understand|speak slower/.test(text))
    return withReply(state,text,[...common.repeat,...state.last.filter(line=>!common.repeat.includes(line))],{repeats:state.repeats+1});
  const hits=matches(task,text);
  if (task.id==='experience' && hits.some(h=>h.value==='none')) hits.splice(0,hits.length,...hits.filter(h=>h.value==='none'));
  if (task.id==='day' && hits.some(h=>h.value!=='request')) { const i=hits.findIndex(h=>h.value==='request');if(i>=0)hits.splice(i,1); }
  if (hits.length!==1) return withReply(state,text,[choose(common.unknown,state.unknown),choose(task.prompt,state.turn)],{unknown:state.unknown+1});
  const value=hits[0].value;
  if (task.id==='day' && value==='request')
    return withReply(state,text,task.incomplete);
  if (task.id==='confirm' && value==='no') {
    const facts={...state.facts};delete facts.day;
    return withReply(state,text,[...task.incomplete,...s.tasks[state.stage-1].prompt],{facts,stage:state.stage-1});
  }
  const facts={...state.facts,[task.id]:value};
  const stage=state.stage+1, done=stage===s.tasks.length;
  const lines=task.replies[value];
  if (!lines?.length) return withReply(state,text,common.error,{unknown:state.unknown+1});
  const times=Number.isFinite(elapsedMs)&&elapsedMs>=0 ? [...state.times,Math.min(elapsedMs,600000)] : state.times;
  return withReply(state,text,[...lines,...(task.after??[])],{facts,stage,done,reason:done?'completed':null,times});
}
/** Hints disabled outside training; no assessment points for simply opening help. */
export function hint(state) {
  return state.mode==='training' && currentTask(state) ? {state:{...state,hints:state.hints+1},text:currentTask(state).hint} : {state,text:null};
}
export function endSession(state) { return {...state,done:true,reason:state.reason??'ended'}; }
/** Assessment is completion of scenario goals, not grammatical or phonetic accuracy. */
export function report(state) {
  const tasks=getScenario(state.scenario).tasks.map(t=>({id:t.id,label:t.label,achieved:Object.hasOwn(state.facts,t.id)}));
  return {scenario:state.scenario,mode:state.mode,completed:state.reason==='completed',
    goals:tasks,achieved:tasks.filter(t=>t.achieved).length,total:tasks.length,
    unknown:state.unknown,hints:state.hints,repeats:state.repeats,
    averageResponseMs:state.times.length?Math.round(state.times.reduce((a,b)=>a+b,0)/state.times.length):null,
    pronunciation:null};
}
/** Enumerate every static speech fragment for offline packaging. */
export function audioLines() {
  return [...new Set([...Object.values(common).flat(),...scenarios.flatMap(s=>[
    ...s.introduction,...s.tasks.flatMap(t=>[...t.prompt,...Object.values(t.replies).flat(),...(t.after??[]),...(t.incomplete??[])])
  ])])];
}
