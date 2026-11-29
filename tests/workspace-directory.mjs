import assert from 'node:assert/strict';
import {createDirectory} from '../site/modules/workspace/index.js';
const d=createDirectory({loadMembers:async()=>[{user_id:'1',display_name:'A',active:true,email:'private'},{user_id:'2',display_name:'B',active:false}]});
assert.deepEqual(await d.refresh(),[{id:'1',name:'A'}]);const copy=d.list();copy[0].name='changed';assert.equal(d.list()[0].name,'A');d.reset();assert.deepEqual(d.list(),[]);
let resolve;const pending=createDirectory({loadMembers:()=>new Promise(r=>resolve=r)});const p=pending.refresh();pending.reset();resolve([{user_id:'1',display_name:'A',active:true}]);await p;assert.deepEqual(pending.list(),[]);
console.log('workspace directory PASS');
