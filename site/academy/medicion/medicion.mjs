// Panel de medición del embudo — la pantalla que el fundador lee sin saber de tecnología.
// Lee la cola local de eventos (funnel-events.mjs), pinta «hoy» y «en total» por etapa y las
// tasas entre etapas en lenguaje llano («de cada 100 que vieron la oferta, X dejaron datos»).
// También muestra, si en este aparato hay una prueba activa, en qué día va y si hoy toca el
// aviso de los días 5/6. El botón de subida llama a funnel-sync.mjs y dice el resultado real.
import { readEvents, funnelSummary, readTrial, trialDay, trialReminder } from '../funnel-events.mjs';
import { syncFunnelEvents } from '../funnel-sync.mjs';

const storage = localStorage;
const summary = funnelSummary(readEvents(storage));

const table = rows => {
  const t = document.createElement('table');
  t.innerHTML = '<tr><th>Paso</th><th class="n">Personas</th></tr>' +
    rows.map(r => `<tr><td>${r.label}</td><td class="n">${r.n}</td></tr>`).join('');
  return t;
};
document.getElementById('today').append(table(summary.today));
document.getElementById('total').append(table(summary.total));

const rateLine = (txt, v) => {
  const d = document.createElement('div'); d.className = 'rate';
  d.innerHTML = txt + ' <b>' + (v === null ? '— (todavía no hay datos)' : v + ' de cada 100') + '</b>';
  return d;
};
const rates = document.getElementById('rates');
rates.append(
  rateLine('…que vieron la oferta, dejaron sus datos:', summary.rates.leadPorVista),
  rateLine('…que dejaron sus datos, empezaron la prueba de $1:', summary.rates.pruebaPorLead),
  rateLine('…que empezaron la prueba, pagaron los $30:', summary.rates.pagoPorPrueba),
);

const trial = readTrial(storage);
if (trial) {
  const box = document.getElementById('trial');
  const h = document.createElement('h2'); h.textContent = 'Prueba en este aparato';
  const p = document.createElement('p'); p.className = 'rate';
  const r = trialReminder(trial.startedAt);
  p.textContent = 'La prueba de $1 va por el día ' + trialDay(trial.startedAt) + ' de 7.' +
    (r ? ' Hoy toca este aviso: «' + r.message + '»' : ' Hoy no toca aviso (los avisos salen en los días 5 y 6).');
  box.append(h, p);
}

document.getElementById('syncBtn').addEventListener('click', async () => {
  const out = document.getElementById('syncResult');
  out.textContent = 'Subiendo…';
  const r = await syncFunnelEvents(storage);
  out.textContent =
    r.status === 'ok' ? ('Listo: ' + r.sent + ' conteos subidos. Ya no quedan pendientes en este aparato.') :
    r.status === 'sin-tabla' ? 'Todavía no se puede: falta aplicar la migración de la tabla «funnel_events» en Supabase (paso del fundador, ver la guía). Tus ' + r.kept + ' conteos siguen guardados aquí, no se perdió ninguno.' :
    r.status === 'sin-red' ? 'No hubo conexión o falta la configuración pública: tus ' + r.kept + ' conteos siguen guardados aquí para el próximo intento.' :
    'El servidor rechazó la subida: tus ' + r.kept + ' conteos siguen guardados aquí para reintentarlo.';
});
