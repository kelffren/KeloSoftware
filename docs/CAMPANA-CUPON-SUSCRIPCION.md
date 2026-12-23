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
- Disparo SOLO manual admin; nunca entra en el tick automático.

## Activación y envío (en este orden)
1. Render `kelo-software-inbox`: Manual Deploy → Deploy latest commit.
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
