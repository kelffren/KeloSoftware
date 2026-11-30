import { listUncertain, redactDocument, resolveUncertain } from './turbo-queue.js';

function report() {
  const connection = navigator.connection;
  return {
    build: document.querySelector('meta[name=kelo-build]')?.content || null,
    online: navigator.onLine,
    effectiveType: connection?.effectiveType || null,
    saveData: !!connection?.saveData,
    leader: window.keloTurboLeader?.() ?? null,
    runtime: window.keloTurboMetrics?.() || null,
    requests: window.keloRequestMetrics?.() || null,
    uncertain: listUncertain(),
    profile: window.keloTurboProfile?.() || null
  };
}

export function installDiagnostics() {
  const watch = new MutationObserver(() => {
    const admin = document.querySelector('#adminView');
    if (!admin || document.querySelector('#keloTurboDiag') || !document.querySelector('#teamPanel')) return;
    const section = document.createElement('section');
    section.id = 'keloTurboDiag';
    section.style.cssText = 'margin-top:16px;padding:16px;border:1px solid #e1e6eb;border-radius:16px;background:#fff';
    const title = document.createElement('h2');
    title.textContent = 'Diagnóstico Turbo';
    const pre = document.createElement('pre');
    pre.style.cssText = 'white-space:pre-wrap;font-size:12px';
    const refresh = document.createElement('button');
    refresh.type = 'button';
    refresh.textContent = 'Actualizar';
    const download = document.createElement('button');
    download.type = 'button';
    download.textContent = 'Exportar';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.textContent = 'Marcar envíos revisados';
    const paint = () => { pre.textContent = JSON.stringify(report(), null, 2); };
    refresh.onclick = paint;
    clear.onclick = () => { for (const row of listUncertain()) resolveUncertain(row.id); paint(); };
    download.onclick = () => {
      const blob = new Blob([JSON.stringify(redactDocument(report()), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'kelo-turbo-diagnostico.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    section.append(title, refresh, download, clear, pre);
    admin.append(section);
    paint();
  });
  watch.observe(document.documentElement, { childList: true, subtree: true });
}
