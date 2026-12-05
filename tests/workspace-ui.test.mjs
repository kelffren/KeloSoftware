import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNavigation,views} from '../site/core/navigation.js';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
function mock(){
 const els=new Map(),el=id=>{if(!els.has(id))els.set(id,{hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},getAttribute(k){return this.attrs[k]},closest(){return null}});return els.get(id)};
 const buttons=views.map(v=>Object.assign(el(v),{dataset:{view:v}}));
 let admin=true;
 const nav=createNavigation({getElement:el,getButtons:()=>buttons,isAdmin:()=>admin,onHome:()=>{},onCRM:()=>{},onConnect:()=>{},onAdmin:()=>{},onError:e=>{throw e}});
 nav.bind();
 return {el,buttons,nav,seller:()=>{admin=false;nav.applyRole()}};
}
test('all eight commercial views remain reachable with unchanged role boundaries',()=>{
 const {nav,el,seller,buttons}=mock();
 nav.applyRole();
 for(const name of views){assert.equal(nav.show(name),true);assert.equal(el(name+'View').hidden,false);assert.equal(el(name).getAttribute('aria-current'),'page');for(const other of views.filter(v=>v!==name))assert.equal(el(other+'View').hidden,true)}
 seller();
 for(const btn of buttons)assert.equal(btn.hidden,!['home','crm','connect'].includes(btn.dataset.view));
 assert.equal(el('workspaceMeet').hidden,true);
 assert.equal(nav.show('admin'),false);
 assert.equal(nav.show('crm'),true);
});
test('mobile menu opens and closes after a valid selection',()=>{
 const {nav,el}=mock();nav.applyRole();
 assert.equal(el('workspaceMenu').getAttribute('aria-expanded'),'false');
 el('workspaceMenu').onclick();
 assert.equal(el('workspaceMenu').getAttribute('aria-expanded'),'true');
 el('admin').onclick();
 assert.equal(el('workspaceMenu').getAttribute('aria-expanded'),'false');
 assert.equal(el('adminView').hidden,false);
});
test('markup keeps unique view anchors and all existing entry points',()=>{
 const h=read('site/index.html');
 for(const view of views){assert.equal((h.match(new RegExp('id="'+view+'View"','g'))||[]).length,1);assert.equal((h.match(new RegExp('data-view="'+view+'"','g'))||[]).length,1)}
 for(const id of ['workspaceMenu','workspaceMore','workspaceTools','openKeloAI','homeComputerPower','adminComputerPower','officeTestActions','communityBody','solicitudes-chat','requestRefresh','logout'])assert.equal((h.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert.match(h,/aria-controls="workspaceMore"/);
 assert.match(h,/oficina\/\?online=1/);
 assert.match(h,/oficina\/\?offline=1/);
 assert.match(read('site/app.js'),/\$\('workspaceTools'\)\.append\(meetButton\)/);
});
