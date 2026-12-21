import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {COURSES,courseById,markVisit,readFlow,progressOf,suggest,FLOW_KEY} from '../site/academy/flow.mjs';

const A=new URL('../site/academy/',import.meta.url);
const read=p=>readFileSync(new URL(p,A),'utf8');
const mem=(init={})=>{const m=new Map(Object.entries(init));return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),m}};

test('flujo: cada curso del registro tiene una entrada real y ids únicos', () => {
  assert.equal(new Set(COURSES.map(c=>c.id)).size,COURSES.length);
  const app=read('app.mjs');
  for(const c of COURSES){
    const [path,query='']=c.href.split('?');
    const file=path==='./index.html'||path===''?'index.html':path.replace('./','')+(path.endsWith('/')?'index.html':'');
    assert.ok(existsSync(new URL(file,A)),c.id+' → '+file);
    const view=new URLSearchParams(query).get('view');
    if(c.view){assert.equal(view,c.view,c.id);assert.ok(app.includes("id:'"+(c.view==='library'?'library':c.view)+"'"),'sección '+c.view)}
    assert.ok(c.title&&c.sub&&c.ico,c.id);
  }
});

test('flujo: abrir un curso lo recuerda y «sigue donde lo dejaste» lo devuelve', () => {
  const s=mem();
  assert.equal(readFlow(s).last,null);
  assert.equal(markVisit(s,'nope'),false);
  assert.ok(markVisit(s,'wordrush',10));
  assert.equal(readFlow(s).last,'wordrush');
  assert.equal(suggest(s).resume.id,'wordrush');
  assert.equal(suggest(s,{exclude:'wordrush'}).resume,null);
  assert.ok(JSON.parse(s.m.get(FLOW_KEY)).seen.wordrush===10);
});

test('flujo: el siguiente avanza por la ruta, salta lo ya empezado y nunca repite el actual', () => {
  const s=mem();
  markVisit(s,'ganar');
  assert.equal(suggest(s).next.id,'call');
  markVisit(s,'call');
  assert.equal(suggest(s).next.id,'lingo');
  s.setItem('kelo-word-rush',JSON.stringify({done:[1,2]}));
  markVisit(s,'lingo');
  assert.equal(suggest(s).next.id,'ciudadania','Word Rush ya empezado se salta');
  for(const c of COURSES)markVisit(s,c.id);
  for(const c of COURSES){markVisit(s,c.id);assert.notEqual(suggest(s).next.id,c.id)}
  assert.equal(suggest(mem()).next.id,'ganar','sin historial: empieza por la clase');
});

test('flujo: lee el progreso real de otros cursos sin escribir en sus claves', () => {
  const s=mem({'kelo-word-rush':JSON.stringify({done:new Array(72).fill(1)}),'kelo-citizenship-pages-v1':JSON.stringify({cards:{a:{},b:{}}}),'kelo-conversation-lab-v1':'[{"a":1}]','kelolingo-v3':JSON.stringify({lessonsDone:{x:1,y:1,z:1}})});
  assert.deepEqual(progressOf('wordrush',s),{started:true,percent:10,detail:'72 de 721 palabras'});
  assert.equal(progressOf('ciudadania',s).detail,'2 preguntas practicadas');
  assert.equal(progressOf('call',s).detail,'1 llamada');
  assert.equal(progressOf('lingo',s).detail,'3 lecciones hechas');
  assert.equal(progressOf('ganar',s,{ganar:{percent:40}}).detail,'40 % de la clase');
  const before=[...s.m.keys()];
  progressOf('tiktok',s);suggest(s);
  assert.deepEqual([...s.m.keys()],before);
  assert.equal(progressOf('wordrush',{getItem(){throw Error('privado')}}).started,false,'almacenamiento bloqueado no rompe');
  assert.equal(progressOf('wordrush',mem({'kelo-word-rush':'{roto'})).started,false,'dato corrupto no rompe');
});

test('páginas sueltas: comparten la barra ‹ Academia · curso · Cursos y quitan su botón de volver duplicado', () => {
  const pages={call:'conversation/index.html',ciudadania:'ciudadania/index.html',cinematic:'cinematic-english/index.html',biblioteca:'biblioteca/index.html'};
  for(const [id,file] of Object.entries(pages)){
    const html=read(file);
    assert.ok(html.includes('../shell.css'),file+' carga shell.css');
    assert.ok(html.includes('src="../shell.mjs" data-course="'+id+'"'),file+' monta la barra de '+id);
    assert.ok(courseById(id),id+' existe en el registro');
  }
  const css=read('shell.css');
  assert.ok(css.includes('.ks-on #back')&&css.includes('.ks-on nav .back'),'oculta los «volver» propios cuando hay barra');
  assert.ok(!css.includes('@view-transition'),'sin transición entre documentos (aborta con error en Chrome)');
});

test('barra compartida: ligera, sin estilos en línea (CSP de KELO Call) y sin red', () => {
  const js=read('shell.mjs');
  assert.ok(!/\.style\.|setAttribute\(['"]style|innerHTML|fetch\(|XMLHttpRequest/.test(js));
  assert.ok(/window\.parent!==window/.test(js),'no se duplica dentro del iframe de la academia');
  assert.ok(Buffer.byteLength(js)+Buffer.byteLength(read('shell.css'))+Buffer.byteLength(read('flow.mjs'))<14000,'barra + registro < 14 KB');
  const csp=read('conversation/index.html').match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(csp.includes("script-src 'self'")&&csp.includes("style-src 'self'")&&!csp.includes('unsafe-inline'));
});

test('inicio: «Tu ruta» y cambio de curso sin recargar (las vistas se abren dentro de la app)', () => {
  const app=read('app.mjs'),explore=read('explore.mjs');
  assert.ok(app.includes('function goCourse(c)')&&app.includes('if(c.view)return show(c.view)'));
  assert.ok(app.includes("import {markVisit} from './flow.mjs'")&&app.includes('visit(FLOW_OF[name])'));
  assert.ok(explore.includes("import {suggest} from './flow.mjs'")&&explore.includes("el('h2','Tu ruta')")&&explore.includes('onWords')&&explore.includes('onLingo'),'la home 1:1 muestra «Tu ruta» como mapa de nodos y abre Word Rush/KeloLingo como vistas internas');
  assert.ok(!explore.includes("'Muy pronto'")&&explore.includes("'./ciudadania/'")&&explore.includes("'./?view=call'")&&app.includes("mountGame('call','./conversation/?from=academy'"),'Ciudadanía y KELO Call ya no figuran como «muy pronto»');
});

test('peso: el inicio no descarga la clase de 30 días hasta que se entra al curso', () => {
  const heavy=['ganar-mas-ui.mjs','ganar-mas-player.mjs','ganar-mas-cine.mjs','ganar-mas-explica.mjs','ganar-mas-voz.mjs'];
  const seen=new Set();
  const walk=file=>{
    if(seen.has(file))return;seen.add(file);
    const src=read(file);
    for(const m of src.matchAll(/^import[^'"]*from\s+['"](\.\/[^'"?]+)(?:\?[^'"]*)?['"]/gm))if(m[1].endsWith('.mjs'))walk(m[1].slice(2));
  };
  walk('app.mjs');
  for(const f of heavy)assert.ok(!seen.has(f),f+' no debe cargarse al abrir la academia');
  const app=read('app.mjs');
  assert.ok(app.includes("import('./ganar-mas-ui.mjs")&&app.includes("import('./ganar-mas-player.mjs"),'se cargan al entrar al curso');
  assert.ok(app.includes('gmTok++'),'salir antes de que cargue cancela el montaje tardío');
});
