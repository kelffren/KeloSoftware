import { useEffect, useState, type PointerEvent } from 'react';

const DIRS = [
  { key: 'ArrowUp', label: 'Arriba', style: { gridColumn: 2, gridRow: 1 } },
  { key: 'ArrowLeft', label: 'Izquierda', style: { gridColumn: 1, gridRow: 2 } },
  { key: 'ArrowDown', label: 'Abajo', style: { gridColumn: 2, gridRow: 2 } },
  { key: 'ArrowRight', label: 'Derecha', style: { gridColumn: 3, gridRow: 2 } },
] as const;

function press(key: string, down: boolean) {
  window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key, bubbles: true, cancelable: true }));
}

function bindPad(key: string) {
  return {
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      press(key, true);
    },
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => { press(key, false); event.currentTarget.releasePointerCapture(event.pointerId); },
    onPointerCancel: () => press(key, false),
    onLostPointerCapture: () => press(key, false),
  };
}

/** On-screen walk, sit and interact controls. The original scene already listens for these keys. */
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
  if (!touch) return <a className="kelo-back" href="../">KELO</a>;
  return <div className="touch-pad" aria-label="Controles táctiles">
    <a className="kelo-back" href="../">KELO</a>
    <div className="touch-dpad">
      {DIRS.map((dir) => <button key={dir.key} type="button" className="touch-key" style={dir.style} aria-label={dir.label} {...bindPad(dir.key)} />)}
    </div>
    <div className="touch-actions">
      <button type="button" className={running ? 'is-on' : ''} aria-pressed={running} onClick={() => { const next = !running; setRunning(next); press('Shift', next); }}>Correr</button>
      <button type="button" onClick={() => { press('e', true); window.setTimeout(() => press('e', false), 40); }}>Sentarse</button>
      <button type="button" onClick={() => { press('x', true); window.setTimeout(() => press('x', false), 40); }}>Usar</button>
    </div>
  </div>;
}
