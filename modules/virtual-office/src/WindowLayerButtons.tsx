import { dispatchWindowLayer } from './windowLayer';

/** Explicit "bring to front / send behind" buttons for any FloatingWindow (same pattern for the TV, radio, browsers).
    They talk to the window through the `kelo-window` event, so the window logic is not duplicated. */
export function WindowLayerButtons({ id, className }: { id: string; className?: string }) {
  return <span className={className} data-testid={`layer-buttons-${id}`} style={{ display: 'inline-flex', gap: 2 }}>
    <button type="button" data-layer="front" aria-label="Traer al frente" title="Traer al frente" onClick={() => dispatchWindowLayer(id, 'front')}>▲</button>
    <button type="button" data-layer="back" aria-label="Enviar atrás" title="Enviar atrás" onClick={() => dispatchWindowLayer(id, 'back')}>▼</button>
  </span>;
}
