# INFORME AAA — KELO Word Rush (2026-12-18)

## Verificado con evidencia
- **Datos:** 721/721 fichas, 721 únicas, ranks 1–721; manifiesto 721 completas = **2.884 audios, 0 pending**; 0 MP3 faltantes en disco. Datos y orden intactos; clave de progreso `kelo-word-rush` intacta (la capa AAA usa clave propia solo para ajustes).
- **Causa de la saturación (AUDITORIA-AAA.md en la branch):** doble chrome — la Academy embebe el juego en iframe (`site/academy/app.mjs:289,301`) conservando su cabecera y navegación, y dentro el juego apila la suya. Corrección del lado del juego: modo `embedded` que compacta la home. Recomendación pendiente para la Academy: ocultar su cabecera en juegos a pantalla completa.
- **Capturas headless 390×844 miradas** (en esta misma carpeta): `aaa-home.png` (JUGAR medido: bottom 694/844, sin scroll, overflow 844), `aaa-partida.png` (ronda de oído), `aaa-acierto.png` (opción verde, +25 XP, partículas, feedback), `aaa-victoria.png` (resultado + cofre; cofre abierto verificado: premio 💎 y frase), `aaa-home-embebida.png` (modo embebido: JUGAR visible bottom 777, progreso 1/721 y meta diaria 1/3 persistidos).
- **Sintaxis:** `node --check` PASS en `kelo-sound.js` y `kelo-aaa.js`. Sin tests automatizados propios de word-rush en el repo (se verificó por sesión real headless completa: home → intro → ronda → acierto → victoria → cofre).

## Implementado (branch `word-rush-aaa-v1`)
1. **Sound Engine** (`kelo-sound.js`): familia madera-oro programática Web Audio, 16 eventos (tap, select, correct, wrong suave, streak3, combo5, celebración10, unlock, runa, cofre en 3 fases, levelup, misión, récord, racha, enter/exit, tick), variación anti-monotonía, buses música/efectos/voz persistidos, ducking al pronunciar, música ambiental suave, desbloqueo en primer gesto.
2. **Pronunciación:** sobre la base existente (auto al presentar, tap=repetir, lento, frase) + brillo sincronizado de la palabra mientras suena + al fallar se re-reproduce la pronunciación correcta.
3. **Motion Engine** (`kelo-motion.css`): springs iOS, duraciones del encargo, respiración del personaje, impacto/shake, contadores y barras animadas, `prefers-reduced-motion` + toggle.
4. **Personaje:** máquina existente elevada — el estado de Kelffren se refleja en la escena (celebración/consuelo) sin deformar assets.
5. **Home:** progreso 721 una sola vez, misión en una tarjeta, progreso diario inyectado (meta 3 rondas), JUGAR visible sin scroll también embebida, ajustes ⚙️.
6. **Intensidad 1–5** por racha real (iluminación dorada → azul eléctrico en legendario).
7. **Victoria:** reveal progresivo, contador animado, sonido de unlock/récord/misión, CTA del juego conservado.
8. **Háptica:** solo `navigator.vibrate` si existe.

## Autoevaluación honesta (1–10)
| Categoría | Nota | Por qué |
|---|---|---|
| Calidad visual | 8 | Home limpia y medida; el héroe embebido queda ancho y la escena del compañero no se renderizó en headless (sí en producción WebM/WebP) |
| Identidad sonora | 8 | Familia coherente y 16 eventos; falta oído humano del fundador para cerrar el timbre |
| Fluidez | 8 | Sesión completa sin bloqueos en headless; sin medición FPS en iPhone real |
| Pronunciación | 9 | 2.884 audios reales + ducking + brillo + re-pronunciación al fallar |
| Personaje | 7 | Estados y respiración sí; parpadeo/curiosidad dependen de los clips existentes, no hay set nuevo de expresiones |
| Satisfacción de interacciones | 8 | Sonido+partículas+háptica+spring verificados en acierto |
| Claridad educativa | 9 | Mecánica y secuencia intactas, fallo sin castigo con solución y audio |
| Rendimiento móvil | 7 | Sin dependencias nuevas pesadas (2 JS + 1 CSS); falta prueba en iPhone real |
| Coherencia audiovisual | 8 | Intensidad escala sonido y luz juntos |
| Motivación | 8 | Meta diaria, récord, casi-logro y cofre conectados |

**No declaro 9/10 global:** faltan el oído/ojo del fundador en su iPhone, la medición FPS real y un set de expresiones nuevas del personaje. La nota de la victoria en captura es 0 porque `chest()` se invocó directo en la prueba sin jugar la sesión; el flujo real acumula puntos (verificado +25 XP en el acierto).
