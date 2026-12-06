// Deterministic language interpretation for the KELO conversation engine.
// All rules are authored locally, bounded, explainable, and evaluated on this device.
// No network, language model, or training data from learners.

/** Normalize contractions and spelling equivalents without requiring perfect grammar. */
export function normalizeText(value) {
  return String(value ?? '').slice(0,500).normalize('NFKC').toLowerCase()
    .replace(/[’‘]/g,"'").replace(/\bno\s*[,;.!]\s*/g,'no actually ').replace(/[^a-z0-9' ]/g,' ').replace(/\s+/g,' ').trim()
    .replace(/\b(?:cant|wont|dont|doesnt|isnt|wasnt|didnt|couldnt|wouldnt)\b/g,
      word=>({cant:"can't",wont:"won't",dont:"don't",doesnt:"doesn't",isnt:"isn't",wasnt:"wasn't",didnt:"didn't",couldnt:"couldn't",wouldnt:"wouldn't"})[word])
    .replace(/\btyres?\b/g,word=>word==='tyres'?'tires':'tire');
}

/** One-edit distance including adjacent transposition. Never guess short function
 * words, dates, numbers, or yes/no. Tolerance is deliberately limited to a reviewed
 * domain vocabulary; exact matches always take precedence. */
const VOCABULARY=['tire','tires','flat','puncture','brakes','engine','battery','starter','overheat','coolant','radiator','transmission','steering','repair','appointment','sandwich','salad','coffee','experience','training'];
function oneEdit(a,b) {
  if(a===b)return true;
  if(Math.abs(a.length-b.length)>1)return false;
  if(a.length===b.length){
    const diff=[...a].map((c,i)=>c!==b[i]?i:-1).filter(i=>i>=0);
    return diff.length===1 || (diff.length===2&&diff[1]===diff[0]+1&&a[diff[0]]===b[diff[1]]&&a[diff[1]]===b[diff[0]]);
  }
  const [long,short]=a.length>b.length?[a,b]:[b,a];
  for(let i=0;i<long.length;i++)if(long.slice(0,i)+long.slice(i+1)===short)return true;
  return false;
}
export function correctDomainTypos(text) {
  return text.replace(/\b[a-z]{4,}\b/g,word=>{
    if(VOCABULARY.includes(word))return word;
    const explicit={flta:'flat',falt:'flat',tier:'tire',tyer:'tire'};
    if(explicit[word])return explicit[word];
    if(word.length<5)return word;
    const candidates=VOCABULARY.filter(known=>oneEdit(known,word));
    return candidates.length===1?candidates[0]:word;
  });
}

/** A reviewed rule yields a concept, confidence tier and evidence position.
 * Exclusions suppress explicitly negated offers/mentions. Ties remain ambiguous,
 * rather than inventing a response. Generic concepts have a lower priority. */
function score(task,text) {
  const found=[];
  for(const rule of task.patterns){
    if(rule.excluded?.some(pattern=>new RegExp(pattern).test(text)))continue;
    const matches=rule.expressions.map(pattern=>new RegExp(pattern).exec(text)).filter(Boolean);
    if(matches.length)found.push({value:rule.value,priority:rule.priority??1,position:Math.min(...matches.map(m=>m.index))});
  }
  const top=Math.max(-Infinity,...found.map(candidate=>candidate.priority));
  return found.filter(candidate=>candidate.priority===top).sort((a,b)=>a.position-b.position);
}
/** Prefer the correction after "but"/"actually"/"instead" when it has a clear
 * interpretation. A misspelling is considered only if the exact text has no hit. */
export function matchIntent(task,text) {
  const clauses=text.split(/\b(?:but|actually|rather|instead)\b/).map(x=>x.trim()).filter(Boolean);
  if(clauses.length>1){
    const last=score(task,clauses.at(-1));
    if(last.length===1)return last;
  }
  const exact=score(task,text);
  return exact.length?exact:score(task,correctDomainTypos(text));
}

/** A narrow, explicit grammar hint. Meaning and grammatical polish are separate:
 * a valid intention advances; coaching is optional and never claims full grading. */
export function grammarHint(text) {
  if(/\bmy (?:car|vehicle) not working\b/.test(text))return "My car isn't working.";
  if(/\bmy (?:car|engine) no start\b/.test(text))return "My car won't start.";
  if(/\bi have flat tire\b/.test(text))return "I have a flat tire.";
  return null;
}
