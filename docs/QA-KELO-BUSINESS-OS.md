# QA KELO Business OS — pasada 1 (14-dic-2026)

Equipo de prueba automático (Grok Bot), sobre https://kelffren.github.io/KeloSoftware/ con cache-bust y service workers bloqueados.

## Herramientas (en `scripts/qa/`)
| Script | Qué hace |
|---|---|
| `crawl.py BASE pages.json out shots` | Recorre cada página a 1366×820 y 390×844: errores JS/consola, 4xx/fallos same-origin, scroll horizontal, botones/inputs sin nombre, imágenes sin alt, captura. |
| `layout.py BASE pages.json out [anchos]` | Revisión de orden/maquetación a 360, 390, 768 y 1280 px: scroll horizontal, texto fuera de pantalla, texto recortado, controles solapados. |
| `e2e-rooms-qa.py BASE out` | E2E de Global Rooms con RTC simulado (`fake-mesh-rtc.js`) + `meet.mjs` local: permisos denegados, código caducado/404, sala llena, mano, atajos, chat, salir con confirmación, móvil sin scroll. |

## Inventario (86 páginas HTML bajo `site/`)
Inicio/OS (`/`, dashboard, cobros), KELO Meet (`meet.html`), Intérprete, Academy (+ biblioteca, cinematic-english, ciudadanía, conversation, learn, rooms, tiktok, time-rush, trailer), Oficina virtual (`oficina/`, build de `modules/virtual-office`), Stream, Television, Remote, Connect-preview, Transfer, Investments, AI, Aprende (blog SEO, 37 artículos), Registro, Recursos, KeloBiblioteca (+3 libros, baja, descargar), Libro, Lingo, Word Rush, RPG, YouTube Lab, 100, Árbol de palabras, Social Intelligence, Camille Navarro, legales (privacy, terms, data-deletion), errores.

Resultado global: **0 páginas rotas, 0 errores JS no capturados** en 172 recorridos (86×2). 344 chequeos de maquetación → 14 páginas con hallazgos.

## Hallazgos por severidad

### Crítico / roto
| Módulo | Hallazgo | Estado |
|---|---|---|
| Global Rooms | Backend Render `kelo-software-inbox` no se redesplegó tras #416/#417: `/meet-api/ice` y `/meet-api/short` dan 404 en producción → el enlace corto no funciona en vivo hasta un *Manual Deploy* en Render. | BLOQUEADO (acción del dueño en Render) |
| Global Rooms | Compartir pantalla sin cámara no llegaba a los demás (no había línea de video). | ARREGLADO |
| Global Rooms | Al compartir, cualquier repintado (entra alguien) devolvía tu vista a la cámara. | ARREGLADO |

### Lógica que faltaba
| Módulo | Hallazgo | Estado |
|---|---|---|
| Global Rooms | Sala llena (409) / sala 404 / código inválido (400) solo daban un aviso genérico de "respaldo manual". | ARREGLADO: pantalla clara + «Crear una reunión nueva» / «Volver al inicio» |
| Global Rooms | Salir colgaba al instante aun con gente; cerrar la pestaña sin aviso. | ARREGLADO: doble toque «¿Salir? Toca otra vez» + aviso beforeunload |
| Global Rooms | Sin levantar la mano, sin atajos, sin indicador de calidad, mic/cam no se recordaban, título sin código. | ARREGLADO: ✋ (Alt+Y y en Reacciones), Alt+A/V/H/U/S/G, punto ámbar/rojo de conexión, recuerda mic/cam, «Sala ABC 234 · KELO Global Rooms» |
| Global Rooms | Código caducado reabre sala vacía (decisión de diseño para sobrevivir reinicios de Render). | DOCUMENTADO, correcto |

### Pulido / orden (layout)
| Módulo | Hallazgo | Estado |
|---|---|---|
| Global Rooms | El toast tapaba los subtítulos. | ARREGLADO (en llamada va arriba, con animación) |
| KeloBiblioteca (3 libros) | Menú superior se sale de la pantalla a 360/390 px (scroll horizontal 15–45 px, «ACADEMIA» cortado). | ARREGLADO |
| Legales (privacy/terms/data-deletion) | Enlaces del pie pegados/solapados en móvil, objetivos táctiles pequeños. | ARREGLADO |
| Oficina virtual | Botón verde «Volver» se monta sobre el logo; textos en inglés («Share your office», «Invite collaborators»); grupo vacío «(1)» en la lista. | REGISTRADO (bundle compilado de `modules/virtual-office`; requiere rebuild — siguiente pasada) |
| KELO Meet (`meet.html`) | En móvil la caja «Clave de administrador» aparece antes del título; input sin label. | REGISTRADO |
| Academy (home) | La tarjeta «Tu clase» queda tapada por la del curso; filas «Biblioteca» se solapan con el carrusel IA; `#knw-hint` recortado. Barra inferior con un solo ítem. | REGISTRADO → agente de Academy (shell) |
| Academy trailer/film | Scroll horizontal 18 px a 360/390. | REGISTRADO → agente de Academy |
| Social Intelligence | Enlace solapa el select de plataforma (móvil); inputs `#max`/`#filter` se tocan (1280). 6 botones sin nombre. | REGISTRADO |
| Recursos | «Descargar controlador» solapa «Acceso remoto» en móvil. | REGISTRADO |
| Libro / KeloBiblioteca / Camille Navarro | 12 botones sin nombre accesible + 1 input sin label. | REGISTRADO |
| Stream / YouTube Lab | 2 y 1 botones sin nombre. | REGISTRADO |
| Árbol de palabras, Camille Navarro | 1 recurso 404 en consola. | REGISTRADO |
| Academy tiktok | `navigator.vibrate` antes de un toque (aviso de consola). | REGISTRADO |

### Solo registro (dueños: otros bots — no se tocaron archivos)
| Módulo | Hallazgo |
|---|---|
| KELO Lingo | Controles solapados en todos los anchos (p. ej. «👹 Jefe de capítulo» sobre «Memoria», tarjetas «Misiones de hoy»). |
| Time Rush | Video `kelffren-idle-escena-v1.mp4` abortado en móvil (ERR_ABORTED). |
| Word Rush, RPG | Sin hallazgos automáticos en esta pasada. |

## Pruebas
- `tests/global-rooms-qa.test.mjs` (nuevo, 4) + suites Global Rooms existentes: **23/23 PASS**.
- E2E `scripts/qa/e2e-rooms-qa.py`: **16/16 VERIFICADO** (RTC simulado; el Chrome del box bloquea ICE real).

## Siguiente pasada
1. Render: *Manual Deploy* de `kelo-software-inbox` (y opcional `TURN_URLS`/`TURN_SECRET`) → reverificar en vivo con 2 dispositivos reales.
2. Oficina virtual: reubicar «Volver», traducir textos, ocultar grupo vacío (rebuild del módulo).
3. Accesibilidad: nombres en botones de Libro/KeloBiblioteca/Camille/Social/Stream.
4. meet.html: reordenar admin debajo del título y label.
5. Raíz `/` (login del OS) fuera del crawl de esta pasada: añadir a `pages.json`.

## Pasada 2 (14-dic-2026)

| Módulo | Hallazgo | Estado |
|---|---|---|
| Entrada del OS (\`/\`, login) | Añadida al barrido (4 anchos). Sin scroll horizontal, sin errores JS, sin 4xx; único "solape" es el ojo dentro del campo de clave (intencional). En escritorio se ve la composición móvil descentrada. | OK · composición de escritorio → bot KELO Desktop & Tablet |
| Oficina virtual | Textos en inglés: el idioma salía del navegador (en-US → inglés). | ARREGLADO: español por defecto; inglés solo si se elige en Ajustes |
| Oficina virtual | Grupo vacío «(1)»: la etiqueta «En línea» era blanca (#ffffff66) sobre fondo blanco. | ARREGLADO (color \`--muted\`) |
| Oficina virtual | «Volver» encima del logo de la barra lateral. | ARREGLADO: en ≥900 px va arriba a la derecha; en móvil sigue a la izquierda (no hay logo ahí) |
| Oficina virtual | El build publicado era del 1-dic: 10 días de cambios del código fuente sin publicar (TURN, chat KELO AI, ventanas Evergreen…). | PUBLICADO: rebuild desde \`modules/virtual-office\` (154/154 tests); se conserva el \`index.html\` personalizado (pantalla de carga, navegador, teléfono, YouTube) cambiando solo los nombres de los assets |
| KELO Meet | Caja «Clave de administrador» antes del título; input sin label. | ARREGLADO: debajo del título/estado, con \`label for\` |
| Accesibilidad | Recontado en vivo con visibilidad real: los "botones sin nombre" de Libro/KeloBiblioteca/Camille/Stream eran falsos positivos (ocultos en modales/details). Reales: input de búsqueda de YouTube Lab sin nombre. | ARREGLADO (aria-label en YouTube Lab) |
| Recursos | «Descargar controlador» y «Acceso remoto» solapados en móvil. | ARREGLADO (enlace como bloque táctil 44 px) |
| Social Intelligence | Inputs \`#max\`/\`#filter\` se pisan a 1280. | ARREGLADO (los campos de una fila se reparten el ancho) |
| Árbol de palabras, Camille Navarro | Recurso 404 de la pasada 1. | NO SE REPRODUCE en vivo (0 respuestas ≥400) |
| Oficina virtual | La pantalla «Entrando a la oficina» se queda esperando al servidor \`kelo-office-shared\` en el navegador de pruebas (igual antes y después). | REGISTRADO (servidor/sesión, no del cliente) |
