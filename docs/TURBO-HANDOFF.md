# TURBO-HANDOFF

Leer `main` otra vez. No restaurar commits viejos. No hacer force push.

## Hecho

- `main` `278d60e` ya desplegó. El fallo del worker era el cuerpo de `Response` consumido dos veces.
- Se integró `turbo/fix-pages-and-engine` sin perder el experimento DDD.
- El mock de caché clona como Cache Storage y cubre desalojo y cuarentena.
- Connect Preview usa el mismo delta de WhatsApp y limpia la memoria al cerrar sesión.
- WhatsApp y CRM anotan un envío incierto. No lo reenvían.
- La cola idempotente respeta `notBefore`.
- Imágenes de grupo y adjuntos pasan por `preparePhoto`. El avatar sigue en `compactAvatar`.
- Diagnóstico solo dentro de `#adminView`, sin tokens.

## No hecho

- CRM, agenda, inventario y Connect no tienen cursor incremental. Hace falta SQL con RLS, no un `select` directo.
- No hay cola que reintente cobros, ventas ni WhatsApp.
- El modo sin conexión solo guarda el borrador del reply y bloquea el envío. No confirma nada.
- No hay medición de arranque ni prueba de navegador de esta versión.
- DDD sigue fuera de la distribución.

## Cómo seguir

```bash
node tests/turbo-worker.mjs
node tests/turbo-queue.mjs
node tests/turbo-delta.mjs
bash tests/run-modular.sh
```

Si Deploy falla, leer ese job antes de añadir funciones. El porcentaje de evidencia está en `docs/TURBO-STATUS.md`.
