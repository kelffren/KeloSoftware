/**
 * Configuración del Piloto 10 (decisión del fundador, 2026-12-09 21:46 EST):
 * probar primero con 10 alumnos en modo gratuito; la infraestructura de pago
 * (TURN propio primero) se paga después, cuando los alumnos paguen.
 * Este módulo es la fuente de verdad ejecutable de PILOT-10.md: si el protocolo
 * cambia, se cambia aquí y los tests lo verifican.
 */
import { KeloVoiceError } from '../../shared/engines/local-voice/errors.mjs';

export const PILOT = {
  students: 10,
  roomSize: 2, // salas de 2 hasta medir rendimiento (spec §15); grupos = Fase 7
  sessionProgressionMinutes: [5, 15, 30], // spec §22
  inviteTtlMinutes: 15,
  paidInfrastructure: 'none-activated', // $0: sin TURN propio, sin Render nuevo, sin APIs
  paidTrigger: 'Cuando haya alumnos de pago, el primer gasto autorizado a evaluar es un TURN propio (coturn o servicio TURN), antes que cualquier otra infraestructura.',
  deviceMatrixMinimum: ['iphone-safari', 'android-mid', 'windows-chrome'],
  modelDownloadMB: { whisperTiny: 65, opusMtEsEn: 113 }, // primera carga; ver MODELS.md (tamaños publicados, no re-medidos)
};

/** Forma las parejas del piloto. Exige exactamente el número configurado de alumnos. */
export function buildPairs(studentIds, { expected = PILOT.students, roomSize = PILOT.roomSize } = {}) {
  if (!Array.isArray(studentIds) || studentIds.length !== expected)
    throw new KeloVoiceError('PILOT_CONFIG', `el piloto es de exactamente ${expected} alumnos; recibidos: ${studentIds?.length ?? 0}`);
  if (new Set(studentIds).size !== studentIds.length)
    throw new KeloVoiceError('PILOT_CONFIG', 'alumnos duplicados: cada alumno entra una sola vez');
  const pairs = [];
  for (let i = 0; i < studentIds.length; i += roomSize) pairs.push(studentIds.slice(i, i + roomSize));
  return pairs; // 10 alumnos / salas de 2 = 5 parejas
}

/** Roles de una sesión y su intercambio: A habla ES y B escucha EN; a mitad de sesión, al revés. */
export function sessionRoles(pair, { swap = false } = {}) {
  const [a, b] = pair;
  return swap
    ? [{ student: b, speaks: 'es', listens: 'en' }, { student: a, speaks: 'en', listens: 'es' }]
    : [{ student: a, speaks: 'es', listens: 'en' }, { student: b, speaks: 'en', listens: 'es' }];
}
