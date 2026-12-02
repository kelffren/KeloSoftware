import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import {startServer} from '../modules/virtual-office/server/index.mjs';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
const dataDir=await mkdtemp(tmpdir()+'/kelo-office-');
const tokens=[randomUUID(),randomUUID()];
const fixture=await startServer({port:0,staticDir:resolve('site/oficina'),dataDir,verifyStaff:async token=>tokens.includes(token)?{id:token}:null});
const origin='http://localhost:'+fixture.port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});

try {
 const offline=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await offline.newPage();
 const backend=[];
 page.on('request',r=>{if(/\/(api\/|config(?:\?|$)|health(?:\?|$))/.test(r.url()))backend.push(r.url());});
 page.on('websocket',s=>backend.push(s.url()));
 await page.goto(origin+'/?offline=1&play=1&room=bridge-test');
 await page.locator('.workspace').waitFor();
 await page.waitForTimeout(1500);
 assert.deepEqual(backend,[],'Offline must not contact backend');
 await page.goto(origin+'/?offline=1&home=1&play=1');
 await page.locator('.workspace').waitFor();
 assert.equal(new URL(page.url()).searchParams.get('room'),'kelo');
 assert.deepEqual(backend,[],'Offline home must not contact backend');
 await offline.close();
 assert.equal((await fetch(origin+'/api/workspaces')).status,403);
 const denied=await pageForDenied(browser,origin);
 assert.equal(denied,'login_required');
 const clients=await Promise.all([browser.newContext(),browser.newContext()]);
 await Promise.all(clients.map((c,i)=>c.addInitScript(t=>sessionStorage.setItem('kelo.office.access',t),tokens[i])));
 const pages=await Promise.all(clients.map(c=>c.newPage()));
 const welcomes=pages.map(p=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('No online welcome')),15000);
  p.on('websocket',ws=>ws.on('framereceived',frame=>{try{const msg=JSON.parse(String(frame.payload));if(msg.type==='welcome'){clearTimeout(timer);resolve(msg);}}catch{}}));
 }));
 await Promise.all(pages.map(p=>p.goto('http://localhost:'+fixture.port+'/?online=1&play=1')));
 const results=await Promise.all(welcomes);
 assert.notEqual(results[0].id,results[1].id);
 await Promise.all(clients.map(c=>c.close()));
 console.log('Offline isolation and two real browser WebSocket sessions passed');
} finally {await browser.close();await fixture.close();await rm(dataDir,{recursive:true,force:true});}

async function pageForDenied(browser,origin) {
 const page=await browser.newPage();
 await page.goto(origin+'/health');
 return page.evaluate(origin=>new Promise((resolve,reject)=>{
   const ws=new WebSocket(origin.replace(/^http/,'ws')+'/ws?room=bridge-test');
   const timeout=setTimeout(()=>reject(Error('Missing office response')),8000);
   ws.onopen=()=>ws.send(JSON.stringify({type:'join',name:'Test'}));
   ws.onmessage=e=>{clearTimeout(timeout);resolve(JSON.parse(e.data).code);ws.close()};
 }),origin);
}
