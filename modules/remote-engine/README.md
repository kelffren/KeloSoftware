# KELO Remote Engine

Motor de escritorio remoto para KELO Business OS. El visor corre en el iPhone. El host, cuando esté en la computadora, publica la pantalla por WebRTC. La señalización es un contrato aparte para Render.

Leer `docs/INTEGRATION.md` antes de conectar Supabase o el botón de KELO Remote. El protocolo está en `docs/PROTOCOL.md`.

```sh
node --experimental-strip-types --test modules/remote-engine/tests/protocol.test.ts
node --experimental-strip-types modules/remote-engine/signaling-dev/main.ts
```

El segundo proceso escucha en `127.0.0.1:8787` y no sustituye al visor.
