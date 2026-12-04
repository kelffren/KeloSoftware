import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nativeDesktopURL} from '../site/core/native-desktop.js';
test('HTTPS only, no credentials, no injected query or path',()=>{
  for(const url of ['http://example.com','javascript:alert(1)','https://user:pass@example.com','https://example.com/?token=x','https://example.com/#x','https://example.com/other'])assert.throws(()=>nativeDesktopURL(url));
  assert.equal(nativeDesktopURL('https://mesh.example'),'https://mesh.example/');
  const u=new URL(nativeDesktopURL('https://mesh.example','My PC & role=admin'));
  assert.equal(u.searchParams.get('gotodevicename'),'My PC & role=admin');
  assert.equal(u.searchParams.get('viewmode'),'11');
  assert.equal(u.searchParams.has('role'),false);
});
test('private default, explicit consent, no auto approval',()=>{
  const config=JSON.parse(readFileSync(new URL('../modules/native-desktop/config.example.json',import.meta.url)));
  const d=config.domains[''];assert.equal(d.newAccounts,false);assert.equal(d.guestDeviceSharing,false);
  for(const flag of ['desktopprompt','terminalprompt','fileprompt','desktopnotify','terminalnotify','filenotify','desktopprivacybar'])assert.equal(d.userConsentFlags[flag],true);
  assert.equal(d.consentMessages.autoAcceptOnTimeout,false);
  const compose=readFileSync(new URL('../modules/native-desktop/compose.yaml',import.meta.url),'utf8');
  assert.match(compose,/KELO_MESH_BIND:-127\.0\.0\.1/);assert.match(compose,/meshcentral:1\.3\.2/);
});
