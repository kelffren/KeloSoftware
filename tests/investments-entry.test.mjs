import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('investment entry preserved in navigation and home',()=>{
 const h=read('site/index.html');
 assert.equal((h.match(/href="\.\/investments\/"/g)||[]).length,2);
 const panel=read('site/investments/index.html');
 for(const id of ['vinForm','vin','vinResult','calc','result'])assert.match(panel,new RegExp('id="'+id+'"'));
 assert.match(panel,/src="panel.js"/);
});
