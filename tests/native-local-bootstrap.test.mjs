import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import bootstrap from '../modules/native-desktop/windows/bootstrap-local.cjs';
test('local bootstrap persists identity and rejects unsafe binding',()=>{
 const root=mkdtempSync(join(tmpdir(),'kelo-native-'));
 try{
  const file=bootstrap.prepare(root),first=readFileSync(file,'utf8');
  const cfg=JSON.parse(first);
  assert.equal(cfg.settings.portBind,'127.0.0.1');
  assert.equal(cfg.settings.port,8443);
  assert.equal(cfg.domains[''].newAccounts,false);
  assert.equal(cfg.domains[''].consentMessages.autoAcceptOnTimeout,false);
  assert.match(cfg.settings.sessionKey,/^[0-9a-f]{64}$/);
  bootstrap.prepare(root);
  assert.equal(readFileSync(file,'utf8'),first);
  cfg.settings.portBind='0.0.0.0';writeFileSync(file,JSON.stringify(cfg));
  assert.throws(()=>bootstrap.prepare(root));
 }finally{rmSync(root,{recursive:true,force:true});}
});
