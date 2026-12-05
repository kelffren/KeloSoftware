import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type PointerEvent } from 'react';
import { shownSize } from './windowBar';
import { LAYER_CEIL, LAYER_FLOOR } from './windowLayer';
import { playMotion } from '../../../packages/kelo-motion/src/index.js';
let topLayer = 2000;
let bottomLayer = 1999; // explicit "send behind" goes below every other window, never under LAYER_FLOOR
let activeWindow='';
const windowRects=new Map<string,Geometry>();
type DockEntry={id:string;title:string;min:boolean;restore:()=>void;toggle:()=>void;close:()=>void;arrange:(g:Geometry)=>void};
let entries:DockEntry[]=[];
const listeners=new Set<()=>void>();
function publish(next:DockEntry[]){entries=next;listeners.forEach(fn=>fn());}
function subscribe(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};}
const snapshot=()=>entries;
export function SmartDock(){
 const apps=useSyncExternalStore(subscribe,snapshot,snapshot);
 const [overview,setOverview]=useState(false);
 function tile(){const n=apps.length,W=window.innerWidth,H=Math.max(160,window.innerHeight-76);const cols=Math.max(1,Math.min(Math.ceil(Math.sqrt(n*W/H)),Math.floor(W/248)||1));const rows=Math.ceil(n/cols);if(H/rows<168){setOverview(true);return;}const w=W/cols,h=H/rows;apps.forEach((app,i)=>app.arrange({x:(i%cols)*w+4,y:Math.floor(i/cols)*h+4,w:w-8,h:h-8}));setOverview(false);}
 if(!apps.length)return null;
 return <>{overview&&<aside aria-label="Vista multitarea" style={{position:'fixed',bottom:76,left:'50%',transform:'translateX(-50%)',width:'min(90vw,420px)',maxHeight:'65dvh',overflow:'auto',padding:12,background:'#17212e',borderRadius:18,zIndex:2147483000,display:'grid',gap:8}}>{apps.map(app=><button key={app.id} onClick={()=>{app.restore();setOverview(false);}} style={{minHeight:52,textAlign:'left',padding:12,borderRadius:12}}>{app.title} · {app.min?'Minimizada':'Abierta'}</button>)}</aside>}<nav aria-label="Aplicaciones abiertas" style={{position:'fixed',bottom:'calc(8px + env(safe-area-inset-bottom))',left:'50%',transform:'translateX(-50%)',maxWidth:'90vw',display:'flex',gap:6,overflowX:'auto',padding:6,background:'#17212eeb',border:'1px solid #64748b',borderRadius:14,zIndex:2147483000}}><button type="button" aria-label="Organizar ventanas" onClick={tile} style={{minWidth:44,minHeight:44}}>▦</button><button type="button" aria-label="Ver aplicaciones abiertas" aria-expanded={overview} onClick={()=>setOverview(v=>!v)} style={{minWidth:44,minHeight:44}}>▤</button>{apps.map(app=><button key={app.id} type="button" aria-label={(app.min?'Restaurar ':'Minimizar ')+app.title} aria-pressed={!app.min} onClick={app.toggle} style={{whiteSpace:'nowrap',minHeight:44,padding:'4px 12px',borderRadius:12,opacity:app.min ? 0.7 : 1}}>{app.min?'○':'●'} {app.title}</button>)}</nav></>;
}

type Geometry = { x:number; y:number; w:number; h:number };
function magnet(g:Geometry,id:string,settle=false):Geometry {
 const gap=8, range=24, right=window.innerWidth-g.w-gap, bottom=window.innerHeight-g.h-64;
 const pull=(v:number,anchors:number[])=>{const a=anchors.reduce((best,n)=>Math.abs(n-v)<Math.abs(best-v)?n:best);const d=a-v;return Math.abs(d)<range?(settle?a:v+d*(1-Math.abs(d)/range)):v;};
 const xs=[gap,Math.max(gap,right),(window.innerWidth-g.w)/2],ys=[gap,Math.max(gap,bottom),(window.innerHeight-g.h)/2];
 for(const [other,r] of windowRects){if(other===id)continue;
 if(g.y<r.y+r.h+range&&g.y+g.h>r.y-range)xs.push(r.x,r.x+r.w+gap,r.x-g.w-gap,r.x+r.w-g.w,r.x+(r.w-g.w)/2);
 if(g.x<r.x+r.w+range&&g.x+g.w>r.x-range)ys.push(r.y,r.y+r.h+gap,r.y-g.h-gap,r.y+r.h-g.h,r.y+(r.h-g.h)/2);
 }
 return clamp({...g,x:pull(g.x,xs),y:pull(g.y,ys)});
}
function clamp(g:Geometry):Geometry {
 const w=Math.min(Math.max(160,g.w),window.innerWidth), h=Math.min(Math.max(112,g.h),window.innerHeight);
 return {w,h,x:Math.max(0,Math.min(g.x,window.innerWidth-w)),y:Math.max(0,Math.min(g.y,window.innerHeight-h))};
}
export function FloatingWindow({id,title,children,onClose,glass=false,minimizedBar=false,labels,onMinimizeChange}:{id:string;title:string;children:ReactNode;onClose:()=>void;glass?:boolean;minimizedBar?:boolean;labels?:{minimize?:string;restore?:string};onMinimizeChange?:(min:boolean)=>void}) {
 const key='kelo.window.'+id+(id==='phone'?'.v2':'');
 const [g,setG]=useState<Geometry>(()=>{try {const v=JSON.parse(localStorage.getItem(key)||'null');if(v&&['x','y','w','h'].every(k=>Number.isFinite(v[k])))return clamp(v);}catch{} return clamp(id==='phone'?{x:Math.max(0,window.innerWidth-350),y:24,w:330,h:Math.min(680,window.innerHeight-32)}:{x:20,y:72,w:560,h:440});});
 const [z,setZ]=useState(()=>++topLayer), [min,setMin]=useState(false), [max,setMax]=useState(false), [clear,setClear]=useState(glass);
 const bar=minimizedBar&&min, shown=shownSize(g,bar);
 const minCb=useRef(onMinimizeChange);minCb.current=onMinimizeChange;
 useEffect(()=>{minCb.current?.(min);},[min]);
 useEffect(()=>{if(min||max)windowRects.delete(id);else windowRects.set(id,g);return()=>{windowRects.delete(id);};},[id,g,min,max]);
 const closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{const entry:DockEntry={id,title,min,restore:()=>{activeWindow=id;setMin(false);setZ(++topLayer);},toggle:()=>{setMin(!min);if(min)setZ(++topLayer);},close:()=>closeRef.current(),arrange:(rect)=>{setMax(false);setMin(false);setG(clamp(rect));}};publish([...entries.filter(e=>e.id!==id),entry]);return()=>publish(entries.filter(e=>e.id!==id));},[id,title,min]);
 const surface=useRef<HTMLElement>(null);
 const drag=useRef<{g:Geometry;x:number;y:number;resize:boolean;pointer:number;active:boolean;next:Geometry}|null>(null);
 const touches=useRef(new Map<number,{x:number;y:number}>());
 const pinch=useRef<{base:Geometry;distance:number;cx:number;cy:number;next:Geometry}|null>(null);
 const [pinching,setPinching]=useState(false);
 const frame=useRef(0);
 const velocity=useRef({x:0,y:0,t:0,vx:0,vy:0});
 const guideX=useRef<HTMLDivElement>(null),guideY=useRef<HTMLDivElement>(null);
 function hideGuides(){if(guideX.current)guideX.current.style.display='none';if(guideY.current)guideY.current.style.display='none';}
 const animation=useRef<Animation|null>(null);
 useEffect(()=>()=>animation.current?.cancel(),[]);
 useEffect(()=>{const opening=playMotion(surface.current,'pop-in');return()=>opening?.cancel();},[]); // entrance animation, skipped with reduced motion
 const hold=useRef<number>(0);
 const suppressClick=useRef(false);
 const [organizing,setOrganizing]=useState(false);
 useEffect(()=>()=>window.clearTimeout(hold.current),[]);
 useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(g));}catch{}},[key,g]);
 useEffect(()=>{const fit=()=>setG(clamp);window.addEventListener('resize',fit);return()=>window.removeEventListener('resize',fit);},[]);
 useEffect(()=>{
  const onCmd=(event:Event)=>{
   const detail=(event as CustomEvent<{id?:string;action?:string}>).detail;
   if(!detail||detail.id!==id)return;
   if(detail.action==='front'){activeWindow=id;topLayer=Math.min(topLayer+1,LAYER_CEIL);setZ(topLayer);}
   if(detail.action==='back'){bottomLayer=Math.max(LAYER_FLOOR,bottomLayer-1);setZ(bottomLayer);}
   if(detail.action==='full'){setMin(false);setMax(true);}
   if(detail.action==='window'){setMax(false);setMin(false);}
   if(detail.action==='mini'){setMax(false);setMin(false);setClear(true);setG(clamp({x:12,y:Math.max(48,window.innerHeight-230),w:280,h:210}));}
   if(detail.action==='glass')setClear(value=>!value);
   if(detail.action==='glass-on')setClear(true);
  };
  window.addEventListener('kelo-window',onCmd);
  return()=>window.removeEventListener('kelo-window',onCmd);
 },[id]);
 function start(e:PointerEvent<HTMLElement>,resize=false){
 animation.current?.cancel();activeWindow=id;setZ(++topLayer);
 if(max||e.button!==0)return;
 const target=e.target as HTMLElement;
 if(!drag.current&&!pinch.current)suppressClick.current=false;
 if(e.pointerType==='touch'){
 if(target.closest('iframe,canvas,[data-no-drag]'))return;
 touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(touches.current.size===2&&!pinch.current&&!bar){
 const [a,b]=Array.from(touches.current.values());
 const base=drag.current?.next??g;
 pinch.current={base,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,next:base};
 drag.current=null;hideGuides();window.clearTimeout(hold.current);cancelAnimationFrame(frame.current);frame.current=0;
 suppressClick.current=true;setPinching(true);surface.current?.setAttribute("data-dragging","1");setOrganizing(false);
 for(const pointer of touches.current.keys())surface.current?.setPointerCapture(pointer);
 e.preventDefault();return;
 }
 if(touches.current.size>2||pinch.current){touches.current.delete(e.pointerId);return;}
 }
 if(drag.current)return;
 suppressClick.current=false;
 if(!resize&&!organizing&&target.closest('button,a,input,textarea,select,video,audio,iframe,canvas,[contenteditable],[role="slider"],[data-no-drag]'))return;
 surface.current?.setPointerCapture(e.pointerId);
 velocity.current={x:e.clientX,y:e.clientY,t:performance.now(),vx:0,vy:0};
 drag.current={g,x:e.clientX,y:e.clientY,resize,pointer:e.pointerId,active:false,next:g};
 if(!resize){hold.current=window.setTimeout(()=>{if(!drag.current||drag.current.active)return;setOrganizing(true);suppressClick.current=true;surface.current?.setAttribute('data-dragging','1');surface.current?.setPointerCapture(e.pointerId);},350);}
 }
 function move(e:PointerEvent<HTMLElement>){
 if(touches.current.has(e.pointerId))touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
 const p=pinch.current;
 if(p){
 e.preventDefault();e.stopPropagation();
 const [a,b]=Array.from(touches.current.values());if(!a||!b)return;
 const scale=Math.hypot(a.x-b.x,a.y-b.y)/p.distance;
 const w=Math.min(window.innerWidth,Math.max(160,p.base.w*scale)),h=Math.min(window.innerHeight,Math.max(112,p.base.h*scale));
 p.next=clamp({w,h,x:p.base.x+(a.x+b.x)/2-p.cx+(p.base.w-w)/2,y:p.base.y+(a.y+b.y)/2-p.cy+(p.base.h-h)/2});
 if(!frame.current)frame.current=requestAnimationFrame(()=>{frame.current=0;const v=pinch.current,el=surface.current;if(!v||!el)return;el.style.width=v.next.w+'px';el.style.height=v.next.h+'px';el.style.transform='translate3d('+(v.next.x-g.x)+'px,'+(v.next.y-g.y)+'px,0)';});
 return;
 }
 const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
 const dx=e.clientX-d.x,dy=e.clientY-d.y;
 const now=performance.now(),v=velocity.current,dt=Math.max(1,now-v.t);velocity.current={x:e.clientX,y:e.clientY,t:now,vx:dt>100?0:.5*v.vx+.5*(e.clientX-v.x)/dt,vy:dt>100?0:.5*v.vy+.5*(e.clientY-v.y)/dt};
 if(!d.active){if(Math.hypot(dx,dy)<6)return;d.active=true;window.clearTimeout(hold.current);suppressClick.current=true;surface.current?.setAttribute('data-dragging','1');surface.current?.setPointerCapture(e.pointerId);}
 e.preventDefault();e.stopPropagation();
 const raw={...d.g,x:d.g.x+dx,y:d.g.y+dy};
 d.next=d.resize?clamp({...d.g,w:d.g.w+dx,h:d.g.h+dy}):magnet({...d.g,x:d.g.x+dx,y:d.g.y+dy},id);
 if(!d.resize){const snap=magnet(raw,id,true);if(guideX.current){guideX.current.style.display=Math.abs(snap.x-raw.x)>1&&Math.abs(snap.x-raw.x)<24?'block':'none';guideX.current.style.left=snap.x+'px';}if(guideY.current){guideY.current.style.display=Math.abs(snap.y-raw.y)>1&&Math.abs(snap.y-raw.y)<24?'block':'none';guideY.current.style.top=snap.y+'px';}}
 if(!frame.current)frame.current=requestAnimationFrame(()=>{frame.current=0;const v=drag.current,el=surface.current;if(!v||!el)return;if(v.resize){el.style.width=v.next.w+'px';el.style.height=v.next.h+'px';}else el.style.transform='translate3d('+(v.next.x-v.g.x)+'px,'+(v.next.y-v.g.y)+'px,0)';});
 }
 function end(e:PointerEvent<HTMLElement>){
 hideGuides();surface.current?.removeAttribute('data-dragging');
 touches.current.delete(e.pointerId);
 const p=pinch.current;
 if(p){
 if(touches.current.size>=2)return;
 pinch.current=null;cancelAnimationFrame(frame.current);frame.current=0;setPinching(false);
 const el=surface.current;if(el){el.style.transform='';el.style.width=shown.w+'px';el.style.height=shown.h+'px';}
 setG(p.next);touches.current.clear();return;
 }
 const d=drag.current;if(!d||d.pointer!==e.pointerId)return;drag.current=null;window.clearTimeout(hold.current);setOrganizing(false);
 cancelAnimationFrame(frame.current);frame.current=0;
 const el=surface.current;if(el){el.style.transform='';el.style.width=(bar?shown.w:d.g.w)+'px';el.style.height=(bar?shown.h:d.g.h)+'px';}
 if(!d.active){if(bar&&!d.resize&&e.type==='pointerup'){activeWindow=id;setMin(false);setZ(++topLayer);}return;}
 let next=d.next;
 if(!d.resize&&e.type==='pointerup'){
 const v=velocity.current;const fresh=performance.now()-v.t<85;const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(fresh&&!reduced&&Math.hypot(v.vx,v.vy)>.45){const cap=(n:number)=>Math.max(-72,Math.min(72,n*65));next=clamp({...next,x:next.x+cap(v.vx),y:next.y+cap(v.vy)});}
 next=magnet(next,id,true);
 }
 const final=clamp(next);
 setG(final);
 if(!d.resize&&e.type==='pointerup'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
 const dx=d.next.x-final.x,dy=d.next.y-final.y;
 if(Math.abs(dx)+Math.abs(dy)>1)animation.current=surface.current?.animate([{transform:`translate3d(${dx}px,${dy}px,0)`},{transform:'translate3d(0,0,0)'}],{duration:180,easing:'cubic-bezier(.2,.8,.2,1)'})??null;
 }
 }
 return <><div ref={guideX} aria-hidden="true" style={{display:'none',position:'fixed',top:0,bottom:0,width:1,background:'#83b8ff',pointerEvents:'none',zIndex:2147482999}}/><div ref={guideY} aria-hidden="true" style={{display:'none',position:'fixed',left:0,right:0,height:1,background:'#83b8ff',pointerEvents:'none',zIndex:2147482999}}/><section ref={surface} role="region" aria-label={title} onPointerDownCapture={e=>{if(!(e.target as HTMLElement).closest('[data-kelo-resize]'))start(e);}} onPointerDown={e=>e.stopPropagation()} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onClickCapture={e=>{if(suppressClick.current){e.preventDefault();e.stopPropagation();suppressClick.current=false;}}} onKeyDown={e=>e.stopPropagation()} style={{position:'fixed',boxSizing:'border-box',touchAction:'none',left:max&&!min?0:g.x,top:max&&!min?0:g.y,width:max&&!min?'100vw':shown.w,height:min?44:max?'100dvh':g.h,zIndex:Math.min(z,LAYER_CEIL),display:min&&!bar?'none':'flex',flexDirection:'column',background:clear?'#14141473':'#17212e',backdropFilter:clear?'blur(16px)':undefined,WebkitBackdropFilter:clear?'blur(16px)':undefined,color:'#fff',border:(organizing||pinching)?'2px solid #83b8ff':clear?'1px solid #ffffff38':'1px solid #64748b',borderRadius:max?0:16,boxShadow:activeWindow===id?'0 16px 40px #0008':'0 8px 24px #0005',overflow:'hidden'}}>
 <style>{'@keyframes keloWindowWiggle{0%,100%{rotate:-0.65deg}50%{rotate:0.65deg}} @media(prefers-reduced-motion:reduce){[data-kelo-organizing]{animation:none!important}}'}</style>
 <header onDoubleClick={e=>{if(!bar&&!(e.target as HTMLElement).closest('button'))setMax(v=>!v);}} data-kelo-organizing={organizing?true:undefined} style={{animation:organizing?'keloWindowWiggle 180ms ease-in-out infinite':undefined,display:'flex',alignItems:'center',minHeight:42,gap:6,padding:'0 8px',background:clear?'#14141499':'#263548'}}><strong title={bar?(labels?.restore??'Restaurar'):undefined} style={{flex:1,touchAction:'none',cursor:'grab',overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>{pinching?'Ajustar tamaño · '+title:organizing?'Mover · '+title:title}</strong><button type="button" data-window-control="minimize" aria-label={min?(labels?.restore??'Restaurar'):(labels?.minimize??'Minimizar')} title={min?(labels?.restore??'Restaurar'):(labels?.minimize??'Minimizar')} onClick={()=>setMin(v=>!v)}>{min?'▣':'−'}</button>{!bar&&<button type="button" aria-label="Maximizar o restaurar" onClick={()=>{setMin(false);setMax(v=>!v);}}>□</button>}<button type="button" aria-label="Cerrar" onClick={onClose}>×</button></header>
 <div style={{flex:1,minHeight:0,overflow:'auto',minWidth:0,overscrollBehavior:'contain',display:min?'none':'block'}}>{children}</div>
 {!min&&!max&&<div aria-hidden="true" data-kelo-resize onPointerDown={e=>start(e,true)} style={{position:'absolute',bottom:0,right:0,width:44,height:44,zIndex:2,touchAction:'none',cursor:'nwse-resize',background:'linear-gradient(135deg,transparent 75%,#64748b 75%)'}}/>}
 </section></>;
}
