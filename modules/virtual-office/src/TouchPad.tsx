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

/** On-screen walk, sit and interact controls. The original scene already listens for these keys. */
export default function TouchPad() {
  const [touch, setTouch] = useState(false);
  const [running, setRunning] = useState(false);
  const pointer = useRef<number | null>(null);
  const held = useRef(new Set<string>());
  const [stick, setStick] = useState({x:0,y:0});
  function release() {
    for (const key of held.current) press(key,false);
    held.current.clear(); pointer.current=null; setStick({x:0,y:0});
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const rect=event.currentTarget.getBoundingClientRect();
    const x=(event.clientX-rect.left-rect.width/2)/(rect.width/2);
    const y=(event.clientY-rect.top-rect.height/2)/(rect.height/2);
    const length=Math.hypot(x,y), scale=Math.max(1,length);
    setStick({x:x/scale*32,y:y/scale*32});
    const next=new Set<string>();
    if(length>.18){if(x>.28)next.add('ArrowRight');if(x<-.28)next.add('ArrowLeft');if(y>.28)next.add('ArrowDown');if(y<-.28)next.add('ArrowUp');}
    for(const key of held.current)if(!next.has(key))press(key,false);
    for(const key of next)if(!held.current.has(key))press(key,true);
    held.current=next;
  }
  useEffect(()=>{const reset=()=>{release();press('Shift',false);setRunning(false)};window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);return()=>{window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset)}},[]);
  useEffect(() => {
    const query = window.matchMedia('(pointer: coarse), (max-width: 900px)');
    const update = () => setTouch(query.matches || new URLSearchParams(location.search).has('touch'));
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => () => { for (const dir of DIRS) press(dir.key, false); press('Shift', false); }, []);
  if (!touch) return <a className="kelo-back" href="../">KELO</a>;
  return <div className="touch-pad" aria-label="Controles táctiles">
    <a className="kelo-back" href="../">KELO</a>
    <div className="touch-joystick" aria-label="Joystick de movimiento" style={{pointerEvents:'auto',touchAction:'none',width:120,height:120,borderRadius:'50%',background:'#171918b8',border:'1px solid #ffffff55',position:'relative',flexShrink:0}} onPointerDown={event=>{if(pointer.current!==null)return;event.preventDefault();pointer.current=event.pointerId;event.currentTarget.setPointerCapture(event.pointerId);move(event)}} onPointerMove={event=>{if(pointer.current===event.pointerId)move(event)}} onPointerUp={event=>{if(pointer.current===event.pointerId)release()}} onPointerCancel={release} onLostPointerCapture={release}>
      <span style={{position:'absolute',left:38,top:38,width:44,height:44,borderRadius:'50%',background:'#ffffffc9',transform:`translate3d(${stick.x}px,${stick.y}px,0)`,pointerEvents:'none'}} />
    </div>
    <div className="touch-actions">
      <button type="button" className={running ? 'is-on' : ''} aria-pressed={running} onClick={() => { const next = !running; setRunning(next); press('Shift', next); }}>Correr</button>
      <button type="button" onClick={() => { press('e', true); window.setTimeout(() => press('e', false), 40); }}>Sentarse</button>
      <button type="button" onClick={() => { press('x', true); window.setTimeout(() => press('x', false), 40); }}>Usar</button>
    </div>
  </div>;
}
