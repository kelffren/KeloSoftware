import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('clear shortcuts and panel are available without opening a buyer',()=>{
 const html=file('site/index.html');
 for(const id of ['homeReserve','homeAlerts','crmReserve','crmAgenda','crmAlerts','notificationEnable','notificationStatus','notificationClose','notificationTeam']){
   assert.equal(html.split('id="'+id+'"').length,2,id);
 }
 assert.match(html,/id="notificationPanel"[^>]+aria-labelledby="notificationTitle"/);
 assert.match(file('site/core/home-screen.js'),/\['homeBell','homeAlerts','crmAlerts'\]/);
});
test('reservation shortcut filters editable clients and reuses atomic RPC',()=>{
 const source=file('site/commercial.js');
 assert.match(source,/filter.value==='reserve' \? o.can_edit/);
 assert.match(source,/open\(o.id,filter.value==='reserve'\)/);
 assert.match(source,/rpc\('reserve'/);
 assert.match(source,/card.querySelector\('h2'\).after\(reservePanel\)/);
});
test('notification gesture uses real enrolment and does not claim phone delivery',()=>{
 const code=file('site/app.js');
 assert.match(code,/notificationEnable'\).onclick=async/);
 assert.match(code,/await enableMobile\(/);
 assert.match(code,/action:'test',endpoint/);
 assert.match(code,/Prueba aceptada por el servicio push. Comprueba tu celular/);
});
