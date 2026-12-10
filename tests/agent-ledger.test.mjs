import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {append,validate,checkDiff,ROOT} from '../scripts/agent-ledger.mjs';
const task='test-agent-task';
const payload={task,agent:'Test agent',model:'test',branch:'test',base:'a'.repeat(40),summary:'Audit',paths:['src/a.js'],changes:[],undone:[],blockers:[],related:[],tests:[],next:'test'};
function fixture(t){const root=mkdtempSync(join(tmpdir(),'kelo-ledger-'));t.after(()=>rmSync(root,{recursive:true,force:true}));return root;}
function started(t){const root=fixture(t);append({...payload,type:'START'},root);return root;}
function close(root){return append({...payload,type:'FINISH',changes:['implemented'],tests:[{command:'test',result:'PASS',evidence:'ok'}]},root);}
test('start, complete, SHA chain and scope',t=>{const root=started(t);close(root);const ledger=validate(root);assert.equal(ledger.tasks.get(task).type,'FINISH');assert.equal(checkDiff([['A',ROOT+task+'/0001.json'],['A',ROOT+task+'/0002.json'],['M','src/a.js']],ledger).paths,1);});
test('reject tampered prior record, including edits of valid JSON',t=>{const root=started(t);close(root);const p=join(root,task,'0001.json');writeFileSync(p,readFileSync(p,'utf8').replace('Audit','Altered'));assert.throws(()=>validate(root),/SHA-256/);});
test('reject modification, deletion and unlogged code',t=>{const root=started(t);close(root);const ledger=validate(root);for(const status of ['M','D'])assert.throws(()=>checkDiff([[status,ROOT+task+'/0001.json']],ledger),/edited\/deleted/);assert.throws(()=>checkDiff([['M','src/a.js']],ledger),/without new/);assert.throws(()=>checkDiff([['A',ROOT+task+'/0002.json'],['M','src/b.js']],ledger),/Unrecorded/);});
test('draft may work, but ready change requires closure',t=>{const root=started(t);const ledger=validate(root);const diff=[['A',ROOT+task+'/0001.json'],['M','src/a.js']];assert.throws(()=>checkDiff(diff,ledger),/progress or closing/);assert.equal(checkDiff(diff,ledger,true).paths,1);});
test('reject false finish with no passing evidence and reopening closed task',t=>{const root=started(t);assert.throws(()=>append({...payload,type:'FINISH',changes:['done']},root),/requires/);rmSync(join(root,task,'0002.json'));close(root);assert.throws(()=>append({...payload,type:'UPDATE'},root),/transition/);});
test('explicit rollback must target a real prior event',t=>{const root=started(t);close(root);const r={...payload,task:'test-agent-rollback'};append({...r,type:'START'},root);append({...r,type:'REVERT',changes:['restored'],undone:['src/a.js'],related:[task+'/0002'],tests:[{command:'test',result:'PASS',evidence:'ok'}]},root);assert.equal(validate(root).tasks.get(r.task).type,'REVERT');});
test('independent task dirs merge without shared-file collision',t=>{const root=started(t);append({...payload,task:'other-agent-task',agent:'DeepSeek',type:'START'},root);assert.equal(validate(root).tasks.size,2);});
test('accept ISO timestamps with microseconds from API clients',t=>{const root=fixture(t);mkdirSync(join(root,task));writeFileSync(join(root,task,'0001.json'),JSON.stringify({version:1,task,seq:1,time:'2026-12-10T17:30:00.123456Z',agent:'Test agent',model:'test',type:'START',previous:null,branch:'test',base:'a'.repeat(40),summary:'Audit',paths:['src/a.js'],changes:[],undone:[],tests:[],blockers:[],related:[],next:'test'},null,2)+'\n');assert.equal(validate(root).tasks.get(task).type,'START');});
