# Correos y panel sin Render dormido

Orden del fundador 2026-12-13: ningún clic visible espera a Render.

| Superficie | Antes | Ahora |
|---|---|---|
| Video en correo | YouTube directo | YouTube directo |
| Descarga libro | Render `/track/download` | Página estática `kelobiblioteca/descargar.html` → PDF al instante + beacon |
| Baja | Render `/unsubscribe` | Página estática `kelobiblioteca/baja.html` → Edge Function confirma |
| Píxel apertura | Render `/sequence/open` | Edge Function Supabase `kelo-library?action=open` |
| Panel KELO en vivo | Render count/status/kick | RPC `kelo_library_panel()` + Edge `?action=kick` |
| Formulario libro | esperaba POST Render | libro en pantalla al instante; registro/correo en 2º plano |
| Enlace entrega correo | esperaba Render | se abre en local; descarga por `descargar.html?entrega=` |

Compatibilidad: las rutas Render viejas se quedan como respaldo para correos
ya enviados. Ningún enlace nuevo apunta a Render (respaldo del panel solo si
la migración/Edge aún no están activadas, con timeout corto de 6 s).

## Activación (en este orden)
1. Supabase SQL editor: aplicar
   `supabase/migrations/20261213130000_kelo_library_panel.sql` y
   `supabase/migrations/20261213140000_kelo_library_secret.sql` (secreto
   compartido generado por SQL en tabla privada; nadie copia ni pega
   claves — orden del fundador 2026-12-13, Render descartado para esto).
2. Supabase Edge Functions: crear/desplegar `kelo-library` con el código de
   `supabase/functions/kelo-library/index.ts`, **Verify JWT: OFF**. Sin
   secretos que pegar: la función lee el secreto de la tabla con service
   role. El motor firmante lee la misma tabla; el secreto de entorno solo
   verifica tokens viejos ya enviados.
3. Render `kelo-software-inbox`: Manual Deploy → Deploy latest commit
   (para que la secuencia genere los enlaces nuevos). Sin tocar variables.
   Si existiera `SEQUENCE_PUBLIC_URL` en Render, ya no se usa: las variables
   nuevas opcionales son `SEQUENCE_PAGES_URL` y `SEQUENCE_EDGE_URL`.

Rollback: revertir el PR y redesplegar Render; la RPC y la Edge Function
pueden quedarse sin uso sin romper nada.
