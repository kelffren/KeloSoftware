# KELO · Continuidad de producción · 2026-12-12 UTC

Codex · 20261212-codex-production-a92e · [PR 319](https://github.com/kelffren/KeloSoftware/pull/319) · BLOCKED

Base limpia cf0e57f0ad20eb914067db944f56d0de90449de3, también observada en kelo-build de Pages al inicio. 312 ramas remotas. START faa1c213 publicado antes de editar. [Producto 7ffffe0c](https://github.com/kelffren/KeloSoftware/commit/7ffffe0c) · [Pruebas e inventario f9753e52](https://github.com/kelffren/KeloSoftware/commit/f9753e52) · [Actualizaciones ce08e2c5](https://github.com/kelffren/KeloSoftware/commit/ce08e2c5). Sin migraciones, cobros, envíos ni cambios de precio. El fundador autorizó publicar en main. Su push dispara Pages. Comparar version.json y meta kelo-build con el SHA del despliegue antes de atribuir resultados al sitio.

## Inventario y evidencia

[Inventario inicial](inventario-produccion.tsv) generado con python scripts/inventario-produccion.py. 1294 filas, 67 páginas HTML, 11 vistas de rueda y 1216 elementos declarados, incluidos 891 enlaces, 229 botones y 14 formularios. Excluye salida generada de oficina y vendor. Los destinos externos se omiten. Es un índice de código, puede incluir plantillas y duplicados. No mide cobertura de sesión ni descubre todos los controles creados por JS. Las pruebas se cuentan por separado en [production-mobile.cjs](../tests/production-mobile.cjs). Chromium 390×844 con movimiento reducido y red externa bloqueada. Solo invitados y DOM sintético.

| Trayecto y origen en /KeloSoftware/ | Implementación | Esperado y observado localmente | Estado |
|---|---|---|---|
| academy/?view=timerush → volver | academy/app.mjs preloadGame, show | En base había dos documentos Academy. Tras 10 entradas directas queda Clase, una barra y cero iframes. Desde WordRush vuelve a ese juego 10 veces en el mismo documento | Comprobado para esos orígenes |
| Clase → presentación → cerrar → volver a entrar | ganar-mas-ui.mjs ganarMasCover, app.mjs openGanarMasCover | Cerrar no crea lista. Empezar gratis escribe una inscripción free. No se tocan las antiguas ni se otorgan derechos por source | Comprobado |
| Cursos → Inglés para atención al cliente → añadir → volver | app.mjs captureList, returnToList | Conserva búsqueda. Mis cursos → temario → lección → temario → lista conserva la búsqueda. Mi aprendizaje → temario vuelve a su título | Comprobado con botones propios |
| Biblioteca → tres fichas → muestra → volver | explore.mjs libraryScreen, app.mjs openLibraryReader, biblioteca/index.html selectTab | codigo, mapa y escucha dan tres textos distintos. Enlace directo recargado conduce al formulario del título correcto y Atrás recupera la muestra | Comprobado hasta formulario |
| Inicio vendedor → Equipo | dashboard/dashboard.js wireActions | Dos botones auténticos del HTML llaman una vez cada uno a un destino simulado | Aislado, sesión pendiente |
| Repaso oral | explore-model.mjs lingoContinue | lessonStates, lessonsDone y exerciseDone de v3. Responder actualiza porcentaje y completar pasa a segunda lección | Prueba de modelo |
| Actualización instalada | scripts/kelo-update-manifest.mjs, sw.js, pwa-update.js | 836 archivos locales, 12960994 bytes, 119 mjs y cuatro JSON públicos. Recarga con confirmación. La compilación CI añade artefactos | Generación y worker simulado |

PDF locales revisados con pdfinfo, 120 páginas Código, 138 Mapa y 57 Secreto. Falta verificar descarga desde entrega. En Business las capacidades opcionales permanecen apagadas sin los atributos data-social-login y data-crm-checkout. No activarlas hasta conectar proveedores y retirar los mensajes de desconexión. En Library los enlaces de invitado llevan al aprendizaje local.

## Repetición

Node 24.22.3. Instalar dependencias con npm ci en raíz y en modules/virtual-office. Para el navegador instalar Playwright en el entorno de pruebas y configurar CHROMIUM si difiere de /usr/bin/chromium. Usar una copia temporal para las compilaciones que escriben site/oficina o estampan HTML.

```sh
BASE_SHA=cf0e57f0ad20eb914067db944f56d0de90449de3
node --check server.mjs
node --test tests/*.test.mjs
npm --prefix packages/kelo-core test
npm --prefix modules/virtual-office test
npm --prefix modules/virtual-office run build
node scripts/sync-kelo-shared.mjs --check
node scripts/agent-ledger.mjs verify
node scripts/agent-ledger.mjs check "$BASE_SHA"
web=$(mktemp -d)
ln -s "$PWD/site" "$web/KeloSoftware"
python -m http.server 8091 --bind 127.0.0.1 --directory "$web" &
pid=$!
node tests/production-mobile.cjs
kill "$pid"
```

Servidor sintaxis OK. Core 26/26, oficina 154/154 y build OK. Se descartó la salida generada local. Se conservaron video e ia en packages/kelo-assets y se sincronizó site/shared. Pasaron meet-float, turbo-message-sync, turbo-delta, turbo-read-queue, turbo-queue, turbo-leader, turbo-resources, turbo-api, turbo-worker y ddd-chunk. Worker simulado cubre corrupción, reintento, objeto perdido, reversión, cuarentena y cliente activo.

Suite base con dependencias 764/780. Final 810/818. Cambió el total porque ahora cargan módulos antes rotos. Ocho fallos por resolver sin borrar afirmaciones.

1. academy-icons.test.mjs:53 espera retrato en Business que usa icon-academy-v7. Contrastar con diseño aprobado.
2. kelolingo-v5.test.mjs:178 exige ux-4 y el HTML carga escena-v1. lingo.test.mjs importa contratos anteriores COURSES y LEGACY_CHALLENGES. Migrar la prueba preservando equivalencia y cobertura de datos antiguos.
3. pvp-kelffren.test.mjs:83,202,217,231. Contrastar primer fallo, ring, sombra y cámara lenta con la dirección artística vigente. No cambiar reglas.
4. visual-extract.test.mjs:118 no encuentra quarantine/visual/mentingo/apps/web/e2e/data/curriculum/files/content-image.png. Antes fallaba al importar. Verificar procedencia y licencia antes de restaurar. scripts/visual/lingo-recordings.json conserva las frases de audio v2 derivadas de e95c25e. La voz v3 usa el navegador.

Ledger global verify y check fallan incluso en base por 20261206-muse-academy-cinematic-english-05/0002 sin PASS. No modificar eventos ni relajar validación. Se usó append sobre directorio temporal con solo nuestra cadena y se copiaron eventos nuevos. Para continuar, abrir otra tarea referenciando este BLOCKED. Resolver gobernanza histórica con el responsable del repositorio.

## Veredicto y siguiente trabajo en orden

Ningún producto cumple todavía los requisitos de candidato. Publicar código no habilita ventas.

1. **Business interno bloqueado.** Equipo aislado pasa. Probar candidato, aprobación, dos vendedores y admin en entorno sintético. Verificar ocho vistas, menú y cierre exterior, asignación, borrador, respuesta única, agenda, zonas horarias, reservas y métricas. Probar expiración, reconexión y salida.
2. **Business externo bloqueado.** Faltan aislamiento entre organizaciones en servidor y Supabase, denegación por recurso, prueba de restauración, diagnóstico y soporte. Probar Oficina, llamada, chat, teléfono, IA, recursos y transferencia con permisos concedidos y denegados.
3. **Academy gratuita bloqueada.** Mantener la oferta gratuita y comprobar el mínimo del 80 %. Completar ciclo de actividad, error, corrección y reanudación. Validar historial nativo, foco tras reordenar, scroll, tarjetas actualizadas, quitar sin perder progreso, audio y temporizadores, RPG, Lingo, Tok y teléfono anidado. La URL de sección usa replaceState, aún falta historial de detalles. Resolver los fallos anteriores.
4. **Academy de pago bloqueada.** CHECKOUT_URL vacío. Los PR 221 y 315 siguen independientes. Conciliar product.json, ficha y campaña antes de activar. Confirmar proveedor de ensayo y oferta con fundador. Implementar y probar confirmación en servidor, idempotencia, rechazo, pagos tardíos, recuperación, renovación, cancelación y devolución. No interpretar inscripciones como recibos.
5. **Library bloqueada.** Muestras y selección pasan. Seguir desde kelobiblioteca/entrega.mjs con proveedor simulado y después sandbox. Verificar consentimiento, duplicados, correo aceptado y fallido, reintento y archivo por título. Un regreso desde WhatsApp no demuestra pertenencia. Revisar campañas y enlaces de aprende.

Pendiente transversal: completar inventario dinámico por rol, Safari físico y Android, 320/360/430 px, paisaje, escritorio, zoom 200 %, teclado y lector de pantalla, rendimiento y red lenta. Verificar PWA instalada limpia y actualizada, desconexión, recuperación, aviso visible y borradores. Para soporte registrar SHA, hora UTC, operación y estado sin secretos. Escalar acceso a identidad y entrega a operación de Library.

Reversión operativa pendiente de ensayo integral. En rama nueva revertir ce08e2c5 y luego 7ffffe0c con git revert, conservar registro y pruebas, volver a compilar, repetir controles y publicar por el proceso autorizado. No usar reset ni borrar inscripciones.

## Prueba de cinco minutos en iPhone

Abrir academy/?view=timerush y volver. Contar una barra. Buscar atención en Cursos, añadir el curso, entrar por Mis cursos, abrir una lección y volver dos veces. Abrir cada libro y comprobar el título del formulario sin enviar. En pestaña privada abrir Clase, cerrar la oferta y comprobar que no aparezca inscripción. Entrar de nuevo y comprobar Empezar gratis sin tarjeta.

## Seguimiento 2026-12-12 UTC · Codex · [PR 320](https://github.com/kelffren/KeloSoftware/pull/320)

Base 8adf7a8f publicada y confirmada en version.json tras [Pages](https://github.com/kelffren/KeloSoftware/actions/runs/48990953728). Inbox CI verde y Ledger rojo por el mismo hecho histórico. Las pruebas móviles locales adicionales de un ciclo pasaron a 320, 360, 430, 844×390 y 1024 px, tras repetir en serie dos ejecuciones que excedieron el tiempo en paralelo. No constituyen revisión visual.

- 70d78e41, site/core/navigation.js bind. El evento inicial de la barra se interpretaba como un clic fuera tras abrir el menú. Antes quedó cerrado en los seis pasos. Ahora ambos atributos aria-expanded coinciden. Ejecutar node tests/business-menu.cjs con el servidor anterior. Apertura, segundo toque, exterior y Escape pasan en Chromium con DOM aislado. Falta sesión de vendedor.
- 02715b95, preloadGame y time-rush/index.html. En la primera publicación el botón podía navegar antes del evento load. Reproducido con game.mjs retrasado 3500 ms. Regreso conectado al marco contenedor desde el HTML. La prueba móvil ahora retiene el primer módulo al llegar desde WordRush. Pasaron 10 ciclos directos y 10 desde WordRush y el resto de la prueba. Suite completa nuevamente 810/818.
- BLOCKED 20261212-codex-menu-b92e. Contrastar SHA de Pages y repetir los flujos en dispositivos. Mantener los cinco veredictos anteriores. Para revertir este seguimiento, invertir 02715b95 y 70d78e41 antes del primer lote. En copia aislada se comprobó que invertir los dos cambios funcionales del primer lote recupera los bytes de base. Falta ejercicio de recuperación en despliegue.

## 2026-12-12 UTC · Rueda de Business · PR 322

Codex, 23b27de4. Sustituye la barra fija móvil de la revisión anterior por el giro solicitado. site/bos-dock.mjs monta mountNavigationWheel bajo 1000 px. site/bos-dock.css conserva crema, azul e iconos de Business. En Inicio se oculta kdNav mientras la rueda está montada. Los botones reales de kelo-nav-quick determinan permisos y destinos. No se cambia Academy ni la navegación de escritorio.

[Captura de Ventas a 390 px](evidence/business-wheel-390.png). Ejecutar tests/business-wheel.cjs con Node y Playwright, KELO_BASE apuntando al sitio bajo /KeloSoftware/ con barra final y WIDTH en píxeles. Chromium 320, 390 y 430 pasó con HTML real aislado, gesto horizontal, toques, Menú, Escape y cambio de rol simulado. Pasaron 11 pruebas de navigation-wheel, workspace-ui y clear-menus. Falta Safari físico y sesión de ensayo. Ledger global sigue bloqueado por el evento histórico. Revertir 23b27de4 para restaurar la barra anterior preservando el registro de eventos.
