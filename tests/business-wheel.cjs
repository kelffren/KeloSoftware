const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const page=await b.newPage({viewport:{width:Number(process.env.WIDTH||390),height:844}});
 const base=process.env.KELO_BASE||'http://127.0.0.1:8092/KeloSoftware/';
 page.setDefaultTimeout(5000);
 page.on('pageerror',e=>console.error(e.message));
 await page.route('**/*',async r=>{
  if(!r.request().url().startsWith(base))return r.abort();
  if(r.request().url()!==base)return r.continue();
  const res=await r.fetch();
  await r.fulfill({response:res,body:(await res.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')});
 });
 await page.goto(base);
 await page.evaluate(async()=>{
  const {createNavigation}=await import('./core/navigation.js');
  const el=id=>document.getElementById(id);
  el('welcome').hidden=true;el('workspace').hidden=false;
  window.admin=true;
  const nav=window.testNav=createNavigation({getElement:el,getButtons:()=>document.querySelectorAll('[data-view]'),isAdmin:()=>window.admin});
  nav.applyRole();nav.bind();nav.show('home');
  await import('./bos-dock.mjs');
 });
 const dock=page.locator('nav.bos-dock');
 const check=async id=>{
  await dock.locator('[data-knw-item="'+id+'"].is-center').waitFor();
  await dock.locator('.bos-dots i.active[data-id="'+id+'"]').waitFor({state:'attached'});
  await page.waitForTimeout(400);
 };
 const tap=async id=>{await dock.locator('[data-knw-item="'+id+'"]').click();await check(id)};
 await check('home');
 assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.bos-dock [data-knw-item]')].filter(e=>getComputedStyle(e).opacity!=='0').length),5); // los 5 destinos visibles
 assert.equal(await page.locator('#kdNav').isVisible(),false);
 if(process.env.SHOTS)await page.screenshot({path:'/tmp/business-home.png'});
 const rect=await dock.boundingBox();
 const x=rect.x+rect.width/2,y=rect.y+30;
 await page.mouse.move(x,y);await page.mouse.down();
 await page.mouse.move(x-80,y,{steps:12});await page.mouse.up(); // 80px = una sección (slot 74px, 5 visibles)
 await check('inbox');await tap('crm');
 assert.equal(await page.locator('#crmView').isVisible(),true);
 await page.mouse.move(2,2);
 if(process.env.SHOTS)await dock.screenshot({path:'/tmp/business-wheel.png'});
 await tap('connect');await tap('workspaceMenu');
 assert.equal(await page.locator('#workspaceMenu').getAttribute('aria-expanded'),'true');
 await page.keyboard.press('Escape');await check('connect');
 await page.evaluate(()=>{window.admin=false;window.testNav.applyRole();window.testNav.show('home')});
 await check('home');
 assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.bos-dock [data-knw-item]')].filter(e=>getComputedStyle(e).opacity!=='0').length),5); // los 5 destinos visibles
 assert.equal(await dock.locator('[data-knw-item=inbox]').count(),0);
 console.log('PASS Business wheel');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
