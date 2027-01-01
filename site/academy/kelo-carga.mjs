// kelo-carga — pantalla de carga de «Inglés para Ganar Más».
// Kelffren 3D en busto (idle + parpadeo), barra de progreso y un consejo corto de inglés.
// Visible al menos 600 ms; se retira en cuanto el curso está pintado. Sin librerías.

const CONSEJOS = [
  'Di «Hi» con una sonrisa al saludar.',
  '«Could you…?» suena más amable.',
  '¿No entiendes? Di «Can you repeat that?»',
  'Habla despacio: claro es mejor que rápido.',
  '«Thank you» siempre suma.',
  'Escucha el final: worked, asked, helped.',
  '«I’m looking for…» sirve en la tienda.',
  'Repite en voz alta para aprender mejor.',
  '«Excuse me» sirve para pedir paso.',
  'Aprende frases enteras, no palabras sueltas.',
  '«How much is it?» sirve al comprar.',
  'Tu acento no importa: que se te entienda, sí.',
  'Di «Nice to meet you» al conocer a tu jefe.',
  'Mejor 5 minutos diarios que 1 hora semanal.',
];

const MIN_MS = 600;
const MAX_MS = 6000;
const win = window;
const t0 = performance.now();
const base = new URL('./assets/kelffren/', import.meta.url).href;
try { const l = document.createElement('link'); l.rel = 'preload'; l.as = 'image'; l.href = base + 'bust/kelffren-idle-bust.webp'; document.head.append(l); } catch {}
const reducido = (() => { try { return win.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } })();

const css = `
.kcarga{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
  padding:24px 24px calc(24px + env(safe-area-inset-bottom,0px));background:radial-gradient(120% 80% at 50% 30%,#fffaf0 0%,#f3ebdd 60%,#eadfcb 100%);
  color:#102a4a;font-family:var(--font-ui,system-ui,-apple-system,'Segoe UI',sans-serif);transition:opacity .28s ease;overflow:hidden}
.kcarga.is-out{opacity:0;pointer-events:none}
.kcarga-marca{font-size:12px;font-weight:800;letter-spacing:.22em;color:#9a7510;margin:0}
.kcarga-kf{position:relative;width:min(62vw,260px);height:min(62vw,260px);max-height:38vh;aspect-ratio:1/1}
.kcarga-kf img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom}
.kcarga-kf .kcarga-blink{opacity:0}
.kcarga-respira{width:100%;height:100%;animation:kcarga-respira 3.2s ease-in-out infinite;transform-origin:50% 100%}
.kcarga-blink.is-on{animation:kcarga-parpadeo .18s steps(1,end) 1}
.kcarga-barra{width:min(72vw,300px);height:10px;border-radius:999px;background:rgba(16,42,74,.10);overflow:hidden}
.kcarga-barra > span{display:block;height:100%;width:8%;border-radius:999px;background:linear-gradient(90deg,#1fbf6a,#16a34a);box-shadow:inset 0 -2px 0 rgba(0,0,0,.12);transition:width .25s ease}
.kcarga-tip{margin:0;max-width:min(86vw,420px);font-size:15px;font-weight:650;line-height:1.3;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity .25s ease}
.kcarga-tip.is-fade{opacity:0}
@keyframes kcarga-respira{0%,100%{transform:scale(1) translateY(0)}50%{transform:scale(1.015) translateY(-3px)}}
@keyframes kcarga-parpadeo{0%,100%{opacity:1}}
@media (prefers-reduced-motion:reduce){.kcarga-respira{animation:none}.kcarga{transition:none}.kcarga-tip{transition:none}}
@media (max-width:380px){.kcarga-tip{font-size:14px}}
@media (min-width:1024px){.kcarga-kf{width:280px;height:280px;max-height:40vh}}
`;

let capa = null, barra = null, tip = null, blinkTimer = 0, tipTimer = 0, progreso = 8, cerrado = false;

function montar() {
  if (capa || !document.body) return;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
  capa = document.createElement('div');
  capa.className = 'kcarga';
  capa.setAttribute('role', 'status');
  capa.setAttribute('aria-live', 'polite');
  capa.setAttribute('aria-label', 'Cargando el curso');
  const marca = document.createElement('p');
  marca.className = 'kcarga-marca';
  marca.textContent = 'KELO ACADEMY';
  const kf = document.createElement('div');
  kf.className = 'kcarga-kf';
  kf.setAttribute('aria-hidden', 'true');
  const resp = document.createElement('div');
  resp.className = 'kcarga-respira';
  const idle = document.createElement('img');
  idle.src = base + 'bust/kelffren-idle-bust.webp';
  idle.alt = '';
  idle.decoding = 'async';
  const blink = document.createElement('img');
  blink.className = 'kcarga-blink';
  blink.src = base + 'lipsync/kelffren-bust-blink.webp';
  blink.alt = '';
  blink.decoding = 'async';
  resp.append(idle, blink);
  kf.append(resp);
  const bar = document.createElement('div');
  bar.className = 'kcarga-barra';
  bar.setAttribute('aria-hidden', 'true');
  barra = document.createElement('span');
  bar.append(barra);
  tip = document.createElement('p');
  tip.className = 'kcarga-tip';
  let i = Math.floor(Math.random() * CONSEJOS.length);
  tip.textContent = CONSEJOS[i];
  capa.append(marca, kf, bar, tip);
  document.body.append(capa);

  if (!reducido) {
    const parpadear = () => {
      blink.classList.add('is-on');
      blink.style.opacity = '1';
      setTimeout(() => { blink.classList.remove('is-on'); blink.style.opacity = '0'; }, 150);
      blinkTimer = setTimeout(parpadear, 3000 + Math.random() * 2000);
    };
    blinkTimer = setTimeout(parpadear, 1800);
  }
  tipTimer = setInterval(() => {
    i = (i + 1) % CONSEJOS.length;
    tip.classList.add('is-fade');
    setTimeout(() => { if (tip) { tip.textContent = CONSEJOS[i]; tip.classList.remove('is-fade'); } }, reducido ? 0 : 250);
  }, 2600);
  avanzar();
}

function setProgreso(v) { progreso = Math.max(progreso, Math.min(100, v)); if (barra) barra.style.width = progreso + '%'; }
function avanzar() {
  if (cerrado) return;
  setProgreso(progreso + (90 - progreso) * 0.18);
  setTimeout(avanzar, 180);
}

function listo() {
  const c = document.getElementById('content') || document.body;
  return !!(c.querySelector('.gmj-shell, .gm-juego, .gms-onboard, .gm30-player, .kgm-ny-map, .gm-course'));
}

function cerrar() {
  if (cerrado) return;
  cerrado = true;
  setProgreso(100);
  const espera = Math.max(0, MIN_MS - (performance.now() - t0));
  setTimeout(() => {
    clearTimeout(blinkTimer); clearInterval(tipTimer);
    if (!capa) return;
    capa.classList.add('is-out');
    const c = capa; capa = null;
    setTimeout(() => c.remove(), reducido ? 0 : 300);
    win.__keloCargaFin = Math.round(performance.now() - t0);
  }, espera + 120);
}

function vigilar() {
  if (listo() || performance.now() - t0 > MAX_MS) return cerrar();
  setTimeout(vigilar, 80);
}

if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);
vigilar();
