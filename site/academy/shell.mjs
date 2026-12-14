/* KELO Academy · barra compartida para las páginas sueltas: ‹ Academia · dónde estás · Cursos ▾ (con lo siguiente).
 * Se carga con <script type="module" src="../shell.mjs" data-course="ID">. No hace nada dentro del iframe de la academia.
 * Todo con clases (la CSP de KELO Call no admite estilos en línea) y sin red: solo lee localStorage. */
import {COURSES,courseById,markVisit,progressOf,suggest} from './flow.mjs';

export function buildBar(id,storage,doc=document,baseUrl=import.meta.url){
  const here=courseById(id);
  const abs=c=>new URL(c.href,baseUrl).href;
  const bar=doc.createElement('nav');bar.className='ks-bar';bar.setAttribute('aria-label','Academia');
  const back=doc.createElement('a');back.className='ks-back';back.href=new URL('./index.html?view=discover',baseUrl).href;back.textContent='‹ Academia';
  const crumb=doc.createElement('span');crumb.className='ks-crumb';crumb.textContent=here?here.title:'KELO Academy';
  if(here)crumb.setAttribute('aria-current','page');
  const sw=doc.createElement('details');sw.className='ks-sw';
  const sum=doc.createElement('summary');sum.textContent='Cursos';sum.setAttribute('aria-label','Cambiar de curso');
  const list=doc.createElement('ul');list.className='ks-panel';
  const sug=suggest(storage,{exclude:id});
  const head=doc.createElement('li');const h=doc.createElement('h2');h.textContent='Ir a';head.append(h);list.append(head);
  for(const c of COURSES){
    const li=doc.createElement('li'),a=doc.createElement('a');a.className='ks-item';a.href=abs(c);
    if(c.id===id){a.classList.add('is-here');a.setAttribute('aria-current','page')}
    if(sug.next&&c.id===sug.next.id)a.classList.add('is-next');
    const t=doc.createElement('strong');t.textContent=c.title;
    const d=doc.createElement('span');d.textContent=progressOf(c.id,storage).detail||c.sub;
    a.append(t,d);li.append(a);list.append(li);
  }
  sw.append(sum,list);bar.append(back,crumb,sw);
  /* Intención → precarga ligera del siguiente curso (un solo documento, solo si el alumno abre el menú). */
  sw.addEventListener('toggle',()=>{
    if(!sw.open||!sug.next||sw.dataset.pf)return;sw.dataset.pf='1';
    const l=doc.createElement('link');l.rel='prefetch';l.href=abs(sug.next);doc.head.append(l);
  });
  doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&sw.open){sw.open=false;sum.focus()}});
  doc.addEventListener('click',e=>{if(sw.open&&!sw.contains(e.target))sw.open=false});
  return bar;
}
export function mountShell(){
  if(window.parent!==window||new URLSearchParams(location.search).get('embed')==='1')return null;
  const id=document.querySelector('script[data-course]')?.dataset.course||'';
  let storage;try{storage=localStorage}catch{storage={getItem(){return null},setItem(){throw Error()}}}
  if(id)markVisit(storage,id);
  const bar=buildBar(id,storage);
  document.documentElement.classList.add('ks-on');
  document.body.prepend(bar);
  return bar;
}
if(typeof document!=='undefined'&&document.body)mountShell();
