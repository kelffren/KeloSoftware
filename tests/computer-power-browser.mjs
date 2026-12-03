// Run with Playwright installed: node tests/computer-power-browser.mjs
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const {chromium}=await import(process.env.KELO_PLAYWRIGHT||'playwright');
const root=path.resolve('site');
const server=createServer(async(req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html')));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
  try{res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file))}catch{res.writeHead(404).end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch(process.env.KELO_CHROME?{executablePath:process.env.KELO_CHROME}:{});
try{
  for(const width of [390,1280]){
    const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
    const page=await context.newPage(),errors=[];let role='kelo_admin',connected=false;const sent=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('https://**/*',route=>{
      const url=route.request().url();
      let json=[];
      if(url.includes('/computer-api/status'))json={configured:connected,online:connected,lastSeen:connected?new Date().toISOString():null,lastCommand:null};
      if(url.includes('/computer-api/commands')){const body=route.request().postDataJSON();sent.push(body);json={...body,status:'pending',createdAt:Date.now()}}
      if(url.includes('grant_type'))json={user:{id:'qa-user',app_metadata:{[role]:true}},access_token:'qa',refresh_token:'qa',expires_at:4000000000};
      if(url.includes('kelo_home'))json={team:[],activity:[],requests:0,candidate:null};
      return route.fulfill({json});
    });
    const login=async()=>{await page.locator('#email').fill('qa');await page.locator('#key').fill('test-only');await page.locator('#login button').click();await page.locator('#workspace').waitFor({state:'visible'})};
    await page.goto(`http://127.0.0.1:${server.address().port}`);
    await login();
    const card=page.locator('#homeComputerPower');
    await card.getByText('Pendiente de conexión',{exact:true}).waitFor();
    assert.equal(await card.getByRole('button',{name:'Encender',exact:true}).isDisabled(),true);
    assert.equal(await card.getByRole('button',{name:'Apagar',exact:true}).isDisabled(),true);
    await card.getByRole('button',{name:'Probar botones en demo'}).click();
    await card.getByRole('button',{name:'Encender',exact:true}).click();
    await card.getByText('Encendida · Simulación',{exact:true}).waitFor();
    await card.getByRole('button',{name:'Apagar',exact:true}).click();
    await card.getByRole('button',{name:'Cancelar',exact:true}).click();
    await card.getByText('Encendida · Simulación',{exact:true}).waitFor();
    await card.getByRole('button',{name:'Apagar',exact:true}).click();
    await card.getByRole('button',{name:'Confirmar apagado de prueba'}).click();
    await card.getByText('Apagada · Simulación',{exact:true}).waitFor();
    await card.getByRole('button',{name:'Salir de la demo',exact:true}).click();
    connected=true;
    await card.getByRole('button',{name:'Actualizar conexión'}).click();
    await card.getByText('Tu computadora está encendida y conectada.',{exact:true}).waitFor();
    await card.getByRole('button',{name:'Apagar',exact:true}).click();
    await card.getByRole('button',{name:'Cancelar',exact:true}).click();
    assert.equal(sent.length,0,'cancel sends no power command');
    await card.getByRole('button',{name:'Apagar',exact:true}).click();
    await card.getByRole('button',{name:'Sí, apagar mi computadora',exact:true}).click();
    await card.getByText('Orden enviada. Esperando respuesta del equipo.',{exact:true}).waitFor();
    assert.equal(sent.length,1);assert.equal(sent[0].action,'shutdown');assert.equal(sent[0].confirmed,true);
    assert.equal(await card.getByRole('button',{name:'Apagar',exact:true}).isDisabled(),true);
    connected=false;
    await page.locator('[data-view="admin"]').click();
    await page.locator('#adminComputerPower').getByText('Pendiente de conexión',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'no horizontal overflow');
    await page.evaluate(()=>window.scrollTo(0,0));
    if(process.env.KELO_SCREENSHOT)await page.screenshot({path:process.env.KELO_SCREENSHOT.replace('.png',`-${width}.png`),fullPage:false});
    await page.locator('#logout').click();role='kelo_seller';await login();
    assert.equal(await card.isVisible(),false,'seller has no computer panel');
    assert.equal(await page.locator('#adminComputerPower').isVisible(),false);
    await page.locator('#logout').click();
    await page.goto(`http://127.0.0.1:${server.address().port}/#demo`);
    await page.reload();
    const practice=page.locator('#practiceDialog');
    await practice.getByRole('button',{name:'Administrador',exact:true}).click();
    await practice.getByRole('button',{name:'Encender',exact:true}).click();
    await practice.getByText('Encendida · Simulación',{exact:true}).waitFor();
    await practice.getByRole('button',{name:'Vendedor',exact:true}).click();
    assert.equal(await practice.locator('.computer-power').count(),0);
    assert.deepEqual(errors,[]);
    await context.close();
    console.log(`computer power ${width}px: admin, seller, confirmation, demo, logout PASS`);
  }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
