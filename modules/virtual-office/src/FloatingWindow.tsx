import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type PointerEvent } from 'react';
let topLayer = 2000;
type DockEntry={id:string;title:string;min:boolean;restore:()=>void;toggle:()=>void;close:()=>void};
let entries:DockEntry[]=[];
const listeners=new Set<()=>void>();
function publish(next:DockEntry[]){entries=next;listeners.forEach(fn=>fn());}
function subscribe(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};}
const snapshot=()=>entries;
export function SmartDock(){
 const apps=useSyncExternalStore(subscribe,snapshot,snapshot);
 if(!apps.length)return null;
 return <nav aria-label="Aplicaciones abiertas" style={{position:'fixed',bottom:'calc(8px + env(safe-area-inset-bottom))',left:'50%',transform:'translateX(-50%)',maxWidth:'90vw',display:'flex',gap:6,overflowX:'auto',padding:6,background:'#17212eeb',border:'1px solid #64748b',borderRadius:14,zIndex:2147483000}}>{apps.map(app=><button key={app.id} type="button" aria-label={(app.min?'Restaurar ':'Minimizar ')+app.title} aria-pressed={!app.min} onClick={app.toggle} style={{whiteSpace:'nowrap',minHeight:38,padding:'4px 10px',opacity:app.min ? 0.7 : 1}}>{app.min?'○':'●'} {app.title}</button>)}</nav>;
}

type Geometry = { x:number; y:number; w:number; h:number };
function clamp(g:Geometry):Geometry {
 const w=Math.min(Math.max(240,g.w),window.innerWidth), h=Math.min(Math.max(160,g.h),window.innerHeight);
 return {w,h,x:Math.max(0,Math.min(g.x,window.innerWidth-w)),y:Math.max(0,Math.min(g.y,window.innerHeight-h))};
}
export function FloatingWindow({id,title,children,onClose,glass=false}:{id:string;title:string;children:ReactNode;onClose:()=>void;glass?:boolean}) {
 const key='kelo.window.'+id+(id==='phone'?'.v2':'');
 const [g,setG]=useState<Geometry>(()=>{try {const v=JSON.parse(localStorage.getItem(key)||'null');if(v&&['x','y','w','h'].every(k=>Number.isFinite(v[k])))return clamp(v);}catch{} return clamp(id==='phone'?{x:Math.max(0,window.innerWidth-350),y:24,w:330,h:Math.min(680,window.innerHeight-32)}:{x:20,y:72,w:560,h:440});});
 const [z,setZ]=useState(()=>++topLayer), [min,setMin]=useState(false), [max,setMax]=useState(false), [clear,setClear]=useState(glass);
 const closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{const entry:DockEntry={id,title,min,restore:()=>{setMin(false);setZ(++topLayer);},toggle:()=>{setMin(!min);if(min)setZ(++topLayer);},close:()=>closeRef.current()};publish([...entries.filter(e=>e.id!==id),entry]);return()=>publish(entries.filter(e=>e.id!==id));},[id,title,min]);
 const drag=useRef<{g:Geometry;x:number;y:number;resize:boolean}|null>(null);
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(g));}catch{}},[key,g]);
 useEffect(()=>{const fit=()=>setG(clamp);window.addEventListener('resize',fit);return()=>window.removeEventListener('resize',fit);},[]);
 useEffect(()=>{
  const onCmd=(event:Event)=>{
   const detail=(event as CustomEvent<{id?:string;action?:string}>).detail;
   if(!detail||detail.id!==id)return;
   if(detail.action==='full'){setMin(false);setMax(true);}
   if(detail.action==='window'){setMax(false);setMin(false);}
   if(detail.action==='mini'){setMax(false);setMin(false);setClear(true);setG(clamp({x:12,y:Math.max(48,window.innerHeight-230),w:280,h:210}));}
   if(detail.action==='glass')setClear(value=>!value);
   if(detail.action==='glass-on')setClear(true);
  };
  window.addEventListener('kelo-window',onCmd);
  return()=>window.removeEventListener('kelo-window',onCmd);
 },[id]);
 function start(e:PointerEvent<HTMLElement>,resize=false){if(max||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);drag.current={g,x:e.clientX,y:e.clientY,resize};}
 function move(e:PointerEvent<HTMLElement>){const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;setG(clamp(d.resize?{...d.g,w:d.g.w+dx,h:d.g.h+dy}:{...d.g,x:d.g.x+dx,y:d.g.y+dy}));}
 function end(e:PointerEvent<HTMLElement>){
 const d=drag.current;drag.current=null;if(!d||d.resize||e.type!=='pointerup')return;
 const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)<8)return;
 const edge=28,W=window.innerWidth,H=window.innerHeight;
 setG(old=>{const left=e.clientX<edge,right=e.clientX>W-edge,top=e.clientY<edge,bottom=e.clientY>H-edge;
 if((left||right)&&(top||bottom))return clamp({...old,x:left?0:W-old.w,y:top?0:H-old.h});
 if(top)return clamp({x:0,y:0,w:W,h:Math.max(160,H-64)});
 if(left||right){const w=Math.max(240,Math.floor(W/2));return clamp({x:left?0:W-w,y:0,w,h:Math.max(160,H-64)});}
 if(bottom)return clamp({...old,y:H-old.h});
 return old;});
 }
 return <section role="region" aria-label={title} onPointerDown={e=>{e.stopPropagation();setZ(++topLayer);}} onKeyDown={e=>e.stopPropagation()} style={{position:'fixed',left:max&&!min?0:g.x,top:max&&!min?0:g.y,width:max&&!min?'100vw':g.w,height:min?44:max?'100dvh':g.h,zIndex:z,display:min?'none':'flex',flexDirection:'column',background:clear?'#14141473':'#17212e',backdropFilter:clear?'blur(16px)':undefined,WebkitBackdropFilter:clear?'blur(16px)':undefined,color:'#fff',border:clear?'1px solid #ffffff38':'1px solid #64748b',borderRadius:max?0:16,boxShadow:'0 12px 36px #0006',overflow:'hidden'}}>
 <header style={{display:'flex',alignItems:'center',minHeight:42,gap:6,padding:'0 8px',background:clear?'#14141499':'#263548'}}><strong onPointerDown={e=>start(e)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} style={{flex:1,touchAction:'none',cursor:'grab',overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>{title}</strong><button type="button" aria-label={min?'Restaurar':'Minimizar'} onClick={()=>setMin(v=>!v)}>{min?'▣':'−'}</button><button type="button" aria-label="Maximizar o restaurar" onClick={()=>{setMin(false);setMax(v=>!v);}}>□</button><button type="button" aria-label="Cerrar" onClick={onClose}>×</button></header>
 <div style={{flex:1,minHeight:0,overflow:'auto',display:min?'none':'block'}}>{children}</div>
 {!min&&!max&&<div aria-hidden="true" onPointerDown={e=>start(e,true)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} style={{position:'absolute',bottom:0,right:0,width:22,height:22,touchAction:'none',cursor:'nwse-resize',background:'linear-gradient(135deg,transparent 50%,#64748b 50%)'}}/>}
 </section>;
}
