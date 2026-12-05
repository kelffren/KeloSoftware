// Error boundary for one office tool window: if the tool throws while rendering, only that window is replaced by a
// small error window (retry / close). The office scene, chat and the other windows keep running.
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { FloatingWindow } from '../FloatingWindow';
import { t } from '../i18n';

type Props = { toolId: string; title: string; onClose: () => void; onRetry: () => void; onError?: (toolId: string, error: Error) => void; children: ReactNode };
type State = { error: Error | null };

export class ToolBoundary extends Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[kelo] tool "${this.props.toolId}" crashed; the office keeps running`, error, info.componentStack);
    try { this.props.onError?.(this.props.toolId, error); } catch { /* reporting never rethrows */ }
  }
  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return <FloatingWindow id={`${this.props.toolId}-error`} title={`${this.props.title} · ${t('error')}`} onClose={this.props.onClose}>
      <div role="alert" data-testid="kelo-tool-error" data-tool={this.props.toolId} style={{ padding: 16, display: 'grid', gap: 12, color: '#f3e7cf' }}>
        <strong>{t('Esta herramienta tuvo un problema y se cerró sola.')}</strong>
        <span style={{ opacity: 0.8 }}>{t('El resto de la oficina sigue funcionando.')}</span>
        <code style={{ fontSize: 12, opacity: 0.7, wordBreak: 'break-word' }}>{String(error.message).slice(0, 240)}</code>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" data-testid="kelo-tool-retry" onClick={this.props.onRetry}>{t('Reintentar')}</button>
          <button type="button" onClick={this.props.onClose}>{t('Cerrar')}</button>
        </div>
      </div>
    </FloatingWindow>;
  }
}
