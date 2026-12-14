// Botón «Borrar datos de este dispositivo» (privacidad.html). Solo toca claves propias de Time Rush / RPG / PvP.
const KEYS = [/^kelo-rpg-/, /^kelo\.timerush\./, /^kelo-pvp-/];
const btn = document.getElementById('borrarLocal');
const out = document.getElementById('borrarEstado');
btn?.addEventListener('click', () => {
  if (!confirm('Se borrarán el récord, los ajustes y el código de tu personaje en ESTE dispositivo. No se borra el personaje del servidor. ¿Continuar?')) return;
  let n = 0;
  try {
    for (const k of Object.keys(localStorage)) if (KEYS.some((r) => r.test(k))) { localStorage.removeItem(k); n++; }
    out.textContent = n ? 'Listo: se borraron ' + n + ' datos de este dispositivo.' : 'No había datos de los juegos en este dispositivo.';
  } catch { out.textContent = 'Tu navegador no permitió borrar los datos. Bórralos desde los ajustes del navegador.'; }
});
