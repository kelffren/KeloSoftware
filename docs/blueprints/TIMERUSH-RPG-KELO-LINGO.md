# Blueprint maestro — Time Rush RPG & Kelo Lingo

Registrado: 2026-12-11 12:39 ET (dictado por el fundador; sin implementación en el repositorio todavía).
Enmienda del fundador, mismo mensaje: **el poder de los clanes se calcula en base a la maestría de sus miembros.**

## Objetivo general
Convertir Kelo Lingo y Time Rush en un ecosistema RPG educativo multijugador: aprender inglés desarrolla el personaje, consigue equipamiento, domina habilidades, compite, coopera y pertenece a una comunidad. Reutilizar los motores existentes; no reconstruir lo que ya funciona.

## Sistemas
1. **Coliseo**: segunda modalidad PvP en Time Rush con equipamiento, atributos, maestría y realeza activos. El PvP normal se mantiene en igualdad: solo importa la habilidad.
2. **Equipamiento**: casco, armadura, espada, botas. Cada objeto: vida, defensa y atributo especial situacional (regeneración, resurrección, evasión, escudo, curación, contraataque). Seis calidades: común, poco común, raro, épico, legendario, mítico. La calidad fija la potencia base del especial, es permanente y solo se consigue jugando. Identidad y progresión propias por objeto.
3. **Cofres aleatorios**: aparecen durante lecciones de Kelo Lingo en cualquier momento; abrirlos exige resolver un ejercicio acorde al nivel. Contienen oro, piedras o equipamiento según probabilidades. El equipamiento no se compra.
4. **Forja**: piedras de Vida (solo vida del objeto), Defensa (solo defensa) y Poder (nivel de forja +1, +2, +3…, mejora vida, defensa y especial a la vez). Piedras con calidades y probabilidad de éxito decreciente con el nivel de forja. Cada fallo destruye la piedra; tres fallos consecutivos bajan el nivel de forja en uno. El equipo nunca se destruye, nunca baja de +0, nunca cambia de calidad.
5. **Tienda y economía**: oro estudiando/practicando/participando; se gasta en piedras o donación a la corona. Equipamiento exclusivo de jugar. Nunca comprar poder competitivo con dinero real.
6. **Maestría**: mapa de habilidades tipo tablero del destino de Albion Online con las 721 palabras fundamentales. Cada uso correcto = 1 punto de maestría; dominar en distintos contextos desbloquea atributos permanentes (vida, defensa, regeneración, protección, poder, curación). La dificultad de la palabra fija requisitos y recompensa.
7. **Equipment Score y auras**: puntuación por calidad + forja + mejoras independientes. Nueve rangos de poder tipo God of War; cada rango, un aura visual automática, hasta apariencia divina en el rango 9. El aura refleja progreso real; no se compra.
8. **Jefes de capítulo**: final de cada capítulo de Kelo Lingo = batalla contra jefe con el motor Time Rush, ejercicios solo del contenido estudiado, rondas continuas hasta derrota de uno. Errores dañan al jugador; el jefe ataca espontáneamente con animación/sonido de aviso, sin contador regresivo visible.
9. **Eventos cinematográficos (QTE tipo God of War)**: interrumpir el combate para esquivar, bloquear, escapar, resucitar, contraatacar, rescatar o ejecutar mediante ejercicios de inglés; reproducir consecuencias y volver al combate. En todas las modalidades.
10. **Realeza**: jerarquía por donación de oro — caballero, barón, conde, duque, príncipe, rey/reina — con multiplicador de atributos y reconocimiento visual/social. Decisión: invertir en equipo o competir por la corona. El oro donado sale de la economía.
11. **Clasificaciones** independientes: PvP normal, Coliseo, maestría, poder de equipamiento, realeza y clanes.
12. **PvP en equipo**: 1v1, 2v2, 3v3 y formatos grupales; equipos, selección de objetivos, combinación de habilidades, protección, curación, ataques coordinados. En versión normal (igualdad) y Coliseo (atributos activos).
13. **Mazmorras cooperativas**: grupo contra jefes muy difíciles, mucha vida, habilidades especiales, fases. Ejercicios para atacar, defender, curar, proteger. Recompensas: oro, cofres, piedras, equipamiento exclusivo.
14. **Especialización sin clases permanentes** (por equipamiento/atributos, cambiable): Tanque, Curador, Atacante, Protector, Soporte.
15. **Eventos cinematográficos cooperativos**: p. ej. el jefe atrapa a un compañero y los demás resuelven ejercicios para liberarlo; desafío grupal para interrumpir un ataque devastador.
16. **Clanes**: crear, invitar, jerarquías internas, equipos, identidad, emblema, estadísticas, historial, clasificación. Infraestructura lista para progresión colectiva, recompensas y objetivos de clan.
17. **Guerra de clanes (preparación futura)**: motor listo para guerras semanales — enfrentamientos colectivos, inscripción, calendario, puntuaciones, resultados, recompensas, clasificación. Mecánica definitiva, formato, victoria y recompensas se teorizarán después; la arquitectura debe admitirlas sin reconstruir el motor.

## Enmienda — Poder de clan
El poder de un clan se calcula en base a la maestría de sus miembros (no por equipamiento ni donaciones): el conocimiento colectivo es la fuerza del clan. Fórmula exacta pendiente de balance (suma de miembros activos vs. suma de los N mejores alineados para guerra, para que reclutar cuentas vacías no infle el poder).

## Arquitectura global (principios obligatorios)
- Time Rush = motor universal de combate; Kelo Lingo = motor de aprendizaje y progresión.
- Motor diseñado para múltiples participantes, aliados, enemigos, grupos, clanes, selección de objetivos, habilidades individuales y grupales.
- Sistemas modulares, persistentes, reutilizables e interconectados. Recompensas, probabilidades, mejoras, donaciones y resultados competitivos validados desde el servidor.
- Interfaz intuitiva, sencilla, fluida, espectacular. Sin sockets, recetas, materiales innecesarios ni estadísticas incomprensibles.
- Probabilidades, precios, atributos, multiplicadores, dificultades, recompensas y límites configurables sin tocar el motor.
- Documentar el código, respetar la arquitectura existente, actualizar el mapa maestro de ingeniería de KELO Software.

## Filosofía
Aprender para conseguir poder. Mejorar para competir. Cooperar para conquistar.
El recurso fundamental del jugador es su conocimiento del inglés.

## Pendientes declarados
- Mecánica definitiva de guerra de clanes.
- Balance numérico completo.
- Ninguna implementación ejecutada aún en el repositorio.

## Enmienda 2026-12-11 12:45 ET — Zona de Maestría
Además del tablero de maestría, existe una **Zona de Maestría** dedicada: el jugador entra, busca una de las 721 palabras en el buscador/selector propio (por inglés o español) y se centra en dominar **esa sola palabra en diferentes contextos del día a día**. El sistema adapta la dificultad según su habilidad — ni tan difícil ni tan fácil — subiendo la exigencia a medida que acierta (contextos más complejos, distractores más parecidos, de reconocer a producir la palabra) y bajándola si falla, para mantenerlo en la zona de reto justo. La práctica en la Zona alimenta los puntos de maestría de esa palabra y sus desbloqueos de atributos. Entra en el alcance de la Fase 1 por orden del fundador.

## Estado de implementación — Fase 1 (2026-12-11)
Orden del fundador 12:44 ET («Dale: fase 1, el núcleo RPG jugable») + enmienda
12:45 ET (Zona de Maestría dentro de la fase 1). Implementado en PR #281
(sin mergear: veredicto del fundador antes de merge/deploy):
- Perfil RPG con token propio, validado en servidor (`src/rpg/`), persistencia
  Supabase best-effort (`kelo_rpg_profiles`, migración 20261211124500); sin
  tabla aplicada la API declara `persistent:false` (memoria, sin fingir).
- Inventario casco/armadura/espada/botas × 6 calidades, especial situacional,
  identidad propia; equipamiento solo jugando (kit común inicial de onboarding).
- Cofres aleatorios en lecciones KeloLingo abiertos con ejercicio; oro/piedras/
  equipamiento con probabilidades en `src/rpg/config.mjs`, RNG de servidor.
- Forja Vida/Defensa/Poder con éxito decreciente, fallo destruye piedra,
  3 fallos seguidos −1 nivel, equipo indestructible.
- Oro por estudiar/jugar con tope diario; tienda solo de piedras; donación a
  la corona registrada (realeza = fase posterior).
- Equipment Score + 9 rangos con aura automática hasta divina.
- Coliseo 1v1 sobre Combat Engine V4.1 (modo `coliseo`), techo de ventaja
  efectiva total +40% configurable; PvP normal intacto en igualdad.
- Zona de Maestría: buscador EN/ES de las 721 palabras, práctica centrada en
  una palabra en contextos NYC, dificultad adaptativa (2 aciertos suben
  escalón, 1 fallo baja y re-enseña), anti-farmeo por contexto/día, ficha con
  maestría/contextos/próximo desbloqueo.
Pendiente de fases siguientes: realeza con multiplicador, equipos/mazmorras,
clanes y guerra de clanes (poder de clan = maestría de sus miembros),
clasificaciones.

## Fase 2 implementada (2026-12-11, orden permanente «continúa implementando todo el prompt»)
- Tablero de destino de maestría tipo Albion sobre las 721 palabras: nodos
  por zona NYC y banda de frecuencia, maestría/contextos/desbloqueos por
  nodo, entrada directa a la Zona de Maestría. Dominar en contextos
  distintos desbloquea atributos permanentes (vida, defensa, regeneración,
  protección, poder, curación) escalados por dificultad de la palabra;
  cuentan en el Coliseo dentro del techo total +40% (config
  `mastery.attributeCap`).
- Jefes de capítulo: un jefe por unidad de KeloLingo, ejercicios solo del
  contenido estudiado en esa unidad (importa el currículo real), rondas
  continuas hasta que uno caiga, errores dañan al jugador, ataque
  espontáneo del jefe anunciado con animación/sonido y ejercicio de
  esquiva, sin contador visible. Recompensas validadas en servidor
  (oro, piedra, cofre; el equipo solo cae de cofres, nunca se compra).
- QTE cinematográficos individuales (esquivar, bloquear, contraatacar,
  resucitar, ejecutar) dentro de las batallas de jefe y QTE suelto
  servidor-validado para práctica/Coliseo; frecuencia/ventana/efectos en
  config `qte`, sin flashes agresivos, audio táctil en inglés.
- Motor `src/rpg/boss.mjs`, rutas `/rpg-api/board*`, `/rpg-api/boss*`,
  `/rpg-api/qte*`; cliente `site/rpg/board.mjs` + `boss-ui.mjs` + `fase2.css`.
  Tests `tests/rpg-fase2.test.mjs`.

## Fase 3 implementada (2026-12-11, orden permanente + autorización de ejecución local)
- PvP en equipo 2v2/3v3 (arquitectura lista para más formatos) en variante
  normal en igualdad y Coliseo con equipamiento/atributos/maestría dentro
  del techo +40%: sala por código de invitación, selección de objetivos,
  atacar/curar/proteger/defender/revivir resolviendo ejercicios de inglés,
  ataque coordinado al mismo objetivo con bonus, bots que rellenan huecos
  y responden solos. Servidor autoritativo; 1v1 y Combat V4.1 intactos.
- Mazmorras cooperativas (grupo de 3): 3 jefes con mucha vida escalada al
  grupo, 3 fases con daño creciente, ataque al tanque preferente;
  recompensas servidor oro/piedra/equipamiento exclusivo de mazmorra
  (nunca comprable).
- Especialización sin clases fijas derivada de equipamiento/atributos
  (Tanque/Curador/Atacante/Protector/Soporte), visible en personaje y
  sala, con multiplicadores de rol; cambiar de equipo cambia el rol.
- QTE cooperativos: el jefe atrapa a un compañero y el grupo lo libera
  acertando; al cambiar de fase carga un ataque devastador que el grupo
  interrumpe acertando (si no, daño a todo el grupo).
- Motor `src/rpg/coop.mjs`, rutas `/rpg-api/coop*`, cliente
  `site/rpg/coop-ui.mjs` + `fase3.css`, pestaña Equipo, cache-bust `rpg3`.
  Números en `config.specialization/coop`.
- Ganchos Parte 2 (Economy & Mastery): coste de entrada a mazmorra
  configurable (`config.coop.dungeonEntryCost`, hoy 0 = gratis) y ledger
  de recompensas por perfil (`rewardsLedger`) reutilizable por el motor
  económico futuro. Mercado/producción de palabras NO en esta fase.
- Límites honestos: salas en memoria con polling y TTL 45 min (reinicio
  del servidor las pierde); persistencia de perfiles sigue pendiente de
  la migración Supabase de Fase 1 (`persistent:false` declarado).
- Tests `tests/rpg-fase3.test.mjs` + DOM real Chromium 390×844.
Pendiente de fases siguientes: sociedad/economía (clanes con poder por
maestría, realeza, clasificaciones, guerra preparada) y Parte 2 Economy.
## Fase 4 — Economía de palabras (Parte 2 Economy & Mastery) ✅
- Producción: cada acierto validado por el servidor (Zona de Maestría con
  peso anti-farmeo, cofre, jefe, QTE, cooperativo) suma esfuerzo hacia
  1 unidad comercializable de esa palabra; esfuerzo según dificultad
  (banda NGSL), topes diarios anti-bot. Producible tras dominarla.
- Inventario de palabras por jugador (721 tipos), buscable, con cotización
  y valor estimado; pestaña Mercado en `site/rpg/` (cache-bust `rpg4`).
- Mercado bursátil interno: libro de órdenes por palabra, cotización,
  historial, volumen; precios SOLO oferta/demanda; compra respaldada por
  oro reservado, venta por unidades reservadas; matching precio-tiempo a
  precio del maker, servidor-autoritativo, sin crear oro ni palabras
  (conservación testeada). Anti-wash y límites anti-bot.
- Árbol de maestría 9 niveles por palabra: consume unidades de esa palabra
  (coste exponencial configurable), exige dominio lingüístico demostrado
  (puntos + contextos), suma atributos permanentes dentro del techo
  Coliseo +40%; tablero muestra nivel de árbol 0-9 por nodo; nivel
  general de maestría y arquitectura de expansión a 3.000 (~nivel 7).
- Contratos de abastecimiento: compras grandes con oro reservado y tablón
  de demanda («qué se busca y a cuánto») como brújula de estudio.
- Impuestos de venta configurables quemados (sumidero declarado);
  cotización de referencia anti-manipulación (mediana ponderada por
  volumen); motor de supervisión `economyHealth` + `GET /rpg-api/economy/health`;
  ledger económico completo por jugador y mercado.
- Circuito del oro: grifo = estudiar/jugar con topes; mercado solo lo
  mueve; sumideros = piedras, corona, impuestos, consumo de palabras.
  Economía 100% virtual, sin conversión a dinero real (declarado en UI).
- Ganchos Fase 5 en `market.hooks`: consumo por clanes/edificios, realeza
  (oro directo / palabras × bonificación sobre referencia), guerras,
  invocaciones y Short preparado (apagado, sin mecánica cerrada).
- Motor `src/rpg/economy.mjs`, rutas `/rpg-api/market*`, `/rpg-api/tree/*`,
  `/rpg-api/economy/health`; números en `config.economy`.
- Migración `supabase/migrations/20261211140000_rpg_economy.sql` (órdenes,
  operaciones, ledger). Límite honesto: sin aplicar las migraciones el
  mercado vive en memoria y se reinicia con el servidor (`persistent:false`
  y aviso en UI).
- Tests `tests/rpg-fase4.test.mjs` + DOM real Chromium 390×844.
## Fase 5A · Sociedad: clanes, reliquias y realeza (2026-12-11)
Parte 3 dictada (KELO World) + guía unificada del juego. Implementado:
- Clanes: crear/invitar por código/unirse/salir/expulsar, chat privado
  (polling), líder y rangos recluta→comandante (automáticos por
  aportaciones + ascenso manual del líder), tesoro (oro/piedras/palabras),
  historial, emblema. Poder del clan = maestría de inglés de TODOS sus
  miembros + poder de las cinco reliquias (+ edificios activos).
- Cinco reliquias (Espada/Casco/Armadura/Escudo/Botas) con tres caminos
  independientes: rubí=nivel, zafiro=calidad, esmeralda=atributos; costes
  progresivos configurables, máximo de esfuerzo colectivo.
- Expediciones: elegir piedra, ejercicio de inglés acorde al nivel,
  piedras al acertar (principiante contribuye desde el día uno), registro
  de aportaciones por miembro; también suma maestría y producción F4.
- Desarrollo del clan (niveles que exigen donaciones de palabras:
  cantidad/variedad/dificultad crecientes, consumidas vía ledger F4) y
  edificios con beneficios colectivos, coste y mantenimiento en palabras;
  sin mantenimiento el beneficio se apaga sin destruir progreso.
- Realeza por temporadas: donar oro (puntos directos) o palabras
  (bonificación ×2 sobre cotización de referencia anti-manipulación F4;
  base pequeña por banda sin referencia), títulos caballero→rey/reina con
  multiplicador dentro del techo Coliseo +40%, reinicio periódico,
  puntos intransferibles.
- Seis clasificaciones independientes: PvP normal, Coliseo, maestría,
  poder de equipamiento, realeza y clanes.
- Ganchos 5B: capital protegida, honor, historial público (traiciones),
  tesoro saqueable y territorios en el modelo; guerra/mapa aún no.
- Motor `src/rpg/society.mjs`, rutas `/rpg-api/clan*|expedition*|royalty*|
  rankings`; números en `config.society/royalty`. Migración
  `supabase/migrations/20261211153000_rpg_society.sql`; sin aplicarla (y
  las de perfiles/economía) sociedad en memoria declarada.
- Tests `tests/rpg-fase5a.test.mjs` + DOM real Chromium 390×844.
## Fase 5B · KELO World: mapa y guerra de clanes (2026-12-11, última fase)
- Mapa mundial compartido persistente: rejilla 8×6 de territorios (minas de
  rubí/zafiro/esmeralda 10/3/1 por hora, fortalezas, puertos, academias,
  llanuras) con dueño, vida, producción también desconectado (acumulación
  al consultar con tope) y capital de cada clan protegida e inconquistable.
  Expansión solo desde fronteras propias. UI de mapa móvil 390×844.
- Guerra semanal asincrónica todos contra todos: varios clanes al mismo
  territorio, barra de vida con daño por clan visible, batallas de inglés
  (dañar/defender/reparar) con bonus de reliquias y preparativos; daño
  acumulativo persistente; cierre semanal con regen parcial — territorios
  y reliquias permanecen.
- Diplomacia: alianzas, coaliciones con reparto pactado previo,
  confederaciones (defensa mutua, tesoro común opcional, independencia),
  traiciones posibles y registradas públicamente, rendición negociada,
  vasallaje con tributo de producción y rebelión.
- Conquista + saqueo del 10% de UN recurso del tesoro (reliquias
  protegidas, límite semanal anti-vaciado); tabla rendición vs destrucción
  (bloqueo/producción 24/48 h, honor −50/−100, anuncio mundial); durante
  la penalización se sigue aprendiendo/farmeando/defendiendo; ninguna
  derrota borra progreso educativo.
- Honor militar independiente del poder, bandera blanca 24 h tras
  rendición, defensa heroica recompensada; KELO CHRONICLES por plantillas
  sin IA; recompensas individuales y aportación de guerra para rangos;
  preparativos como consumidor recurrente de palabras/piedras con
  necesidad rotando por semana.
- Motor `src/rpg/world.mjs`, rutas `/rpg-api/world*`, cliente
  `site/rpg/world.mjs` + `fase6.css`, pestaña Mundo, cache-bust `rpg6`;
  números en `config.world`. Migración
  `supabase/migrations/20261211170000_rpg_world.sql`; sin aplicarla (ni
  perfiles/economía/sociedad) el mundo vive en memoria declarado
  `persistent:false`: un reinicio de Render reinicia mapa/tratados/
  periódico, jamás el aprendizaje del jugador.
- Tests `tests/rpg-fase5b.test.mjs` + DOM real Chromium 390×844.

## Inventario final del blueprint (Partes 1+2+3)
IMPLEMENTADO Y JUGABLE:
- Parte 1: Coliseo PvP con atributos (techo +40%) y PvP normal en
  igualdad; equipamiento 4 piezas × 6 calidades solo jugando; cofres en
  lecciones abiertos con ejercicio; forja Vida/Defensa/Poder con reglas
  del blueprint; oro/tienda solo de piedras; maestría 721 + Zona de
  Maestría adaptativa + tablero destino; Equipment Score y 9 auras; jefes
  de capítulo; QTE individuales y cooperativos; realeza por temporadas;
  clasificaciones (6); PvP equipo 2v2/3v3; mazmorras cooperativas;
  especializaciones por equipamiento; clanes completos; guerra de clanes
  KELO World (mapa/diplomacia/saqueo/honor/vasallaje/periódico).
- Parte 2: producción de unidades de las 721 por aciertos validados;
  mercado bursátil con libro de órdenes respaldado y precios solo
  oferta/demanda; árbol 9 niveles que consume unidades y exige dominio;
  nivel general; desarrollo/edificios de clan con mantenimiento en
  palabras; guerras como consumidor recurrente (preparativos);
  realeza donando oro/palabras con bonificación sobre referencia;
  contratos de abastecimiento con oro reservado; impuestos y motor de
  supervisión económica con referencia anti-manipulación y ledger.
- Parte 3: clanes con capital/líder/rangos/tesoro/reliquias/historial;
  poder = maestría + reliquias; 5 reliquias × 3 caminos
  rubí/zafiro/esmeralda; expediciones de farmeo con aportaciones; mapa
  compartido con producción offline; guerra semanal asincrónica;
  alianzas/coaliciones/confederaciones; traiciones públicas; rendición
  negociada; saqueo 10% un recurso; consecuencias y honor; vasallaje y
  rebeliones; KELO CHRONICLES; rangos recluta→comandante.
SOLO PREPARADO (arquitectura lista, mecánica sin cerrar por diseño):
- Posiciones Short con préstamo/garantías/liquidación (modelo y ledger
  listos; sin mecánica definitiva, como mandó el blueprint).
- Expansión a 3.000 palabras al ~nivel general 7 (umbral y arquitectura
  preparados; contenido no desarrollado).
- Invocación de jefes mundiales pagando palabras (coste de entrada
  configurable y ledger listos desde mazmorras; evento mundial sin cerrar).
PENDIENTE DE BALANCE / OPERACIÓN (no de código):
- Balance matemático fino (probabilidades, precios, daño, producción,
  honor) con jugadores reales: todo vive en `src/rpg/config.mjs`.
- Financiación inicial del oro a escala: grifo actual = oro por estudiar
  con topes; desagües = impuestos, consumos, donaciones.
- Migraciones Supabase por aplicar (perfiles, economía, sociedad, mundo):
  sin ellas todo el RPG declara `persistent:false` y un reinicio de
  Render reinicia perfiles/mercado/clanes/mapa.
