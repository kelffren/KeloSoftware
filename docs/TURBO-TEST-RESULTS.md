# TURBO-TEST-RESULTS

Fecha: 2026-11-30 UTC
Entorno: Node en el workspace de integración, no el runner de GitHub.
Commit de referencia antes de publicar: merge local de `278d60e` y `5264783`.

| Prueba | Resultado |
|---|---|
| tests/turbo-worker.mjs | PASS (delta cero, corrupción, rollback, desalojo, cuarentena) |
| tests/turbo-message-sync.mjs | PASS |
| tests/turbo-delta.mjs | PASS |
| tests/turbo-read-queue.mjs | PASS |
| tests/turbo-queue.mjs | PASS (incluye espera `notBefore`) |
| tests/turbo-leader.mjs | PASS |
| tests/turbo-resources.mjs | PASS |
| tests/turbo-api.mjs | PASS ambos clientes |
| tests/ddd-chunk.mjs | PASS |
| tests/run-modular.sh | PASS |
| Playwright / navegador real | NO EJECUTADO |
| Guardian en GitHub Actions | PASS en run 46331459131 |
| Sitio publicado | PASS de archivos: HTML 200, build `ad1b322616b533b63cf85e20a3c765f3a896be53`, `sw.js` con cuarentena |
| Arranque < 500 ms | NO MEDIDO |

CI anterior ya verificada, no de este árbol: Deploy [46327131913](https://github.com/kelffren/KeloSoftware/actions/runs/46327131913) success en `278d60e`. El fallo [46326893080](https://github.com/kelffren/KeloSoftware/actions/runs/46326893080) quedó atrás.
