import { useEffect, useRef, useState } from 'react';
type Point={x:number;y:number};
type Stroke={color:string;points:Point[]};
export function Whiteboard({storageKey}:{storageKey:string}){
 const key='kelo.board.'+storageKey;
 const [strokes,setStrokes]=useState<Stroke[]>(()=>{try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v:[];}catch{return [];}});
 const [color,setColor]=useState('#17212e');
 const active=useRef<Stroke|null>(null);
 const [preview,setPreview]=useState<Stroke|null>(null);
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(strokes));}catch{}},[key,strokes]);
 useEffect(()=>{const c=canvas.current,ctx=c?.getContext('2d');if(!c||!ctx)return;ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);for(const s of [...strokes,...(preview?[preview]:[])]){if(!s.points.length)continue;ctx.strokeStyle=s.color;ctx.fillStyle=s.color;ctx.lineWidth=4;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(s.points[0].x,s.points[0].y);for(const p of s.points)ctx.lineTo(p.x,p.y);ctx.stroke();if(s.points.length===1){ctx.beginPath();ctx.arc(s.points[0].x,s.points[0].y,2,0,Math.PI*2);ctx.fill();}}},[strokes,preview]);
 function point(e:React.PointerEvent<HTMLCanvasElement>){const r=e.currentTarget.getBoundingClientRect();return{x:(e.clientX-r.left)*1000/r.width,y:(e.clientY-r.top)*650/r.height};}
 function finish(){const s=active.current;active.current=null;if(s)setStrokes(v=>[...v,s]);setPreview(null);}
 return <div style={{padding:8,display:'grid',gap:8}}><div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}><input type="color" aria-label="Color del lápiz" value={color} onChange={e=>setColor(e.target.value)}/><button type="button" onClick={()=>setStrokes(v=>v.slice(0,-1))}>Deshacer</button><button type="button" onClick={()=>{if(window.confirm('¿Borrar la pizarra?'))setStrokes([]);}}>Borrar</button><button type="button" onClick={()=>{const a=document.createElement('a');a.download='kelo-pizarra.png';a.href=canvas.current?.toDataURL()||'';a.click();}}>Guardar PNG</button></div><canvas ref={canvas} width={1000} height={650} aria-label="Superficie de dibujo" style={{width:'100%',height:'auto',touchAction:'none',background:'#fff',borderRadius:6}} onPointerDown={e=>{if(active.current||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);active.current={color,points:[point(e)]};setPreview(active.current);}} onPointerMove={e=>{if(!active.current||!e.currentTarget.hasPointerCapture(e.pointerId))return;active.current={...active.current,points:[...active.current.points,point(e)]};setPreview(active.current);}} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}/></div>;
}
