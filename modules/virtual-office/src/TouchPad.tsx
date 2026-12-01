import { ArrowLeft, Armchair, Hand, Footprints } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';

const DIRS = [
  { key: 'ArrowUp', label: 'Arriba', style: { gridColumn: 2, gridRow: 1 } },
  { key: 'ArrowLeft', label: 'Izquierda', style: { gridColumn: 1, gridRow: 2 } },
  { key: 'ArrowDown', label: 'Abajo', style: { gridColumn: 2, gridRow: 2 } },
  { key: 'ArrowRight', label: 'Derecha', style: { gridColumn: 3, gridRow: 2 } },
] as const;

function press(key: string, down: boolean) {
  window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key, bubbles: true, cancelable: true }));
}

function Joystick() {
  const active = useRef<number | null>(null);
  const held = useRef('');
  const [offset, setOffset] = useState({x:0,y:0});
  function release() { if (held.current) press(held.current,false); held.current=''; active.current=null; setOffset({x:0,y:0}); }
  useEffect(() => { const stop=()=>release(); window.addEventListener('blur',stop); document.addEventListener('visibilitychange',stop); return ()=>{window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);if(held.current)press(held.current,false);}; },[]);
  function move(event: PointerEvent<HTMLDivElement>) {
    if(active.current!==event.pointerId)return;
    const rect=event.currentTarget.getBoundingClientRect(), x=event.clientX-rect.left-rect.width/2,y=event.clientY-rect.top-rect.height/2;
    const distance=Math.hypot(x,y), radius=rect.width*.32, scale=Math.min(1,radius/Math.max(distance,1));
    setOffset({x:x*scale,y:y*scale});
    const key=distance<rect.width*.12?'':Math.abs(x)>Math.abs(y)?(x>0?'ArrowRight':'ArrowLeft'):(y>0?'ArrowDown':'ArrowUp');
    if(key!==held.current){if(held.current)press(held.current,false);held.current=key;if(key)press(key,true);}
  }
  return <div className="touch-joystick" aria-label="Joystick de movimiento" onPointerDown={event=>{if(active.current!==null)return;event.preventDefault();active.current=event.pointerId;event.currentTarget.setPointerCapture(event.pointerId);move(event);}} onPointerMove={move} onPointerUp={event=>{if(active.current===event.pointerId)release();}} onPointerCancel={release} onLostPointerCapture={release} style={{pointerEvents:'auto',touchAction:'none',userSelect:'none',width:'clamp(100px, 25vw, 144px)',aspectRatio:'1',borderRadius:'50%',background:'rgba(15,23,25,.65)',border:'2px solid rgba(255,255,255,.28)',display:'grid',placeItems:'center',marginLeft:'env(safe-area-inset-left)'}}>
    <span style={{pointerEvents:'none',width:'44%',aspectRatio:'1',borderRadius:'50%',background:'rgba(220,235,240,.8)',boxShadow:'0 3px 12px #0006',transform:`translate(${offset.x}px,${offset.y}px)`}} />
  </div>;
}

function BackToKelo() {
  return <a className="kelo-back" href="../" aria-label="Volver a KELO" title="Volver a KELO"><ArrowLeft size={22}/></a>;
}
export default function TouchPad() {
  const [touch, setTouch] = useState(false);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(pointer: coarse), (max-width: 900px)');
    const update = () => setTouch(query.matches || new URLSearchParams(location.search).has('touch'));
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => () => { for (const dir of DIRS) press(dir.key, false); press('Shift', false); }, []);
  if (!touch) return <BackToKelo />;
  return <div className="touch-pad" aria-label="Controles táctiles">
    <BackToKelo />
    <Joystick />
    <div className="touch-actions">
      <button type="button" className={running ? 'is-on' : ''} aria-pressed={running} onClick={() => { const next = !running; setRunning(next); press('Shift', next); }} aria-label="Correr" title="Correr"><Footprints size={22}/></button>
      <button type="button" onClick={() => { press('e', true); window.setTimeout(() => press('e', false), 40); }} aria-label="Sentarse" title="Sentarse"><Armchair size={22}/></button>
      <button type="button" onClick={() => { press('x', true); window.setTimeout(() => press('x', false), 40); }} aria-label="Usar" title="Usar"><Hand size={22}/></button>
    </div>
  </div>;
}
