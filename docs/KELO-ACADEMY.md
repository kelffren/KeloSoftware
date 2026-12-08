# KELO Academy — fase fundacional
Fecha UTC 2026-12-05 · ChatGPT · Mandato del fundador: academia interna gratuita, comercial futura, Evergreen y cero gasto nuevo.

## Entregable
7 rutas breves gratuitas, 16 lecciones (8 originales en español, 8 adaptadas de 3 currículos Microsoft en inglés), no 100 cursos completos. Aprendizaje autónomo invitado: búsqueda/acceso, evaluación objetiva, progreso, apuntes/marcadores, recuperación de última lección, XP no duplicable en el motor, repaso 1/2/4/8… días hasta 30. Estado local compartido en el navegador, no protegido como cuenta real, no certificado verificable. Los ejemplos de código se muestran como texto, no se ejecutan. UI dentro de KELO y ruta independiente en mismo origen. No requiere IA, login ni suscripción.
- Content: snapshots locales, tipo de licencia revisado y atribución por lección, importador puro de secciones y deduplicación local, paginación. No hay descubrimiento desatendido ni publicación automática.
- Learning: evaluación local, progreso, notas/marcadores, repaso. Sin sincronización ni diagnósticos avanzados.
- Media: lector interno de texto y código, sin enlaces activos a terceros. Vídeo/PDF/EPUB/Meet pendientes.
- Gamification: XP calculada por primera respuesta acertada de cada lección, nivel cada cinco; sin ranking, certificación ni validación antifraude de backend.
- Intelligence: evaluaciones originales y explicaciones deterministas sin IA; tutor IA con proveedores existentes pendiente.
- Commerce/Authoring: no implementados. No compras, cobros, matrícula, identidad de profesor, publicación ni permisos administrativos simulados. Próxima fase autenticada con Supabase, RLS, acceso por matrícula, sandbox de pagos y aprobación del fundador antes de cargos reales.
- Evergreen: 3 contratos versionados, carga perezosa mediante registro de manifiestos y adaptador común. Frontend estático reutiliza las funciones puras sin duplicar la lógica.

## Fuente y alcance de licencias
Inventario de `Tecnologías para Despiezar/` en base 7f9e03ad: MeloTTS, OpenVoice, embedpdf, pdfcraft-rust; no LMS encontrado en árbol de main. No se ha copiado un LMS completo.
Repos oficiales auditados por API GitHub: microsoft/Web-Dev-For-Beginners, microsoft/AI-For-Beginners, microsoft/Data-Science-For-Beginners. LICENSE de cada uno MIT, copyright Microsoft Corporation; conservar texto completo por lección. `imported.json` conserva repo, ruta, blob SHA exacto, revisión y nota de adaptación. Secciones seleccionadas, sin reproducir imágenes, vídeos, notebooks ni ejercicios externos. No se afirma que materiales enlazados individualmente estén licenciados. No se publica una traducción ficticia ni un curso completo de Microsoft. Revisión editorial de referencias a terceros y fidelidad pedagógica antes de ampliar catálogo; revisiones futuras no se aprueban automáticamente.
Fuentes: https://github.com/microsoft/Web-Dev-For-Beginners/blob/main/LICENSE ; https://github.com/microsoft/AI-For-Beginners/blob/main/LICENSE ; https://github.com/microsoft/Data-Science-For-Beginners/blob/main/LICENSE
Otros proveedores: Saylor, OpenStax, OER Commons, freeCodeCamp, MIT OCW y YouTube requieren revisión específica (no asumir permiso comercial por gratuidad). Headless LMS, Mentingo, Euron, EduFlow y Paper LMS pendientes de inspección. No se usaron fuentes NC ni recursos detrás de autenticación.
Objetivo por etapas: primero catálogo 100 cursos completos verificados, luego 1.000; no contar módulos como cursos completos. Clasificación actual por categoría, idioma y nivel inicial; duraciones son estimadas, no medidas.

## Verificación
- `node --test tests/academy.test.mjs`: 7/7 PASS local.
- `npm test --prefix packages/kelo-core`: 26/26 PASS.
- Guardian: 8 manifiestos válidos, contratos compatibles.
- Chromium local no disponible; CI remoto Modular checks 47546216022 PASS: navegador real 390px, navegación, evaluación, persistencia, licencia, sin desbordamiento. Office Bridge 47546215937, Inbox CI 47546215906 y Agent Ledger 47546215923 PASS sobre f565b4b. No es prueba en iPhone físico ni despliegue Pages.
- Alcance no completo: registro y roles reales, 100 cursos, licencia a escala, seguridad backend, pagos sandbox, tutor, CRM/Meet/PDF/marketplace/notificaciones y panel profesores siguen abiertos.

## Negocio y constitución
Beneficiario: alumno, vendedor y fundador; reduce tiempo de búsqueda y coste de aprendizaje. Modelo: acceso gratuito autónomo, retención y activación hacia herramientas KELO; opcionalmente formación propia premium y tutorías humanas remuneradas, sin precios aprobados. 100% de este catálogo es gratuito, no requiere suscripción: 7/7 rutas y 16/16 lecciones (minutos publicados 100% gratuitos; duraciones estimadas). Sin nuevos servicios o dependencias ni cobros. Riesgos: fidelidad/licencias de terceros, progresos manipulables o compartidos, material educativo insuficiente, cuota de IA futura. KPI: cursos completos con licencia, personas que terminan primera práctica, retención a 7 días, competencias medidas, coste por alumno y número de salidas externas imprescindibles. No inventar ingresos ni resultados.
Reversión: revertir commits de esta fase de código conservando eventos append-only del Ledger; no tocar almacenamiento de otros módulos. Los apuntes locales permanecen en la clave kelo-academy-guest-v1.

## Fase de despiece integrado — 2026-12-05 UTC
Implementación local real, sin instalar LMS externos, dependencias nuevas ni llamadas de red.
- Examen de ruta: mezcla preguntas y opciones conservando IDs, califica una instantánea, explicación por pregunta, reintentos y mejor resultado. 80% para aprobar; no otorga XP adicional.
- Navegación del alumno: retomar la primera lección no dominada (o última pendiente), anterior/siguiente, porcentaje y temario.
- Gamificación: días de actividad local, medallas derivadas, constancia personal descargable al dominar todas las lecciones; no es certificado verificable ni acredita identidad.
- Autoevaluación por tres criterios, persistida por lección; no altera XP/examen.
- Autoría: borrador local con lecciones y preguntas de tres opciones; añadir y reordenar, validación, vista previa y exportación JSON. Sin roles, publicación ni contenidos de terceros. No eleva el conteo de cursos públicos.
- Cinco contratos Evergreen nuevos junto a los tres anteriores. Mantiene los 7 itinerarios gratuitos y los accesos existentes.
- Atribuciones y archivos exactos: [fuentes](KELO-ACADEMY-SOURCES.md). No copia de identidad visual, marcas, imágenes o fuentes de terceros.
- Pruebas unitarias 12/12 Academy y 26/26 Core; Guardian 13 contratos compatibles. Prueba navegador ampliada para CI; entorno local sin binario Chromium funcional. Pendiente verificación remota y dispositivo físico.
- Próximos: autenticación y RLS, autoría publicada con permisos, contenido OER verificado, vídeo/PDF interno real, tutor IA y comercio sandbox, certificación server-side. No afirmar que existan todavía.

CI remoto sobre f0921bb2170b4f21c8908f9c3d4e792e6c4afdda / PR #88: Modular checks 47548731711 PASS (Chromium 390px: examen, autoevaluación, constancia y autoría con exportación, persistencia, flujos previos y sin overflow); Inbox CI 47548731640 PASS y Agent Ledger 47548731706 PASS. Se mantiene revisión del iPhone físico y despliegue tras merge.

## Despiece fase 2: aprendizaje multimedia y tutor contextual
- Biblioteca interna para vídeo/audio elegido por el usuario (hasta 100 MB, formatos nativos del navegador); velocidad, subtítulos WebVTT locales opcionales, posición restaurada por SHA-256 del contenido. No sube archivos ni guarda nombres. Guarda hasta 50 historiales en el navegador. Intervalos únicos de reproducción continua: saltar al final o repetir un segmento no otorga progreso extra. No concede XP ni se usa para certificar. No hay catálogo de vídeo licenciado ni PDF integrado todavía.
- Tutor local gratuito: temas de la lectura, tres pasos de recuperación activa, pregunta y adaptación sencilla al dominio/autoevaluación. No es IA simulada. Tutor opcional: prepara una consulta contextual de la lección (máx. 3900 caracteres) y utiliza el chat KELO AI existente. Reutiliza la sesión activa dentro de oficina normal, o abre su interfaz embebida en Academy si independiente; puede requerir sesión/proveedor autorizado. El usuario revisa y envía manualmente; no exporta apuntes, evaluaciones ni tokens. No añade proveedor, API, gasto, ni permiso de cobro. El proveedor puede tener cuotas/costes.
- 11 capacidades Academy, tres nuevas (`academy.media.track`, `academy.tutor.context`, `academy.tutor.guide`). 16/16 unitarias Academy, 26/26 Core; Guardian 16 contratos compatibles. Prueba navegador ampliada para CI con audio local real y auth/servicios sintéticos (no llamada a modelo real). Prueba física y proveedor real pendientes.
- UI original KELO; fuentes exactas y licencias en [mapa](KELO-ACADEMY-SOURCES.md). No borrar copias ni afirmar integración de todo el LMS.

- CI remoto del PR #89, commit ce008891: Modular checks 47550035274, paso navegador Chromium 390px PASS (audio real, reanudación y tutor contextual sin envío); Inbox 47550035270 PASS. IA real y teléfono físico no probados; pendiente despliegue Pages.

## Cinematic English integrado (2026-12-06 UTC)
- `site/academy/cinematic-english/index.html` comparte `kelo-academy-guest-v1` con Academy mediante `engine.mjs`; ya no mantiene un XP o banco de frases paralelo. Al abrir el HTML directamente desde disco el episodio sigue jugable, pero avisa que no puede guardar.
- `emptyProgress` v1 añade `phrases` y `episodes`; los estados antiguos se normalizan al cargar. `recordEpisode` guarda el episodio, otorga +10 XP solo en la primera venta cerrada y conserva mejores nota/medidor; `reviewPhrase`/`duePhrases` usan el repaso 1/2/4/8…30 días.
- UI: «Mi aprendizaje» lista el episodio y su nota; «Repasar» mezcla frases con lecciones y ofrece tarjeta de recuerdo activo; la campana cuenta frases; «Explorar» muestra estado y frases en repaso.
- Evidencia local: 54/54 `tests/academy.test.mjs`, 6/6 `tests/academy-explore.test.mjs`; recorrido headless Chrome/CDP PASS (15 escenas, 12 frases, +10 XP única en dos partidas, repaso de frase al día siguiente). CI/Pages e iPhone físico pendientes.
- Límite actual: el reproductor conserva su guion inline (15 pasos) y el JSON piloto tiene 14 escenas; unificar el render data-driven es el siguiente paso. Todo sigue gratuito y local; el progreso no es certificado verificable.
