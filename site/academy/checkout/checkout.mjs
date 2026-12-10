// Pantalla de checkout de «Inglés para Ganar Más» — el paso entre «quiero el curso» y el
// proveedor de pago. Guía rápida:
//   · Al abrir: anota «vista_oferta» en el embudo (funnel-events.mjs) con el origen (utm).
//   · Si el cobro está ACTIVADO (checkout-config.mjs → CHECKOUT_URL con el enlace del
//     fundador): el botón guarda la intención de pago y sale hacia el proveedor.
//   · Si NO está activado: lo dice tal cual y ofrece empezar el curso gratis mientras
//     tanto. Nunca simula un pago ni marca a nadie como pagado (misma regla que ya sigue
//     landing-engine/checkout.mjs).
import { recordEvent, sessionId, firstChargeDate } from '../funnel-events.mjs';
import { CHECKOUT_URL, OFFER, checkoutReady, writePendingIntent } from '../checkout-config.mjs';

const storage = localStorage;
const zone = document.getElementById('zone');
const fmtDate = d => d.toLocaleDateString('es-US', { day: 'numeric', month: 'long', year: 'numeric' });
document.getElementById('chargeDate').textContent = fmtDate(firstChargeDate(Date.now()));

const origen = new URLSearchParams(location.search).get('origen') || 'checkout';
recordEvent(storage, 'vista_oferta', { source: origen }, { search: location.search });

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

if (checkoutReady()) {
  const go = el('button', 'btn btn-go', 'Ir a pagar $1 de forma segura');
  go.addEventListener('click', () => {
    go.disabled = true; go.textContent = 'Abriendo el pago seguro…';
    recordEvent(storage, 'clic_empezar', { source: origen }, { search: location.search });
    writePendingIntent(storage, { session: sessionId(storage) });
    const u = new URL(CHECKOUT_URL);
    // La sesión anónima viaja como referencia para poder unir pago ↔ embudo en el servidor.
    if (!u.searchParams.has('client_reference_id')) u.searchParams.set('client_reference_id', sessionId(storage));
    location.href = u.href;
  });
  zone.append(go, el('p', 'fine', 'El pago lo procesa el proveedor seguro. KELO nunca ve ni guarda los datos de tu tarjeta.'));
} else {
  // Cobro aún no activado por el fundador: honestidad primero, curso gratis mientras tanto.
  const note = el('div', 'notice');
  note.append(el('strong', '', 'El pago todavía no está activo. '),
    document.createTextNode('Estamos terminando de conectar el pago seguro: hoy no se te cobrará nada. Mientras tanto, puedes empezar el curso gratis.'));
  const start = el('a', 'btn btn-go', 'Empezar el curso gratis mientras tanto');
  start.href = '../?view=ganar-mas';
  start.addEventListener('click', () => recordEvent(storage, 'clic_empezar', { source: 'checkout-sin-activar' }, { search: location.search }));
  const back = el('a', 'btn btn-ghost', 'Volver a la oferta');
  back.href = './cancelado.html';
  zone.append(note, start, back);
}
