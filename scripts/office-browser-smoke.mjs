import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try {
 const offline=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await offline.newPage();
 const backend=[];
 page.on('request',r=>{if(/\/(api\/|config(?:\?|$)|health(?:\?|$))/.test(r.url()))backend.push(r.url());});
 page.on('websocket',s=>backend.push(s.url()));
 await page.goto('http://localhost:3001/?offline=1&play=1&room=bridge-test');
 await page.locator('.workspace').waitFor();
 await page.waitForTimeout(1500);
 assert.deepEqual(backend,[],'Offline must not contact backend');
 await offline.close();
 const clients=await Promise.all([browser.newContext(),browser.newContext()]);
 const pages=await Promise.all(clients.map(c=>c.newPage()));
 const welcomes=pages.map(p=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('No online welcome')),15000);
  p.on('websocket',ws=>ws.on('framereceived',frame=>{try{const msg=JSON.parse(String(frame.payload));if(msg.type==='welcome'){clearTimeout(timer);resolve(msg);}}catch{}}));
 }));
 await Promise.all(pages.map(p=>p.goto('http://localhost:3001/?online=1&play=1&room=bridge-test')));
 const results=await Promise.all(welcomes);
 assert.notEqual(results[0].id,results[1].id);
 await Promise.all(clients.map(c=>c.close()));
 console.log('Offline isolation and two real browser WebSocket sessions passed');
} finally {await browser.close();}
