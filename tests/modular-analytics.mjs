import assert from 'node:assert/strict';
import {adminMetrics,drawAnalytics} from '../site/modules/analytics/index.js';
const nodes=Object.fromEntries(['mTeam','mAssigned','mUnassigned','analyticsCharts'].map(k=>[k,{}]));
const ctx={$:k=>nodes[k],admin:()=>true,teamRows:[{active:true}],assignmentRows:[{account:'a',peer:'p'}],account:'a',messages:[{peer:'p',direction:'in',ts:Date.now()},{peer:'q',direction:'out',ts:Date.now()}]};
adminMetrics(ctx);assert.equal(nodes.mTeam.textContent,1);assert.equal(nodes.mAssigned.textContent,1);assert.equal(nodes.mUnassigned.textContent,1);
drawAnalytics(ctx);assert.match(nodes.analyticsCharts.innerHTML,/50%/);
const before=nodes.analyticsCharts.innerHTML;drawAnalytics({...ctx,admin:()=>false});assert.equal(nodes.analyticsCharts.innerHTML,before);
console.log('analytics smoke PASS');
