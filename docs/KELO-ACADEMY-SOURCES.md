# Academy — laboratorio de ingeniería inversa
Decisión del fundador, 2026-12-05 UTC: importar referencias autorizadas, descomponer sus piezas, integrarlas bajo contratos Evergreen y retirar solo las copias temporales cuando no sean dependencia de producción.
No instalar ni arrancar ninguna plataforma externa. Los diseños finales tienen identidad propia KELO; las vistas, CSS, componentes, contratos y lógica se auditan antes de adaptar. Los recursos visuales binarios, SVG, fuentes y marcas requieren verificación individual; se inventarían como omitidos hasta acreditar derechos. No se copiarán cursos o datos privados.

| Fuente fija | Archivos upstream (árbol Git) | Piezas a revisar |
|---|---:|---|
| [Headless LMS](https://github.com/mdwt/headless-lms/tree/9c484435e6b9d2a854eff91b0a6f740de3bf662b) | 2201 | API, contratos de progreso, permisos, editor |
| [Mentingo](https://github.com/Selleo/mentingo/tree/e09759f22a7edf17c03cc89a95d6f80bf3eff57d) | 7204 | tutor, exámenes, certificados, automatizaciones |
| [Euron Open LMS](https://github.com/euron-sde-team/euron-open-lms/tree/612cbe22461c58b99e44ddf8413eb7b49fe7f5c6) | 871 | reproductor, evaluación, comercio sandbox |
| [Euron Multi-Tenant](https://github.com/euron-sde-team/euron-open-multi-tenant-lms/tree/0ff040b89f0424e6070b71621ed914d4c9ca7eaf) | 2818 | administración, autoría, certificados, multiempresa |
| [Paper LMS](https://github.com/kocherm/paper-lms/tree/543c3417892c3768a5d2a70a5e3cbe2f680623ee) | 685 | evaluaciones, rúbricas, interoperabilidad |
| [EduFlow LMS](https://github.com/bastianstyle/EduFlow-LMS/tree/62df735a31eeff482bc0c221e57d46644e2facc4) | 90 | **Solo referencia**: árbol sin archivo de licencia; no redistribuir código ni recursos |

Los cinco primeros tienen LICENSE MIT comprobado por blob Git. El árbol suma 13.779 archivos upstream, no es un conteo de archivos importados. El importador genera UPSTREAM.txt y KELO-INVENTORY.json por origen con SHA, archivos/huellas, omisiones y candidatos por motor. Excluye configuraciones sensibles, automatización upstream, archivos no regulares, binarios y recursos de derechos no verificados. Las rutas categorizadas son candidatos, no piezas integradas.

## Primer inventario técnico de rutas reales
- Headless: `adapters/db/src/queries/entitlements.ts` y `adapters/db/src/queries/entitlements.postgres.test.ts`.
- Mentingo: `apps/api/src/assistant/assistant-progress.ts`, `apps/api/src/automation-execution/catalog/quiz-attempt-graded.automation.ts`.
- Euron: `apps/api/src/domain/progress.ts`, `apps/api/src/domain/quiz.ts`, `apps/api/src/domain/entitlements.ts`.
- Euron Multi: `apps/admin-api/src/controllers/certificate-designer.controller.ts`, `apps/admin-api/src/controllers/quiz-analytics.controller.ts`.
- Paper: `internal/api/v1/handlers/quiz_submissions.go`, `internal/domain/models/quiz_question.go`.

## Condición para retirar las referencias
Por pieza: revisar licencia exacta, dependencias transitivas y seguridad, atribuir ruta upstream/SHA, adaptar a contratos de KELO, probar unitariamente y en navegador, comprobar que el runtime no importa del laboratorio. Conservar licencia y procedencia en la pieza integrada y el inventario duradero. No borrar otras tecnologías ni retirar ninguna copia antes de cumplir la condición. Reversión por commits de Git, no reescritura de historia.

## Valor y límites
Sin nuevo servicio, suscripción, cobros o gasto autorizado. Beneficiarios estudiantes/docentes; menor esfuerzo de desarrollo, sin alterar acceso gratuito mínimo 80%. KPI: capacidades integradas y probadas, duplicación evitada, activos con licencia individual, flujo interno sin salida. Riesgos: tamaño del repositorio, dependencias, licencia de imágenes, componentes duplicados, cadenas de suministro. Importación no equivale a integración; se verifica el resultado de Actions antes de declarar éxito.

Ensayo completo aislado (2026-12-05 UTC): 12.903 archivos de fuente y documentación copiados de los cinco SHA fijados, 876 omisiones, huellas SHA-256 comprobadas; publicación de snapshots en main pendiente de Actions.

## Integración de piezas (2026-12-05)
Importación remota 47547977457 PASS; commit 9ae302295af55bc54234eea92ffc0ecbbed302a2. Las cinco copias permanecen en laboratorio.
| Proyecto / commit fijado arriba | Archivos auditados | Pieza KELO |
|---|---|---|
| Euron Open LMS | `apps/api/src/domain/quiz.ts`, `apps/api/src/domain/progress.ts` | Adaptación real de Fisher-Yates, evaluación por instantánea, porcentaje truncado y racha; `site/academy/learning-tools.mjs`, con validaciones propias. No REGEX arbitrarias ni servidor externo. |
| Headless LMS | `apps/student/src/lib/progress.ts`, `apps/student/src/components/player/course-player.tsx` | Flujo de reanudar/navegar y progreso derivado, reimplementación propia DOM/JS; no copia visual literal ni Next. |
| Paper LMS | `internal/service/rubric_service.go` | Modelo de criterios y suma de puntos reimplementado con límites y autoevaluación explícita. |
| Mentingo | `apps/api/src/common/utils/certificate-renderer.ts`, `apps/api/src/courses/utils/course-progress-sql.ts` | Inspiración: progreso derivado y exportación aislada sin red; constancia local explícitamente no verificable; no se integra Puppeteer, servicios de certificados ni SQL. |
| Euron Multi Tenant | `apps/admin/src/components/lms-editor/sortable-curriculum.tsx` | Concepto de ordenación de currículo, reimplementado con botones táctiles accesibles; borrador/preview/export local. |
Avisos MIT completos junto al runtime: `site/academy/LICENSE-{EURON,HEADLESS,PAPER,MENTINGO,EURON-MULTI}.txt`. No se importan dependencias ni se ejecuta el contenido del laboratorio. Los diseños son nuevos KELO. Las correspondencias son adaptaciones de lógica o inspiración explícita, no cinco LMS integrados completos. Ningún recurso visual binario sin revisión de derechos fue reutilizado.

### Piezas fase 2
- **Headless LMS**, `apps/student/src/lib/video-tracking.ts`: semilla posición previa, continuidad de timeupdate, descarte de saltos y persistencia; adaptado a archivos locales y rangos únicos en `media.mjs`.
- **Euron Open LMS**, `apps/api/src/domain/progress.ts`, `apps/web/src/components/classroom/lecture-video.tsx`: límite temporal al avance reclamado y separación de reproducción vs aprobación; adaptados, sin HLS ni servicios externos. `media-ui.mjs` usa APIs nativas y no copia marcas/recursos.
- **Mentingo**, `apps/api/src/assistant/assistant-progress.ts`: separación explícita de operaciones de lectura de contexto educativo, inspiración para `tutor.mjs`; reimplementación acotada a una lección con datos públicos y pregunta elegida. No extrae identificadores de estudiante ni herramientas de administración.
- **KELO AI existente**: `site/core/kelo-ai-chat.js` puente de borrador por postMessage same-origin con relación parent/child y ruta academy; no autoenvío ni copia de claves. `tutor-ui.mjs` reutiliza chat activo o iframe interno. No duplicar proveedor. Licencias MIT previas conservadas; sin activos visuales externos.
