import assert from 'node:assert/strict';
import {createNavigation,views} from '../site/core/navigation.js';
let admin=false,refreshes=0;
const nodes=Object.fromEntries(views.map(v=>[v+'View',{}]));
const buttons=views.map(view=>({dataset:{view},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}}));
const nav=createNavigation({getElement:k=>nodes[k],getButtons:()=>buttons,isAdmin:()=>admin,onCRM:()=>refreshes++,onError:e=>{throw e}});
nav.applyRole();assert.deepEqual(buttons.filter(b=>!b.hidden).map(b=>b.dataset.view),['crm','connect']);assert.equal(nav.show('overview'),false);assert.equal(nav.show('connect'),true);assert.equal(nodes.connectView.hidden,false);assert.equal(nav.show('crm'),true);await Promise.resolve();assert.equal(refreshes,1);assert.equal(nodes.crmView.hidden,false);
admin=true;nav.applyRole();nav.bind();buttons.find(b=>b.dataset.view==='overview').onclick();assert.equal(nodes.overviewView.hidden,false);assert.equal(nodes.crmView.hidden,true);assert.equal(nav.show('invalid'),false);
console.log('navigation PASS');
