// Retorno de pago EXITOSO de «Inglés para Ganar Más» — aquí, y solo aquí, nace un alumno
// «de pago verificado». Reglas (checkout-config.mjs):
//   · classifyReturn exige el id de sesión que el proveedor pone en la URL (cs_live_/cs_test_)
//     Y la intención de pago que este navegador guardó al pulsar «Ir a pagar».
//   · Si algo falta: NO se inscribe el curso como pagado, NO se anota la prueba, y la página
//     lo dice claro. Un clic o una URL escrita a mano nunca marcan pagado a nadie.
//   · Si todo cuadra: se anota «inicio_prueba» una sola vez por sesión de pago, se guarda el
//     inicio de la prueba (para los avisos de los días 5 y 6) y se inscribe el curso en
//     «Mis cursos» con la fuente nueva 'paid-verified' (distinta de 'paid', que solo
//     significa «entró a ver el curso de pago» y nunca afirmó un cobro).
import { recordEvent, writeTrial, readTrial, firstChargeDate } from '../funnel-events.mjs';
import { classifyReturn, readPendingIntent, clearPendingIntent, OFFER } from '../checkout-config.mjs';

const storage = localStorage;
const zone = document.getElementById('zone');
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const fmtDate = d => d.toLocaleDateString('es-US', { day: 'numeric', month: 'long', year: 'numeric' });

const verdict = classifyReturn(location.search, readPendingIntent(storage));

if (!verdict.ok) {
  zone.replaceChildren(
    el('h1', '', 'No pudimos confirmar tu pago'),
    el('p', 'sub', 'Volviste a esta página sin una confirmación válida del proveedor de pago (' + verdict.reason + '), así que no hemos activado ninguna prueba ni te hemos inscrito como alumno de pago. Si acabas de pagar y ves un cargo de $1 en tu tarjeta, escríbenos desde la app y lo resolvemos contigo.'),
  );
  const a = el('a', 'btn', 'Ir al curso'); a.href = '../?view=ganar-mas'; zone.append(a);
} else {
  clearPendingIntent(storage);
  const already = readTrial(storage)?.checkoutSession === verdict.checkoutSession;
  const startedAt = already ? readTrial(storage).startedAt : Date.now();
  if (!already) {
    writeTrial(storage, { startedAt, checkoutSession: verdict.checkoutSession });
    recordEvent(storage, 'inicio_prueba', { source: 'retorno-pago-verificado' }, { search: location.search });
    try {
      const mc = await import('../my-courses.mjs');
      const items = mc.readEnrollments(storage);
      if (!mc.isEnrolled(items, OFFER.courseId) || items.find(e => e.id === OFFER.courseId)?.source !== 'paid-verified') {
        const base = items.filter(e => e.id !== OFFER.courseId);
        mc.writeEnrollments(storage, mc.enroll(base, OFFER.courseId, { source: 'paid-verified', now: startedAt }));
      }
    } catch { /* «Mis cursos» es un extra: la prueba ya quedó anotada aunque esto falle */ }
  }
  zone.replaceChildren(
    el('h1', '', '¡Ya estás dentro! Tu prueba de $1 empezó hoy'),
    el('p', 'sub', 'Tienes 7 días con todo «Inglés para Ganar Más». El ' + fmtDate(firstChargeDate(startedAt)) + ' se cobran $30 automáticamente y sigues sin hacer nada. Te avisaremos dentro de la app en los días 5 y 6, antes de ese cobro. Cancela en 1 clic cuando quieras: sin permanencia.'),
  );
  const card = el('div', 'card');
  card.append(el('strong', '', 'Tu curso ya está en «Mis cursos» como alumno de pago verificado.'));
  const a = el('a', 'btn', 'Empezar mi día 1 ahora'); a.href = '../?view=ganar-mas';
  zone.append(card, a);
}
