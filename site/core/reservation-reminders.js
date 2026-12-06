// Reservation date rules and mobile Web Push enrollment, shared by the CRM.
export function localDateTime(date) {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 16);
}

/** Confirm the previous local calendar day at 10 AM, or immediately for a short-notice sale. */
export function reservationTimes(value, now = new Date()) {
  const sale = new Date(value);
  if (!Number.isFinite(sale.getTime()) || sale <= now) throw Error('Elige una fecha de venta futura.');
  const confirmation = new Date(sale);
  confirmation.setDate(confirmation.getDate() - 1);
  confirmation.setHours(10, 0, 0, 0);
  return { sale: sale.toISOString(), confirmation: new Date(Math.max(+confirmation, +now)).toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone };
}

/** Request permission directly from the button gesture, then enroll this browser with the signed-in user. */
export async function enableMobile({ key, subscribe, owner, isCurrent }) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    throw Error('En iPhone, añade KELO a la pantalla de inicio y ábrelo desde su icono.');
  }
  if (Notification.permission === 'denied') throw Error('Permite las notificaciones de KELO en Ajustes.');
  if (await Notification.requestPermission() !== 'granted') throw Error('No se concedió el permiso.');
  const registration = await navigator.serviceWorker.ready;
  const publicKey = await key();
  if (!isCurrent(owner)) throw Error('La sesión cambió.');
  const old = await registration.pushManager.getSubscription();
  const bytes = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(publicKey.length/4)*4,'=')), c => c.charCodeAt(0));
  const subscription = old || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
  if (!isCurrent(owner)) { await subscription.unsubscribe(); throw Error('La sesión cambió.'); }
  await subscribe(subscription.toJSON());
  return subscription.endpoint;
}

/** Unsubscribe before logout so a shared device stops receiving reminders. */
export async function disableMobile() {
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager?.getSubscription();
  if (subscription) await subscription.unsubscribe();
}
