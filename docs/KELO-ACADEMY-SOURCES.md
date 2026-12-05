# Academy — laboratorio de ingeniería inversa
Decisión del fundador, 2026-12-05 UTC: importar referencias autorizadas, descomponer sus piezas, integrarlas bajo contratos Evergreen y retirar solo las copias temporales cuando no sean dependencia de producción.
No instalar ni arrancar ninguna plataforma externa. Los diseños finales tienen identidad propia KELO; las vistas, CSS, componentes, contratos y lógica se auditan antes de adaptar. Los recursos visuales binarios, SVG, fuentes y marcas requieren verificación individual; se inventarían como omitidos hasta acreditar derechos. No se copiarán cursos o datos privados.

| Fuente fija | Archivos upstream (arbol Git) | Piezas a revisar |
|---|---:|---|
| [Headless LMS](https://github.com/mdwt/headless-lms/tree/9c484435e6b9d2a854eff91b0a6f740de3bf662b) | 2201 | API, contratos de progreso, permisos, editor |
| [Mentingo](https://github.com/Selleo/mentingo/tree/e09759f22a7edf17c03cc89a95d6f80bf3eff57d) | 7204 | tutor, examenes, certificados, automatizaciones |
| [Euron Open LMS](https://github.com/euron-sde-team/euron-open-lms/tree/612cbe22461c58b99e44ddf8413eb7b49fe7f5c6) | 871 | reproductor, evaluacion, comercio sandbox |
| [Euron Multi-Tenant](https://github.com/euron-sde-team/euron-open-multi-tenant-lms/tree/0ff040b89f0424e6070b71621ed914d4c9ca7eaf) | 2818 | administracion, autoría, certificados, multiempresa |
| [Paper LMS](https://github.com/kocherm/paper-lms/tree/543c3417892c3768a5d2a70a5e3cbe2f680623ee) | 685 | evaluaciones, rubricas, interoperabilidad |
| [EduFlow LMS](https://github.com/bastianstyle/EduFlow-LMS/tree/62df735a31eeff482bc0c221e57d46644e2facc4) | 90 | **Solo referencia**: arbol sin archivo de licencia; no redistribuir codigo ni recursos |
| [Lingo (duolingo-clone)](https://github.com/sanidhyy/duolingo-clone/tree/d55da9588f92f08b3c704bd7efbf0bf131c0e5ca) | MIT | Camino de aprendizaje, gamificacion, animaciones, botones 3D, ejercicios, rachas, celebraciones, UX movil |
| [LMS Front](https://github.com/guillermoscript/lms-front/tree/f7f2b6ad8efe93d992f7f965eb04171c31e27b6e) | MIT | Catalogo de cursos, panel estudiante, editor lecciones, reproductor, evaluaciones, certificados, panel profesores, interfaz comercial |
| [Ucademy](https://github.com/ICLIPTER/Ucademy/tree/a3e706015d3ec2a580fcff38d00fa9785fb6250f) | All rights reserved | **Solo referencia**: no redistribuir codigo. Administracion, estadisticas, tarjetas, marketplace, componentes visuales. |

Los cinco primeros + Lingo + LMS Front tienen LICENSE MIT comprobado por blob Git. Ucademy es proyecto privado (All rights reserved en README). El importador genera UPSTREAM.txt y KELO-INVENTORY.json por origen con SHA, archivos/huellas, omisiones y candidatos por motor. Excluye configuraciones sensibles, automatizacion upstream, archivos no regulares, binarios y recursos de derechos no verificados. Las rutas categorizadas son candidatos, no piezas integradas.

Workflow de importacion: .github/workflows/kelo-academy-import.yml (actualizado para incluir Lingo y LMS Front). Ejecutar via workflow_dispatch o push del script. SHA del commit de configuracion: 6395e7fb1487ab3579480bb3823c7693857eebe5.

## Primer inventario tecnico de rutas reales
- Headless: `adapters/db/src/queries/entitlements.ts` y `adapters/db/src/queries/entitlements.postgres.test.ts`.
- Mentingo: `apps/api/src/assistant/assistant-progress.ts`, `apps/api/src/automation-execution/catalog/quiz-attempt-graded.automation.ts`.
- Euron: `apps/api/src/domain/progress.ts`, `apps/api/src/domain/quiz.ts`, `apps/api/src/domain/entitlements.ts`.
- Euron Multi: `apps/admin-api/src/controllers/certificate-designer.controller.ts`, `apps/admin-api/src/controllers/quiz-analytics.controller.ts`.
- Paper: `internal/api/v1/handlers/quiz_submissions.go`, `internal/domain/models/quiz_question.go`.
- Lingo: componentes de camino de aprendizaje, gamificacion y animaciones en app/ y components/.
- LMS Front: catalogo, dashboard estudiante, editor y reproductor en app/[locale]/.

## Condicion para retirar las referencias
Por pieza: revisar licencia exacta, dependencias transitivas y seguridad, atribuir ruta upstream/SHA, adaptar a contratos de KELO, probar unitariamente y en navegador, comprobar que el runtime no importa del laboratorio. Conservar licencia y procedencia en la pieza integrada y el inventario duradero. No borrar otras tecnologias ni retirar ninguna copia antes de cumplir la condicion. Reversion por commits de Git, no reescritura de historia.

## Valor y limites
Sin nuevo servicio, suscripcion, cobros o gasto autorizado. Beneficiarios estudiantes/docentes; menor esfuerzo de desarrollo, sin alterar acceso gratuito minimo 80%. KPI: capacidades integradas y probadas, duplicacion evitada, activos con licencia individual, flujo interno sin salida. Riesgos: tamano del repositorio, dependencias, licencia de imagenes, componentes duplicados, cadenas de suministro. Importacion no equivale a integracion; se verifica el resultado de Actions antes de declarar exito.

Ensayo completo aislado (2026-12-05 UTC): 12.903 archivos de fuente y documentacion copiados de los cinco SHA fijados, 876 omisiones, huellas SHA-256 comprobadas; publicacion de snapshots en main pendiente de Actions.

## Integracion de piezas (2026-12-05)
Importacion remota 47547977457 PASS; commit 9ae302295af55bc54234eea92ffc0ecbbed302a2. Las cinco copias permanecen en laboratorio.
| Proyecto / commit fijado arriba | Archivos auditados | Pieza KELO |
|---|---|---|
| Euron Open LMS | `apps/api/src/domain/quiz.ts`, `apps/api/src/domain/progress.ts` | Adaptacion real de Fisher-Yates, evaluacion por instantanea, porcentaje truncado y racha; `site/academy/learning-tools.mjs`, con validaciones propias. No REGEX arbitrarias ni servidor externo. |
| Headless LMS | `apps/student/src/lib/progress.ts`, `apps/student/src/components/player/course-player.tsx` | Flujo de reanudar/navegar y progreso derivado, reimplementacion propia DOM/JS; no copia visual literal ni Next. |
| Paper LMS | `internal/service/rubric_service.go` | Modelo de criterios y suma de puntos reimplementado con limites y autoevaluacion explicita. |
| Mentingo | `apps/api/src/common/utils/certificate-renderer.ts`, `apps/api/src/courses/utils/course-progress-sql.ts` | Inspiracion: progreso derivado y exportacion aislada sin red; constancia local explicitamente no verificable; no se integra Puppeteer, servicios de certificados ni SQL. |
| Euron Multi Tenant | `apps/admin/src/components/lms-editor/sortable-curriculum.tsx` | Concepto de ordenacion de curriculo, reimplementado con botones tactiles accesibles; borrador/preview/export local. |
Avisos MIT completos junto al runtime: `site/academy/LICENSE-{EURON,HEADLESS,PAPER,MENTINGO,EURON-MULTI}.txt`. No se importan dependencias ni se ejecuta el contenido del laboratorio. Los disenos son nuevos KELO. Las correspondencias son adaptaciones de logica o inspiracion explicita, no cinco LMS integrados completos. Ningun recurso visual binario sin revision de derechos fue reutilizado.

### Piezas fase 2
- **Headless LMS**, `apps/student/src/lib/video-tracking.ts`: semilla posicion previa, continuidad de timeupdate, descarte de saltos y persistencia; adaptado a archivos locales y rangos unicos en `media.mjs`.
- **Euron Open LMS**, `apps/api/src/domain/progress.ts`, `apps/web/src/components/classroom/lecture-video.tsx`: limite temporal al avance reclamado y separacion de reproduccion vs aprobacion; adaptados, sin HLS ni servicios externos. `media-ui.mjs` usa APIs nativas y no copia marcas/recursos.
- **Mentingo**, `apps/api/src/assistant/assistant-progress.ts`: separacion explicita de operaciones de lectura de contexto educativo, inspiracion para `tutor.mjs`; reimplementacion acotada a una leccion con datos publicos y pregunta elegida. No extrae identificadores de estudiante ni herramientas de administracion.
- **KELO AI existente**: `site/core/kelo-ai-chat.js` puente de borrador por postMessage same-origin con relacion parent/child y ruta academy; no autoenvio ni copia de claves. `tutor-ui.mjs` reutiliza chat activo o iframe interno. No duplicar proveedor. Licencias MIT previas conservadas; sin activos visuales externos.

### UI Sources (2026-12-05)
- Lingo y LMS Front: MIT verificados. Workflow actualizado para importacion estatica. Catalogar camino de aprendizaje, gamificacion, catalogo, paneles y reproductor para despiece Evergreen.
- Ucademy: solo referencia (All rights reserved). Buscar alternativa MIT si se requieren componentes de admin/marketplace.

### UI harvest phase 2 (2026-12-05)
Componentes, iconos y animaciones de la Academia vienen de `packages/kelo-ui`, `kelo-assets` y `kelo-motion` (copias publicables en `site/shared/`). Orígenes por componente en `packages/*/NOTICE.md`: Euron Open LMS @612cbe22, Headless LMS @9c484435, Mentingo @e09759f2, Euron Multi-Tenant @0ff040b8 (MIT); Lucide vía pdfcraft @e98542a0 (ISC); iconos Tabler vía EmbedPDF @909b4f2b (MIT/Apache-2.0, solo geometría); Paper LMS @543c3417 solo como idea de diseño. Ilustraciones y paleta: propias de KELO.

- 2026-12-05 UTC — KeloLingo integrado en `site/lingo/` (y pestaña Academy): funciones y pantallas reescritas desde Lingo MIT @ d55da958; media de `public/` no copiada (derechos no revisados), sustituida por dibujos y sonidos propios. Atribución en `site/lingo/NOTICE.md`.
