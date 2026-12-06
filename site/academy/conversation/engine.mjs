// Pure local dialogue engine. No network, models, or executable learner content.
// Recognize intentions separately from dialogue state, then plan the next goal.
import {scenarios,common} from './scenarios.mjs?v=5';
import {normalizeText,matchIntent,grammarHint} from './language.mjs?v=5';
export {normalizeText} from './language.mjs?v=5';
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
  return {...state,feedback:null,slowRequested:false,...delta,turn:state.turn+1,last:reply,history};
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
    lines.push(outstandingQuestion({...state,facts},s,nxt));
  }
  return withReply(state,raw,lines,{facts,stage,done,reason:done?'completed':null,pendingDay,
    feedback:state.mode==='training'?grammarHint(text):null,times:timed(state,elapsedMs)});
}
/** Recover the concrete outstanding question rather than resetting to the generic
 * stage prompt. Store no additional personal information. */
function outstandingQuestion(state,s,task){
  if(state.stage===s.tasks.indexOf(task)){
    const lastQuestion=state.last.findLast(line=>line.endsWith('?'));
    if(lastQuestion)return lastQuestion;
  }
  if(s.id==='mechanic'&&task.id==='symptom')
    return s.tasks[0].replies[state.facts.problem]?.[0]??task.prompt[0];
  if(s.id==='mechanic'&&task.id==='confirm')
    return s.tasks[3].replies[state.facts.day]?.[0]??task.prompt[0];
  return choose(task.prompt,state.turn);
}
const bookingIntent=text=>/\b(?:appointment|schedule|book|bring|come|visit|drop off|availability|see me|fit me in)\b/.test(text);

/** Mechanic dialogue policy: specific/vague issue, symptom, price or booking
 * are separate intents. An early price question is answered, not rejected.
 * A date request is remembered without falsely claiming the appointment is set. */
function mechanicTurn(state,s,raw,text,task,hits,elapsedMs){
  const facts={...state.facts};
  const problem=s.tasks[0],price=s.tasks[2],day=s.tasks[3];
  let value=unique(hits);
  const date=unique(matchIntent(day,task.id==='confirm'&&/\binstead\b/.test(text)?text.replace(/^no\s+/,''):text));
  const earlyPrice=state.stage<2&&unique(matchIntent(price,text));
  const earlyBooking=state.stage<3&&bookingIntent(text)&&date&&date!=='request'&&!/\b(?:can't|cannot|not available|can't make it|cannot make it)\b/.test(text);
  const pendingDay=earlyBooking?date:state.pendingDay;
  const asksPrice=unique(matchIntent(price,text));
  // A question about price/booking is not a symptom, even when it mentions a
  // tire or a date. A separate clause with a genuine symptom remains eligible.
  if(task.id==='symptom'&&(asksPrice||earlyBooking)){
    const clauses=raw.split(/[.!?;]+/).map(normalizeText).filter(Boolean);
    const details=clauses.filter(c=>!unique(matchIntent(price,c))&&!bookingIntent(c));
    value=unique(details.flatMap(c=>matchIntent(task,c)));
  }
  if(task.id==='day'&&date&&date!=='request'&&/\b(?:can't|cannot|not available|won't be able to)\b/.test(text))
    return withReply(state,raw,[...task.incomplete],{pendingDay:null});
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
  // A correction changes the remembered problem and asks the matching
  // follow-up; a vague restatement should not erase a specific known problem.
  if(task.id==='symptom'){
    const specific=unique(matchIntent(problem,text));
    const correction=/\b(?:actually|instead|rather|i mean|not the)\b/.test(text);
    if(specific&&specific!=='general'&&specific!==facts.problem&&facts.problem!=='general'&&correction){
      facts.problem=specific;
      return withReply(state,raw,[...problem.replies[specific]],{facts,pendingDay});
    }
    if(specific==='general'&&!value&&!earlyPrice&&!earlyBooking)
      return withReply(state,raw,[outstandingQuestion(state,s,task)],{feedback:state.mode==='training'?grammarHint(text):null});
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
  // An oil leak/burning report is not a request for routine maintenance.
  if(task.id==='problem'&&value==='oil'&&/\b(?:burning oil|low oil)\b/.test(text))
    lines.push(...problem.replies.general);
  else lines.push(...task.replies[value]);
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
  if(s.id==='restaurant'){
    const food=s.tasks[0],drink=s.tasks[1];
    const foodValue=unique(matchIntent(food,text)),drinkValue=unique(matchIntent(drink,text));
    // Menu availability is distinct from ordering, even when it mentions food.
    if(/^(?:do you have|is there|are there|do you serve)\b/.test(text)&&(foodValue||drinkValue&&drinkValue!=='none'))
      return withReply(state,raw,[...common.repeat,outstandingQuestion(state,s,task)]);
    if(task.id!=='food'&&foodValue&&/\b(?:actually|instead|rather|i mean)\b/.test(text)){
      const facts={...state.facts,food:foodValue};
      return progress(state,s,raw,text,facts,[...food.replies[foodValue]],{elapsedMs});
    }
    if(task.id==='food'&&!foodValue&&drinkValue&&drinkValue!=='none'){
      const facts={...state.facts,drink:drinkValue};
      return progress(state,s,raw,text,facts,[...drink.replies[drinkValue]],{elapsedMs});
    }
  }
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
  // "The car will not slow down" describes a fault, not a request for slower speech.
  const slower=/\b(?:speak slower|speak more slowly|talk slower)\b/.test(text)||
    /^(?:(?:can|could|would) you |please )?slow down(?: please)?$/.test(text);
  if(slower||/\b(?:repeat|say (?:that|it) again|say (?:that|it) one more time|did not understand|didn't understand)\b/.test(text)||/^(?:pardon|excuse me|sorry|what did you say)$/.test(text))
    return withReply(state,display,[...common.repeat,...state.last.filter(line=>!common.repeat.includes(line))],{repeats:state.repeats+1,slowRequested:slower});
  const hits=matchIntent(task,text);
  const result=s.id==='mechanic'?mechanicTurn(state,s,display,text,task,hits,elapsedMs):otherTurn(state,s,display,text,task,hits,elapsedMs);
  if(result)return result;
  if(/^(?:hi|hello|hey|good morning|good afternoon|good evening|how are you)(?: there)?$/.test(text))return withReply(state,display,[...common.greeting,outstandingQuestion(state,s,task)]);
  if(/^(?:thanks|thank you|thanks a lot|thank you very much)$/.test(text))return withReply(state,display,[...common.gratitude,outstandingQuestion(state,s,task)]);
  if(hits.length>1)return withReply(state,display,[...common.clarify,outstandingQuestion(state,s,task)],{clarifications:(state.clarifications??0)+1});
  return withReply(state,display,[choose(common.unknown,state.unknown),outstandingQuestion(state,s,task)],{unknown:state.unknown+1});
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
