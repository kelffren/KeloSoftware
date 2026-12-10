import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const ROOT = 'docs/agent-ledger/entries/';
const ID = /^[a-z0-9][a-z0-9-]{5,99}$/;
const SHA = /^[a-f0-9]{40,64}$/;
const terminal = new Set(['FINISH','BLOCKED','CANCELLED','REVERT']);
const types = new Set(['START','UPDATE',...terminal]);
export const hash = raw => createHash('sha256').update(raw).digest('hex');
const number = n => String(n).padStart(4,'0');
const fail = msg => { throw new Error(msg); };
const require = (ok,msg) => { if (!ok) fail(msg); };
const git = (...args) => execFileSync('git',args,{ encoding:'utf8', maxBuffer:32*1024*1024 });
const strings = x => Array.isArray(x) && x.every(s => typeof s === 'string' && s.trim().length);
const nonempty = x => typeof x === 'string' && !!x.trim();
const pathOk = p => nonempty(p) && !p.startsWith('/') && !p.includes('\\') && !p.split('/').includes('..') && !p.includes('*');

export function validate(root = ROOT) {
  const events = new Map(), tasks = new Map();
  if (!existsSync(root)) fail('Ledger directory missing');
  for (const dir of readdirSync(root,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))) {
    require(dir.isDirectory() && ID.test(dir.name), 'Invalid task directory: '+dir.name);
    const task=dir.name, files=readdirSync(join(root,task),{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name));
    require(files.length>0,'Empty task '+task);
    let prev = null, previousTime='', last;
    for (let i=0;i<files.length;i++) {
      const f=files[i], seq=i+1, label=task+'/'+number(seq);
      require(f.isFile() && f.name===number(seq)+'.json','Invalid sequence/file '+label);
      const raw=readFileSync(join(root,task,f.name)); const e=JSON.parse(raw);
      require(e.version===1 && e.task===task && e.seq===seq,'Invalid identity '+label);
      // Historical exception restricted to the exact recorded event identity and fields.
      const legacy = label==='20261205-grok-academy-ui-import/0001' && e.type==='FINISH' && e.agent==='Grok' && e.base==='6395e7fb1487ab3579480bb3823c7693857eebe5' && e.time==='2026-12-05T18:00:00Z';
      require(types.has(e.type) && (seq===1 ? e.type==='START' || legacy : e.type!=='START') && !terminal.has(last?.type),'Invalid event transition '+label);
      require(e.previous===prev, 'Broken SHA-256 chain '+label);
      require(typeof e.time==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z$/.test(e.time) && Number.isFinite(Date.parse(e.time)) && (!previousTime || Date.parse(e.time)>=Date.parse(previousTime)), 'Invalid UTC time '+label);
      require([e.agent,e.model,e.branch,e.summary,e.next].every(nonempty) && SHA.test(e.base),'Missing identity/context '+label);
      require(seq===1 || (e.agent===last.agent && e.branch===last.branch && e.base===last.base),'Task ownership/base changed '+label);
      for(const k of ['paths','changes','undone','blockers','related']) require(strings(e[k]),'Invalid '+k+' '+label);
      require(e.paths.every(pathOk),'Invalid repository path '+label);
      require(Array.isArray(e.tests) && e.tests.every(t=>t && nonempty(t.command) && ['PASS','FAIL','SKIP','NOT_RUN'].includes(t.result) && nonempty(t.evidence)), 'Invalid test evidence '+label);
      if(e.type==='FINISH'||e.type==='REVERT') require(e.changes.length>0 && e.tests.some(t=>t.result==='PASS') && !e.tests.some(t=>t.result==='FAIL') && (e.blockers.length===0 || legacy),'Closure requires changes, passing evidence, no unresolved failures/blockers '+label);
      if(e.type==='BLOCKED') require(e.blockers.length>0,'Missing blocker '+label);
      if(e.type==='REVERT') require(e.undone.length>0 && e.related.length>0,'Missing reverted change/reference '+label);
      prev=hash(raw); previousTime=e.time; last=e; events.set(label,{...e,hash:prev});
    }
    tasks.set(task,last);
  }
  for(const [id,e] of events) for(const ref of e.related) {
    require(events.has(ref) && ref!==id,'Unknown/self reference '+id+' -> '+ref);
    require(Date.parse(events.get(ref).time)<=Date.parse(e.time),'Future reference '+id+' -> '+ref);
  }
  return {events,tasks};
}
export function checkDiff(changes, ledger, allowOpen=false) {
  const fresh=[];
  for(const [status,path] of changes) {
    if(!path.startsWith(ROOT)) continue;
    require(status==='A','Existing ledger event edited/deleted: '+path);
    const id=path.slice(ROOT.length).replace(/\.json$/,'');
    require(ledger.events.has(id),'Unrecognized new event '+path);
    fresh.push(ledger.events.get(id));
  }
  require(!changes.length || fresh.length,'Change without new agent ledger event');
  const work=changes.filter(([,path])=>!path.startsWith(ROOT));
  const touched=new Set(fresh.map(e=>e.task));
  if(work.length) {
    const evidence=fresh.filter(e=>e.type!=='START');
    require(evidence.length || allowOpen,'Changes need a progress or closing event');
    if(!allowOpen) for(const task of touched) require(terminal.has(ledger.tasks.get(task).type),'Task still open: '+task);
    const paths=(evidence.length?evidence:fresh).flatMap(e=>e.paths);
    for(const [,p] of work) require(paths.some(x=>x===p || (x.endsWith('/')&&p.startsWith(x))),'Unrecorded changed path: '+p);
  }
  return {events:fresh.length,paths:work.length};
}
export function append(payload,root=ROOT) {
  require(ID.test(payload.task),'Invalid task ID');
  const dir=join(root,payload.task);
  let last=null;
  if(existsSync(root)) last=validate(root).tasks.get(payload.task)||null;
  const seq=last?last.seq+1:1;
  const e={...payload,version:1,seq,time:new Date().toISOString(),previous:last?hash(readFileSync(join(dir,number(last.seq)+'.json'))):null};
  mkdirSync(dir,{recursive:true});
  const dest=join(dir,number(seq)+'.json');
  writeFileSync(dest,JSON.stringify(e,null,2)+'\n',{flag:'wx'});
  try { validate(root); } catch(err) { console.error('Invalid event created at '+dest+'; correct/remove ONLY this uncommitted file before publishing.'); throw err; }
  return dest;
}
function main() {
  const [mode,arg,...flags]=process.argv.slice(2);
  if(mode==='append') { console.log(append(JSON.parse(readFileSync(arg||0,'utf8')))); return; }
  const ledger=validate();
  if(mode==='status') { for(const [task,e] of ledger.tasks) console.log([task,e.agent,e.type,e.time,e.summary].join(' | ')); return; }
  if(mode==='verify') { console.log('Ledger OK: '+ledger.events.size+' events, '+ledger.tasks.size+' tasks'); return; }
  if(mode==='check') {
    require(arg && SHA.test(arg),'Provide exact base commit SHA');
    const fields=git('diff','--no-renames','--name-status','-z',arg,'HEAD','--').split('\0').filter(Boolean);
    require(fields.length%2===0,'Unexpected git diff');
    const changes=[]; for(let i=0;i<fields.length;i+=2) changes.push([fields[i],fields[i+1]]);
    console.log('Ledger OK:',checkDiff(changes,ledger,flags.includes('--allow-open'))); return;
  }
  fail('Usage: node scripts/agent-ledger.mjs verify | status | append <json-file> | check <base-sha> [--allow-open]');
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try { main(); } catch(e) { console.error(e.message);process.exitCode=1; }
}
