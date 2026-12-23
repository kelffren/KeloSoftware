# Campaña cupón por suscripción (orden fundador 2026-12-22 20:33 ET)

Correo ÚNICO a los leads de KeloBiblioteca que pidieron el libro gratis
con `marketing_consent=true` y sin baja: cupón **SUSCRITOKELO** para el
curso «Inglés para Ganar Más» gratis cuando esté listo. Condición única
declarada: pulsar https://www.youtube.com/@keloenglish?sub_confirmation=1
y luego «Suscribirse». Asunto aprobado: «Tu cupón para mi curso de inglés
GRATIS está en este correo».

En `src/library/sequence.mjs` (mismo motor, sin migración nueva):
- Idempotencia en `library_sequence_sends` con step=8 (tabla admite
  1..20; videos = 1..7, el tick de videos nunca toca el 8). Quien ya lo
  recibió no lo recibe otra vez; fallos reintentables hasta 3 intentos.
- Solo consentimiento, baja respetada (enlace firmado + STOP), tope
  80/día compartido, anti-colisión: si hoy salió un correo de secuencia
  a ese lead, se salta y se cuenta en `corridosAnticolision`.
- Sin píxel de apertura (el token de apertura solo firma pasos 1..7).
- Disparo manual admin (endpoints de abajo) Y auto-disparo único desde
  dentro del servidor (`couponAutoTick`, ver «Ruta automática»).

## Ruta automática (orden fundador 2026-12-22, sin Shell ni ADMIN_KEY)
La Shell de Render no existe en el plan Free y la ADMIN_KEY vive solo en
el entorno de Render: nadie puede llamar a los endpoints admin desde
fuera sin exponerla. Por eso el propio servidor se dispara a sí mismo:
- `mountSequence` monta el motor con `couponAutoFire:true` por defecto;
  el scheduler ya existente llama a `tick()` a los 20 s del arranque y
  cada 15 min (así corre la secuencia en el plan Free).
- En cada tick, `couponAutoTick` comprueba la guarda durable: si en
  `library_sequence_sends` existe CUALQUIER fila step=8, la campaña ya
  salió y no hace nada nunca más.
- Si no existe: (1) prueba al fundador `kelffrencc@gmail.com` SIN
  registrar (`testCouponSend`); (2) solo si la prueba sale, la ronda a
  elegibles reutilizando `sendCouponCampaign` (la misma función del
  disparo manual; anti-colisión y tope compartidos). El tick de videos
  respeta el cupón en sentido inverso: si el step=8 salió hoy a un lead,
  su video de hoy se corre.
- Si la prueba al fundador falla: NO hay ronda, el intento queda en el
  log de Render (`[cupon-auto] ronda BLOQUEADA`) y el proceso no
  reintenta; un redeploy/restart es el reintento. No se marca step=8.
- Verificación tras el deploy (sin claves ni direcciones): conteo
  agregado en Supabase de `library_sequence_sends` con step=8 por
  status (sent/failed), como los conteos del 2026-12-13/16, y el correo
  de prueba en la bandeja del fundador.

## Activación y envío manual (respaldo, en este orden)
1. Render `kelo-software-inbox`: Manual Deploy → Deploy latest commit.
   Con la ruta automática basta este paso: el primer tick dispara.
2. Prueba al fundador (admin):
   `POST /library-api/coupon/test` `{"email":"kelffrencc@gmail.com"}`
   y mirar el correo como alumno real (asunto, enlace, cupón, baja).
3. Estado previo (admin): `GET /library-api/coupon/status`
   (elegibles/enviados=0 la primera vez).
4. Envío real (admin): `POST /library-api/coupon/send` → verificar
   `enviados/fallidos/yaEnviados/corridosAnticolision` en la respuesta
   y repetir `GET /library-api/coupon/status`.

Rollback: revertir el PR y redesplegar Render; las filas step=8 quedan
sin uso y no afectan a la secuencia de videos.
