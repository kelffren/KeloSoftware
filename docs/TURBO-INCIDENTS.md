# TURBO-INCIDENTS

## 2026-11-30 Pages bloqueado en fd15795

- Run: 46326893080, conclusión failure, deploy omitido.
- Causa confirmada por el arreglo posterior, no por una suposición nueva: el mock guardaba el mismo `Response` y el worker leía el cuerpo otra vez.
- Corrección publicada: `278d60e`, run 46327131913 success.
- La rama `turbo/fix-pages-and-engine` no contenía ese arreglo y por eso no se publicó tal cual.

## 2026-11-30 integración

- Un solo conflicto: `tests/turbo-worker.mjs`.
- Resolución: conservar desalojo y cuarentena, y clonar el `Response` almacenado.
- Producción de este merge: archivos publicados en Pages. Run 46331459131 success. El comportamiento con un vendedor real sigue sin probarse.

