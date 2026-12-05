// Lazily loaded, crash-isolated tool window. The tool's code is a separate chunk downloaded on first open
// (React.lazy); render errors and failed chunk downloads are caught by ToolBoundary; "Reintentar" re-imports.
import { lazy, Suspense, useMemo, useState, type ComponentType } from 'react';
import { ToolBoundary } from './ToolBoundary';
import { shouldInjectFault } from './fault';
import { motionClass } from '../../../../packages/kelo-motion/src/index.js';

type Loader<P> = () => Promise<ComponentType<P>>;

function FaultProbe({ toolId, attempt }: { toolId: string; attempt: number }) {
  if (attempt === 0 && shouldInjectFault(toolId, typeof location === 'undefined' ? '' : location.search)) throw new Error(`kelo-fault: fallo de prueba en "${toolId}"`);
  return null;
}

function Loading({ title }: { title: string }) {
  return <div role="status" aria-live="polite" data-testid="kelo-tool-loading" className={motionClass('shimmer')} style={{ position: 'fixed', top: 72, right: 24, zIndex: 2147482000, padding: '8px 14px', borderRadius: 12, background: '#17212eeb', color: '#e2bc77', border: '1px solid #e2bc7766' }}>{title}…</div>;
}

export function ToolSlot<P extends object>({ toolId, title, load, props, onClose, onError }: { toolId: string; title: string; load: Loader<P>; props: P; onClose: () => void; onError?: (toolId: string, error: Error) => void }) {
  const [attempt, setAttempt] = useState(0);
  // a new lazy component per attempt, so a failed chunk download can be retried (React.lazy caches rejections)
  const Tool = useMemo(() => lazy(async () => ({ default: await load() })), [attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const AnyTool = Tool as unknown as ComponentType<P>;
  return <ToolBoundary key={attempt} toolId={toolId} title={title} onClose={onClose} onError={onError} onRetry={() => setAttempt(a => a + 1)}>
    <Suspense fallback={<Loading title={title} />}>
      <FaultProbe toolId={toolId} attempt={attempt} />
      <AnyTool {...props} />
    </Suspense>
  </ToolBoundary>;
}
