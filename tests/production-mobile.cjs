// Run with Playwright and a local server exposing site/ under /KeloSoftware/.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:8091/KeloSoftware/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 p.setDefaultTimeout(5000);
 await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 const go=async view=>{await p.goto(base+'academy/?view='+view);await p.locator('#nav button').first().waitFor({state:'attached'})};
 const click=text=>p.getByText(text,{exact:true}).first().click();
 for(let i=0;i<10;i++){
  await go('timerush');
  await p.frameLocator('iframe').locator('.tr-back').click();
  await p.locator('h1').filter({hasText:'Academia'}).first().waitFor();
  assert.equal(p.frames().length,1);
  assert.equal(await p.locator('#nav').count(),1);
 }
 console.log('PASS Time Rush x10');
 // Keep the first module pending until after the return tap.
 let release;
 const pending=new Promise(resolve=>{release=resolve});
 await p.route('**/time-rush/game.mjs*',async r=>{await pending;await r.continue()},{times:1});
 await go('wordrush');
 for(let i=0;i<10;i++){
  await p.locator('[data-knw-item=wordrush]').press('ArrowLeft');
  await p.frameLocator('iframe').locator('.tr-back').click();
  release();
  await p.locator('iframe[title=WordRush]').waitFor();
  assert.equal(p.frames().length,2);
  assert.equal(new URL(p.url()).searchParams.get('view'),'wordrush');
 }
 console.log('PASS WordRush → Time Rush → WordRush x10');
 await go('discover');
 const enrollment=()=>p.evaluate(()=>localStorage.getItem('kelo-mis-cursos-v1'));
 await click('Entrar a clase');
 await p.locator('.gm-close').click();
 assert.equal(await enrollment(),null);
 await click('Entrar a clase');
 await click('Empezar gratis');
 assert.deepEqual(JSON.parse(await enrollment()).items.map(e=>e.source),['free']);
 console.log('PASS close + free');
 await go('library');
 const samples=new Set();
 for(const [id,slug] of [['codigo','el-codigo-del-ingles'],['mapa','el-mapa-completo'],['escucha','el-secreto-del-ingles-rapido']]){
  await p.locator('button:has(img[src*="portada-'+id+'"])').click();
  const frame=p.frameLocator('iframe');
  await frame.locator('[data-tab="'+id+'"][aria-selected=true]').waitFor();
  samples.add(await frame.locator('#sample .card').first().innerText());
  assert.equal(await frame.locator('#sample a').getAttribute('href'),'../../kelobiblioteca/?libro='+slug+'#leadForm');
  await p.locator('.back-btn').click();
 }
 assert.equal(samples.size,3);
 console.log('PASS three samples');
 await go('courses');
 const search=p.getByLabel('Buscar cursos');
 await search.fill('atención');
 await click('Inglés para atención al cliente');
 await click('Añadir gratis a Mis cursos');
 await p.locator('.back-btn').click();
 assert.equal(await search.inputValue(),'atención');
 await go('mycourses');
 await p.getByLabel('Buscar en mis cursos').fill('atención');
 await p.locator('.mc-actions .primary').last().click();
 await click('Continuar');
 await p.locator('.back-btn').first().click();
 await p.locator('.back-btn').first().click();
 assert.equal(await p.getByLabel('Buscar en mis cursos').inputValue(),'atención');
 await go('mine');
 await click('Inglés para atención al cliente');
 await p.locator('.back-btn').click();
 await p.locator('h1').filter({hasText:'Mi aprendizaje'}).waitFor();
 console.log('PASS catalog + my courses + learning');
 const counts=await p.evaluate(async()=>{
  const {wireActions}=await import('../dashboard/dashboard.js');
  const doc=new DOMParser().parseFromString(await (await fetch('../')).text(),'text/html');
  const target=document.createElement('button');target.dataset.view='connect';document.body.prepend(target);
  let n=0;target.onclick=()=>n++;
  const root=doc.querySelector('.kdash');
  wireActions(root,false);
  return [...root.querySelectorAll('[data-act=equipo]')].map(b=>{b.click();return n});
 });
 assert.deepEqual(counts,[1,2]);
 console.log('PASS Equipo x2 (isolated)');
 for(const [id,slug,title] of [['codigo','el-codigo-del-ingles','El Código'],['mapa','el-mapa-completo','El Mapa'],['escucha','el-secreto-del-ingles-rapido','El Secreto']]){
  await p.goto(base+'academy/biblioteca/?libro='+id);
  await p.reload();
  await p.locator('#sample a').click();
  assert.equal(p.url(),base+'kelobiblioteca/?libro='+slug+'#leadForm');
  await p.locator('#leadForm h2').filter({hasText:title}).waitFor();
  await p.goBack();
  await p.locator('[data-tab="'+id+'"][aria-selected=true]').waitFor();
 }
 console.log('PASS reload + lead forms + back');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
