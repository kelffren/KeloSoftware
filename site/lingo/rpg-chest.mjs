// KeloLingo · cofre RPG durante la lección (Blueprint Maestro, fase 1)
// ============================================================================
// Gancho mínimo y aditivo: al avanzar de ejercicio, el servidor RPG decide
// si aparece un cofre (probabilidad, enfriamiento y tope diario suyos).
// Abrirlo exige resolver un ejercicio acorde al nivel; la recompensa
// (oro/piedra/equipamiento) la sortea el servidor. Si el alumno aún no
// tiene personaje RPG o el servidor no responde, la lección sigue igual:
// el cofre jamás bloquea el estudio.
// Regla de audio táctil: cada opción tocada suena en inglés.
// ============================================================================

const DEFAULT_API = 'https://kelo-software-inbox.onrender.com';
// Seguridad: ?rpgapi= solo acepta el servidor oficial o localhost (desarrollo). Cualquier otro valor
// se ignora, para que un enlace no pueda mandar el token del personaje a un servidor ajeno.
import { resolveRpgApi } from './rpg-api.mjs';
const API = resolveRpgApi(location.search, DEFAULT_API);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

const token = () => localStorage.getItem('kelo-rpg-token') || '';

async function api(path, body) {
  const res = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'sin respuesta');
  return data;
}

function speakEN(text) {
  try {
    if (!window.speechSynthesis || !text) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.92;
    speechSynthesis.speak(u);
  } catch { /* la lección ya tiene su aviso de voz */ }
}

/** Oro por lección completada (tope diario e idempotencia en el servidor). */
export function earnLessonGold(lessonId) {
  if (!token() || !lessonId) return;
  const key = `lingo:${lessonId}:${new Date().toISOString().slice(0, 10)}:${Date.now()}`;
  api('/rpg-api/earn', { source: 'lingo-leccion', key }).catch(() => {});
}

/**
 * Quizá aparece un cofre: si el servidor dice que sí, muestra el overlay y
 * llama onDone al cerrarlo. En cualquier otro caso llama onDone al instante.
 */
export async function maybeChest(onDone, { sounds } = {}) {
  if (!token()) { onDone(); return; }
  let data;
  try {
    data = await api('/rpg-api/chest/roll', {});
  } catch { onDone(); return; }
  if (!data.appears || !data.challenge) { onDone(); return; }
  showChest(data.challenge, onDone, sounds);
}

function showChest(challenge, onDone, sounds) {
  const overlay = document.createElement('div');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Cofre RPG');
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(8,10,24,.88);z-index:60;'
    + 'display:flex;align-items:center;justify-content:center;padding:18px';
  const card = document.createElement('div');
  card.style.cssText = 'background:linear-gradient(160deg,#1a2242,#10162c);color:#eef1ff;'
    + 'border:2px solid #ffd46a;border-radius:22px;padding:22px;max-width:460px;width:100%;'
    + 'font-family:inherit;max-height:92vh;overflow:auto';
  overlay.appendChild(card);
  document.body.appendChild(overlay);
  try { sounds?.modalOpen?.(); } catch {}

  const paint = (inner) => { card.innerHTML = inner; };
  const close = () => { overlay.remove(); try { sounds?.modalClose?.(); } catch {} onDone(); };
  const rewardText = (r) => r.kind === 'oro' ? `🪙 ¡${r.gold} de oro!`
    : r.kind === 'piedra' ? `${r.stone.icon} ¡${esc(r.stone.name)} (${esc(r.stone.quality)})!`
    : `${r.item.slotIcon} ¡${esc(r.item.name)}! ${esc(r.item.qualityName)} · ❤️ ${r.item.life} · 🛡️ ${r.item.defense} · ✨ ${esc(r.item.specialName)}`;

  paint(`<div style="text-align:center;font-size:64px">🧰</div>
    <h2 style="text-align:center;margin:6px 0">¡Un cofre en tu lección!</h2>
    <p>Resuelve este ejercicio para abrirlo (escena de ${esc(challenge.zone)}):</p>
    <p style="font-size:18px;line-height:1.45">${esc(challenge.prompt)}</p>
    <div data-opts>${(challenge.options || []).map((o) =>
      `<button type="button" data-opt="${esc(o)}" style="display:block;width:100%;text-align:left;background:#141c38;border:1.5px solid #2c3866;color:#eef1ff;border-radius:14px;padding:14px;font-size:16px;margin:0 0 10px;cursor:pointer">${esc(o)}</button>`).join('')}
    </div>
    <p data-msg style="min-height:22px"></p>
    <button type="button" data-skip style="background:none;border:0;color:#9fb4ff;font-weight:700;cursor:pointer">Ahora no, seguir la lección</button>`);

  card.querySelector('[data-skip]').addEventListener('click', close);
  card.querySelectorAll('[data-opt]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      sounds?.select?.();
      btn.disabled = true;
      try {
        const data = await api('/rpg-api/chest/open', {
          challengeId: challenge.id, answer: btn.dataset.opt,
        });
        if (!btn.isConnected) return;
        if (data.opened) window.KeloArbolBus?.registrarAcierto(data.teach.word, 'KELO RPG');
        else if (data.teach) window.KeloArbolBus?.registrarFallo(data.teach.word, 'KELO RPG');
        if (data.opened) sounds?.correct?.(0); else sounds?.wrong?.();
        setTimeout(() => { if (overlay.isConnected) speakEN(challenge.speak); }, 480);
        if (data.opened) {
          paint(`<div style="text-align:center;font-size:64px">🎉</div>
            <h2 style="text-align:center">¡Cofre abierto!</h2>
            <p style="font-size:19px;text-align:center">${rewardText(data.reward)}</p>
            <p><b>${esc(data.teach.word)}</b> (${esc(data.teach.phonetic)}) = ${esc(data.teach.meaning)}<br>
            «${esc(data.teach.phrase)}» — ${esc(data.teach.phraseEs)}</p>
            <button type="button" data-close style="display:block;width:100%;border:0;border-radius:16px;padding:15px;font-size:17px;font-weight:800;background:linear-gradient(90deg,#ffd46a,#ff9b36);color:#241a02;cursor:pointer">Seguir aprendiendo</button>`);
          card.querySelector('[data-close]').addEventListener('click', close);
        } else if (data.retry) {
          card.querySelector('[data-msg]').textContent = data.message;
          btn.disabled = false;
          btn.style.borderColor = '#e02f4e';
        } else {
          paint(`<div style="text-align:center;font-size:64px">🧰</div>
            <h2 style="text-align:center">El cofre se cerró</h2>
            <p>${esc(data.message)}</p>
            <p><b>${esc(data.teach.word)}</b> (${esc(data.teach.phonetic)}) = ${esc(data.teach.meaning)}<br>
            «${esc(data.teach.phrase)}» — ${esc(data.teach.phraseEs)}</p>
            <button type="button" data-close style="display:block;width:100%;border:0;border-radius:16px;padding:15px;font-size:17px;font-weight:800;background:linear-gradient(90deg,#ffd46a,#ff9b36);color:#241a02;cursor:pointer">Seguir aprendiendo</button>`);
          card.querySelector('[data-close]').addEventListener('click', close);
        }
      } catch {
        if (overlay.isConnected) close(); // el cofre jamás bloquea la lección
      }
    });
  });
}
