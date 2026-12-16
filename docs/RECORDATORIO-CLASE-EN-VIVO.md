# Recordatorio clase en vivo por correo (orden fundador 2026-12-16 10:14 ET)

Cada 3 días a las 7:30 PM ET (ventana 7:30–8:29 PM), invitación a la clase
en vivo de las 8:00 PM ET. Primer ciclo: 2026-12-16. Concentración: UN solo
destino, YouTube en vivo, por el código propio
`https://go.keloacademy.com/go/correo-clase-vivo` (BD del OVH; reapuntable a
Kick sin tocar correos ya enviados). Clics en
`https://go.keloacademy.com/links/resumen` (código `correo-clase-vivo`).

Reglas en `src/library/sequence.mjs` (mismo motor que la secuencia de videos):
- Solo `marketing_consent=true`, baja respetada, tono persona-real «tilín»,
  asunto en minúscula, sin emojis ni urgencia falsa, firma Kelffren, P.D.
- 6 variantes rotando escena (restaurante, jefe, banco, doctor, apartamento,
  escuela), una por ciclo: nunca el mismo mensaje dos ciclos seguidos.
- Anti-colisión: si ese día salió un correo de la secuencia de videos a ese
  lead, el recordatorio se corre al día siguiente 7:30 PM ET. Nunca dos
  correos de secuencia el mismo día a la misma persona.
- Puerta de directo vivo: antes de enviar se comprueba que
  youtube.com/@keloenglish/live está realmente en vivo (`isLive`); si no,
  se salta la ventana y queda el motivo en status (`ultimoSalto`), sin
  despertar agente. Idempotente por lead+ciclo
  (`library_live_reminder_sends`), tope diario compartido 80/día.
- Sin la migración aplicada degrada honesto (`tabla_no_aplicada`): no envía
  nada a ciegas y la secuencia de videos sigue igual.

## Activación (en este orden)
1. Supabase SQL editor: aplicar
   `supabase/migrations/20261216103000_library_live_reminder.sql`.
2. Render `kelo-software-inbox`: Manual Deploy → Deploy latest commit.
3. Prueba al fundador: `POST /library-api/live-reminder/test`
   `{"email":"kelffrencc@gmail.com","variant":1}` (admin).
4. Verificar `GET /library-api/live-reminder/status` (admin): elegibles,
   tablaAplicada true, próximo envío 7:30 PM ET del ciclo.

Rollback: revertir el PR y redesplegar Render; la tabla puede quedarse sin
uso sin romper nada. El código go/correo-clase-vivo se reapunta o se borra
en la BD del OVH (`tracking_links`).
