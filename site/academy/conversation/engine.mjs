// Pure local dialogue engine. No network, models, or executable learner content.
// Recognize intentions separately from dialogue state, then plan the next goal.
import {scenarios,common} from './scenarios.mjs?v=4';
import {normalizeText,matchIntent,grammarHint} from './language.mjs?v=4';
export {normalizeText} from './language.mjs?v=4';
export const VERSION=1; // Existing Evergreen state contract remains compatible.

/** Validate bounded, locally authored scenarios; do not import arbitrary regex. */
export function validateScenario(s){
  if(!s||!/^[a-z][a-z0-9-]{0,39}$/.test(s.id)||!s.title||!s.character||!s.level||
     !Array.isArray(s.tasks)||!s.tasks.length||s.tasks.length>24||!s.introduction?.length)throw Error('Escenario inválido');
  const ids=new Set();
  for(const task of s.tasks){
    if(!/^[a-z][a-z0-9-]{0,39}$/.test(task.id)||ids.has(task.id)||!task.label||!task.hint||
       !task.prompt?.length||!task.patterns?.length||!task.replies)throw Error('Objetivo inválido');
    ids.add(task.id);
    for(const rule of task.patterns){
      if(!rule.value||!Array.isArray(rule.expressions)||!rule.expressions.length||rule.expressions.length>20||
         (rule.excluded!==undefined&&!Array.isArray(rule.excluded)))throw Error('Regla inválida');
      for(const expression of [...rule.expressions,...(rule.excluded??[])]){
        if(typeof expression!=='string'||expression.length>350)throw Error('Patrón inválido');
        new RegExp(expression);
      }
    }
  }
  return s;
}
export function getScenario(id){
  const scenario=scenarios.find(x=>x.id===id);
  if(!scenario)throw Error('Escenario no disponible');
  return validateScenario(scenario);
}
const choose=(lines,turn=0)=>lines?.[turn%(lines?.length||1)]||'';
const firstUnmet=(scenario,facts)=>{const n=scenario.tasks.findIndex(t=>!Object.hasOwn(facts,t.id));return n===-1?scenario.tasks.length:n;};
const unique=hits=>hits.length===1?hits[0].value:null;
/** Session stores only bounded local facts/transcript; never invent a goal. */
export function startSession(id,{mode='training',personality='friendly'}={}){
  const s=getScenario(id);
  if(!['training','realistic','evaluation'].includes(mode))throw Error('Modo inválido');
  if(!['friendly','professional'].includes(personality))throw Error('Personalidad inválida');
  const first=choose(s.introduction,personality==='professional'?1:0);
  return {version:VERSION,scenario:id,mode,personality,turn:0,stage:0,facts:{},
    done:false,reason:null,last:[first],unknown:0,clarifications:0,hints:0,repeats:0,
    feedback:null,pendingDay:null,history:[{role:'character',text:first}],times:[]};
}
function withReply(state,text,lines,delta={}){
  const reply=[...new Set(lines.filter(Boolean))];
  const history=[...state.history,{role:'student',text},...reply.map(text=>({role:'character',text}))].slice(-80);
  return {...state,feedback:null,...delta,turn:state.turn+1,last:reply,history};
}
export function currentTask(state){
  return state.done?null:getScenario(state.scenario).tasks[state.stage]??null;
}
function timed(state,elapsedMs){
  return Number.isFinite(elapsedMs)&&elapsedMs>=0?[...state.times,Math.min(elapsedMs,600000)]:state.times;
}
/** Finish a successful turn, skip already-completed goals, and present one
 * relevant follow-up. Explicit pending appointments are only offered once
 * the problem/price tasks have been covered. */
function progress(state,s,raw,text,facts,lines,{elapsedMs,pendingDay=state.pendingDay,followUp=null}={}){
  let stage=firstUnmet(s,facts);
  if(s.id==='mechanic'&&s.tasks[stage]?.id==='day'&&pendingDay){
    const day=s.tasks[stage];
    if(day.replies[pendingDay]){
      facts={...facts,day:pendingDay};
      lines=[...lines,...day.replies[pendingDay]];
      pendingDay=null;
      stage=firstUnmet(s,facts);
      followUp='confirm'; // Appointment reply already asks confirmation.
    }
  }
  const done=stage===s.tasks.length;
  const nxt=s.tasks[stage];
  if(!done&&nxt.id!==followUp){
    lines.push(choose(nxt.prompt,state.turn));
  }
  return withReply(state,raw,lines,{facts,stage,done,reason:done?'completed':null,pendingDay,
    feedback:state.mode==='training'?grammarHint(text):null,times:timed(state,elapsedMs)});
}
const bookingIntent=text=>/\b(?:appointment|schedule|book|bring|come|visit|drop off|availability|see me|fit me in)\b/.test(text);

/** Mechanic dialogue policy: specific/vague issue, symptom, price or booking
 * are separate intents. An early price question is answered, not rejected.
 * A date request is remembered without falsely claiming the appointment is set. */
function mechanicTurn(state,s,raw,text,task,hits,elapsedMs){
  const facts={...state.facts};
  const problem=s.tasks[0],price=s.tasks[2],day=s.tasks[3];
  const value=unique(hits);
  const date=unique(matchIntent(day,task.id==='confirm'&&/\binstead\b/.test(text)?text.replace(/^no\s+/,''):text));
  const earlyPrice=state.stage<2&&!facts.price&&unique(matchIntent(price,text));
  const earlyBooking=state.stage<3&&bookingIntent(text)&&date&&date!=='request';
  const pendingDay=earlyBooking?date:state.pendingDay;
  if(task.id==='confirm'){
    if(value==='no'){
      delete facts.day;delete facts.confirm;
      if(date&&date!=='request'){
        facts.day=date;
        return progress(state,s,raw,text,facts,[...day.replies[date]],{elapsedMs,pendingDay:null,followUp:'confirm'});
      }
      return progress(state,s,raw,text,facts,[...task.incomplete],{elapsedMs,pendingDay:null});
    }
    if(date&&date!=='request'&&date!==facts.day){
      facts.day=date;
      return progress(state,s,raw,text,facts,[...day.replies[date]],{elapsedMs,pendingDay:null,followUp:'confirm'});
    }
  }
  // A specific detail after a vague complaint refines the issue in memory.
  if(task.id==='symptom'&&facts.problem==='general'){
    const specific=unique(matchIntent(problem,text));
    if(specific&&specific!=='general')facts.problem=specific;
  }
  if(hits.length>1)return null; // unresolved contradictory intents; clarify
  if(!value&&!earlyPrice&&!earlyBooking)return null;
  const lines=[];
  if(earlyPrice){facts.price='asked';lines.push(...price.replies.asked);}
  if(earlyBooking)lines.push(...common.booking);
  if(value==='request'&&task.id==='day')return withReply(state,raw,[...task.incomplete],{pendingDay});
  if(!value)return progress(state,s,raw,text,facts,lines,{elapsedMs,pendingDay});
  if(!task.replies[value]?.length)return null;
  facts[task.id]=value;
  lines.push(...task.replies[value]);
  const next=s.tasks[firstUnmet(s,facts)];
  let followUp=null;
  if(task.id==='problem'||task.id==='day')followUp=task.id==='problem'?'symptom':'confirm';
  else if(task.after?.length&&next===s.tasks[state.stage+1]){
    lines.push(...task.after);followUp=next.id;
  }
  return progress(state,s,raw,text,facts,lines,{elapsedMs,pendingDay,followUp});
}

/** Reusable slots: accept an explicit meal plus drink/location in a single
 * utterance; interview questions about multiple fields receive each answer. */
function otherTurn(state,s,raw,text,task,hits,elapsedMs){
  const value=unique(hits);
  const multiQuestion=s.id==='interview'&&task.id==='question'&&hits.length>1&&/\band\b/.test(text)&&!/\bor\b/.test(text);
  if(!value&&!multiQuestion)return null;
  const values=multiQuestion?hits.map(h=>h.value):[value];
  if(values.some(v=>!task.replies[v]?.length))return null;
  const facts={...state.facts,[task.id]:multiQuestion?values.join('+'):value};
  const lines=values.flatMap(v=>task.replies[v]);
  if(s.id==='restaurant'){
    for(const later of s.tasks.slice(state.stage+1)){
      const nextValue=unique(matchIntent(later,text));
      if(!nextValue||nextValue==='none'&&!/\b(?:no drink|nothing to drink)\b/.test(text))break;
      facts[later.id]=nextValue;lines.push(...later.replies[nextValue]);
    }
  }
  const next=s.tasks[firstUnmet(s,facts)];
  let followUp=null;
  if(task.after?.length&&(next===s.tasks[state.stage+1]||!next&&task.id==='question')){
    lines.push(...task.after);followUp=next?.id;
  }
  return progress(state,s,raw,text,facts,lines,{elapsedMs,followUp});
}

/** One conversation turn. Real unknowns remain honest, while valid intentions,
 * imperfect grammar and early questions are handled without requiring scripts. */
export function advance(state,raw,elapsedMs){
  if(state.done)return state;
  const display=String(raw??'').slice(0,500).trim();
  const text=normalizeText(display);
  if(!text)return state;
  const s=getScenario(state.scenario),task=currentTask(state);
  if(!task)throw Error('Estado inválido');
  if(state.turn>=60||/^(?:goodbye|bye|i have to go)$/.test(text))
    return withReply(state,display,common.bye,{done:true,reason:'ended'});
  if(/\b(?:repeat|say (?:that|it) again|did not understand|didn't understand|speak slower)\b/.test(text))
    return withReply(state,display,[...common.repeat,...state.last.filter(line=>!common.repeat.includes(line))],{repeats:state.repeats+1});
  const hits=matchIntent(task,text);
  const result=s.id==='mechanic'?mechanicTurn(state,s,display,text,task,hits,elapsedMs):otherTurn(state,s,display,text,task,hits,elapsedMs);
  if(result)return result;
  if(/^(?:hi|hello|hey|good morning|good afternoon|good evening|how are you)(?: there)?$/.test(text))return withReply(state,display,[...common.greeting,choose(task.prompt,state.turn)]);
  if(/^(?:thanks|thank you|thanks a lot|thank you very much)$/.test(text))return withReply(state,display,[...common.gratitude,choose(task.prompt,state.turn)]);
  if(hits.length>1)return withReply(state,display,[...common.clarify,choose(task.prompt,state.turn)],{clarifications:(state.clarifications??0)+1});
  return withReply(state,display,[choose(common.unknown,state.unknown),choose(task.prompt,state.turn)],{unknown:state.unknown+1});
}
/** Help remains optional, disabled in realistic/evaluation modes. */
export function hint(state){
  return state.mode==='training'&&currentTask(state)?{state:{...state,hints:state.hints+1},text:currentTask(state).hint}:{state,text:null};
}
export function endSession(state){return {...state,done:true,reason:state.reason??'ended'};}
/** Goals measure communicative intent, never inferred grammar or phonetic accuracy. */
export function report(state){
  const tasks=getScenario(state.scenario).tasks.map(t=>({id:t.id,label:t.label,achieved:Object.hasOwn(state.facts,t.id)}));
  return {scenario:state.scenario,mode:state.mode,completed:state.reason==='completed',
    goals:tasks,achieved:tasks.filter(t=>t.achieved).length,total:tasks.length,
    unknown:state.unknown,clarifications:state.clarifications??0,hints:state.hints,repeats:state.repeats,
    averageResponseMs:state.times.length?Math.round(state.times.reduce((a,b)=>a+b,0)/state.times.length):null,pronunciation:null};
}
/** Enumerate every finite speech fragment, including clarification and booking. */
export function audioLines(){
  return [...new Set([...Object.values(common).flat(),...scenarios.flatMap(s=>[
    ...s.introduction,...s.tasks.flatMap(t=>[...t.prompt,...Object.values(t.replies).flat(),...(t.after??[]),...(t.incomplete??[])])
  ])])];
}
