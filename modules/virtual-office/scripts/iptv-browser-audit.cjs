const { chromium } = require('playwright');
const fs = require('node:fs');
(async()=>{
 const rows=JSON.parse(fs.readFileSync('iptv-report.json'));
 const browser=await chromium.launch({headless:true});
 try {
 for(const row of rows.filter(r=>r.passed)){
  const page=await browser.newPage();
  try {
   await page.route('https://kelo-audit.invalid/',r=>r.fulfill({contentType:'text/html',body:'<video muted playsinline></video>'}));
   await page.goto('https://kelo-audit.invalid/');
   await page.addScriptTag({path:require.resolve('hls.js/dist/hls.min.js')});
   row.browser=await page.evaluate(async url=>{
    const v=document.querySelector('video'); const h=new Hls(); let stalls=0, fatal=false;
    const start=performance.now();
    h.on(Hls.Events.ERROR,(_,d)=>{if(d.fatal)fatal=true});
    h.attachMedia(v); h.loadSource(url);
    const started=await Promise.race([new Promise(resolve=>v.addEventListener('playing',()=>resolve(true),{once:true})),new Promise(resolve=>setTimeout(()=>resolve(false),3000))].map((p,i)=>{if(i===0)v.play().catch(()=>{});return p}));
    const startup=(performance.now()-start)/1000;
    if(!started){h.destroy();return {passed:false,startup};}
    v.addEventListener('waiting',()=>stalls++); v.addEventListener('stalled',()=>stalls++);
    const before=v.currentTime;
    await new Promise(r=>setTimeout(r,60000));
    const played=v.currentTime-before;
    const result={startup,stalls,played,fatal,passed:startup<=3&&stalls===0&&!fatal&&played>=59&&v.videoHeight>=720};
    h.destroy();return result;
   },row.url);
  } catch(e){row.browser={passed:false,error:String(e)}} finally{await page.close()}
 }
 }finally{await browser.close()}
 fs.writeFileSync('iptv-report.json',JSON.stringify(rows,null,2));
 fs.writeFileSync('iptv-verified.json',JSON.stringify(rows.filter(r=>r.passed&&r.browser?.passed),null,2));
 console.log(JSON.stringify(rows,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
