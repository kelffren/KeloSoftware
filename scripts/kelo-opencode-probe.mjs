import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const exec=promisify(execFile);
// Anonymous, isolated smoke probe only. Never use existing account credentials or real data.
const model='opencode/deepseek-v4.1-flash-free';
const root=await mkdtemp(join(tmpdir(),'kelo-opencode-'));
try{
  const env={PATH:process.env.PATH,HOME:root,USERPROFILE:root,XDG_CONFIG_HOME:join(root,'config'),XDG_DATA_HOME:join(root,'data'),XDG_CACHE_HOME:join(root,'cache'),XDG_STATE_HOME:join(root,'state'),TMPDIR:root,NO_COLOR:'1',CI:'true'};
  if(process.platform==='win32')throw Error('Probe is restricted to isolated Linux runner');
  const agents=Object.fromEntries(['title','summary','compaction'].map(name=>[name,{model}]));
  await writeFile(join(root,'opencode.json'),JSON.stringify({model,agents,permissions:[{action:'*',resource:'*',effect:'deny'}]}));
  const opts={cwd:root,env,timeout:90000,maxBuffer:1024*1024};
  const {stdout:models}=await exec('opencode',['models','--standalone'],opts);
  if(!models.split(/\r?\n/).some(line=>line.trim()===model)){
    console.log(JSON.stringify({verified:false,provider:'opencode',reason:'anonymous_free_model_unavailable',model}));process.exitCode=2;
  }else{
    const {stdout}=await exec('opencode',['run','--standalone','--model',model,'--format','json','Reply with a short hello. Do not use tools.'],opts);
    const events=stdout.split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line));
    const response=events.filter(e=>e.type==='text'&&typeof e.part?.text==='string').map(e=>e.part.text).join('').trim();
    if(!response||events.some(e=>e.type==='error'))throw Error('No verified text response');
    console.log(JSON.stringify({verified:true,provider:'opencode',model,response}));
  }
}catch(e){console.error(JSON.stringify({verified:false,provider:'opencode',model,reason:e.killed?'timeout':'cli_unavailable_or_no_verified_response'}));process.exitCode=2;}
finally{await rm(root,{recursive:true,force:true});}
