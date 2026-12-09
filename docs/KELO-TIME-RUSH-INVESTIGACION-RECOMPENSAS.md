# Investigación: efectos tipo Candy Crush y mecánicas de casino aplicadas al aprendizaje

Alcance: este documento sirve para diseñar KELO Time Rush.
- La columna **AUTORIZADA** es lo que se implementa.
- La columna **SOLO INVESTIGACIÓN** documenta técnicas de riesgo para reconocerlas y **no** usarlas.
- Regla fija: sin apuestas, sin dinero real ni virtual canjeable, sin compras dentro del juego, sin cajas de botín, sin anuncios.
- Cada estímulo sensorial va ligado a un logro de aprendizaje real (principio del KELO-SENSORY-REWARD-BLUEPRINT del fundador).
- Taxonomía original de 20 mecánicas: `conceptos/KELO-TIME-RUSH/paquete-original/blueprint/BLACK-LAB.md` (preservada).

## 0. Modo Dark experimental (t78u)
- Por petición del fundador existe un **Modo Dark**: `site/academy/time-rush/modes/dark.mjs`, activable con un botón o con `?modo=dark`.
- **Implementa las mecánicas marcadas abajo como «SOLO INVESTIGACIÓN / prohibido»**, para comparar diversión y retención frente al Modo Ético con el mismo motor de aprendizaje.
- Es **experimental y de comparación**, no el modo por defecto.
- **No usa dinero real:** solo fichas ficticias, sin compras, sin enlaces ni servicios de pago, y nada canjeable.
- Correspondencia mecánica → código: tabla en `docs/KELO-TIME-RUSH.md` §Modos.

| Mecánica de riesgo (§2) | En el Modo Dark |
|---|---|
| Near-miss fabricado | sí: `spin().near`, dos 7️⃣ y el tercero se queda corto; cofre épico «¡casi legendario!» |
| Pérdidas disfrazadas de ganancia | sí: una tirada de 10 fichas paga 4 tras un error y se celebra |
| Monedas virtuales | sí, fichas **ficticias**, sin relación con dinero real |
| Cajas de botín | sí: cofres abiertos **solo con fichas ganadas jugando**; no hay tiradas pagadas |
| Ofertas / FOMO por tiempo limitado | sí, sin compra: bonus relámpago ×3, fichas ×2 durante 15 min, cuenta atrás del cofre diario |
| Rachas que castigan | sí: la racha se pierde si faltas un día; se salva con 300 fichas |
| Juego sin fin / autoplay | parcial: «una más» arranca sola a los 5 s (se puede cancelar); cada partida sigue durando 45 s y «Terminar» sigue visible |
| Notificaciones push agresivas | no implementado: no hay notificaciones |
| Rankings con presión social | ranking **simulado**, etiquetado como ficticio |

- **Riesgo:** antes de exponer este modo a estudiantes reales, revisar los datos de la tabla «Ético vs Dark» y la confianza del usuario. Las mecánicas de engaño (near-miss, pérdidas disfrazadas) son las que más dañan la confianza según la literatura citada.

### 0.1 Ampliación (t80u/t81u)
- 49 funciones nuevas investigadas con fuentes: `docs/KELO-TIME-RUSH-DARK-49.md`. Cada una lleva impacto, esfuerzo, riesgo y fuentes.
- 10 de ellas (el top 10) ya están implementadas en el Modo Dark v2; las de riesgo alto siguen **solo como investigación**.
- Nuevas referencias: Nunes y Drèze 2006 (progreso dotado), Kivetz et al. 2006 (gradiente de meta), Kahneman 1999 y NN/g (pico-final), Wilson et al. 2019 (regla del 85 %), FTC 2022 y el caso Epic (patrones oscuros), Zendle y Cairns 2018 y el meta-análisis de 2021 (cajas de botín), casinos sociales (PMC5264407, PMC4651986).

## 1. El «juice» de Candy Crush: por qué se siente tan bien
| Efecto | Qué hace en el cerebro | Cómo lo usa Time Rush |
|---|---|---|
| Respuesta < 100 ms al toque (squash, brillo) | confirma causa → efecto: sensación de control | `pointerdown`, el botón cambia al instante (`.ok`/`.bad`) |
| Partículas que vuelan al marcador | une la acción con la recompensa de forma visible | `fx.burst()` hacia `#score`; más partículas con más fuego |
| Escalada de tono (cada acierto suena más agudo) | anticipación; la racha «se oye» | `play('correct')`: nota pentatónica que sube con el combo |
| Voz de celebración por niveles («Sweet!», «Divine!») | etiqueta el logro | mensajes de tier: ¡Bien!, ¡En llamas!, ¡SUPERNOVA! |
| Screen shake suave y onda expansiva | peso físico del logro | `shake()` limitado a 6 px; `shockwave()` |
| Combos y cascadas | un logro desencadena otro | multiplicador ×1 → ×5 y triple ES·EN·OÍDO |
| Lluvia final / celebración de nivel | cierre con «pico» (regla pico-final) | `rain()` en supernova, jefe derrotado, palabra dominada y récord |
| Barra de progreso que se llena | efecto de meta cercana | energía SUPERNOVA 0/10 y vida del jefe |
| Paleta saturada sobre fondo oscuro | contraste y foco | tema violeta oscuro y botones de color sólido |

## 2. Mecánicas de casino: separadas
| Mecánica | Por qué engancha | Uso en KELO | Estado |
|---|---|---|---|
| Recompensa variable (refuerzo de razón variable) | la imprevisibilidad multiplica la dopamina anticipatoria | `reward.lucky` ×2 con prob. 12 %, **solo tras acertar**; nunca cuesta nada ni se compra | **AUTORIZADA** (atada al acierto) |
| Rodillos / símbolos que se encienden | completar un patrón | reels ES · EN · OÍDO; completar las 3 habilidades da +300 | **AUTORIZADA** (premia dominar 3 habilidades) |
| Jackpot progresivo | meta grande visible que crece | energía SUPERNOVA: 10 aciertos rápidos → +500 | **AUTORIZADA** |
| Celebración audiovisual del premio | refuerzo sensorial | partículas, sonido y háptica en logros | **AUTORIZADA** |
| Sesiones cortas con reinicio rápido | baja la fricción para «una más» | 45 s y botón «Otra vez» | **AUTORIZADA**, con salida libre y sin castigo |
| Racha y escudo | aversión a la pérdida suave | el escudo se gana *recuperando un error* y protege el multiplicador | **AUTORIZADA** (premia la recuperación) |
| Jefe / evento especial | novedad y picos de atención | jefe tras 12 respuestas; cada acierto le quita vida | **AUTORIZADA** |
| Near-miss («casi ganas») fabricado | el cerebro trata el casi-acierto como acierto y sigue jugando | — | **SOLO INVESTIGACIÓN · prohibido**: engaña sobre el resultado |
| Pérdidas disfrazadas de ganancia (luces al perder) | celebrar cuando en realidad pierdes | — | **SOLO INVESTIGACIÓN · prohibido**: Time Rush nunca celebra un error, solo enseña la corrección |
| Monedas virtuales que ocultan el dinero real | desconecta el gasto del valor | — | **Prohibido**: no hay moneda ni tienda |
| Cajas de botín / gacha / tiradas pagadas | azar + pago = juego de apuestas | — | **Prohibido** |
| Ofertas por tiempo limitado y FOMO de compra | presión para pagar | — | **Prohibido** |
| Rachas que castigan si faltas un día | ansiedad y culpa | — | **No implementado**: la memoria se espacia sola, sin castigo |
| Juego sin fin / sin relojes / autoplay | elimina los puntos de parada | — | **Prohibido**: cada sesión termina a los 45 s y «Terminar» siempre está visible |
| Notificaciones push agresivas | reenganchar con culpa | — | **No implementado** |
| Rankings con dinero o presión social tóxica | comparación compulsiva | — | **No implementado** (solo récord personal) |

## 3. Por qué esto aumenta el conocimiento retenido por minuto (y no solo el tiempo de juego)
- **Práctica de recuperación (testing effect):** cada pregunta es una recuperación activa, no una relectura.
- **Retroalimentación inmediata y correctiva:** el error muestra el par correcto 1,5 s y la pronunciación, sin parar el reloj.
- **Repetición espaciada:**
  - Memory Loop dentro de la sesión: la palabra fallada vuelve tras una pregunta y luego a 3, 7, 15 y 30;
  - entre días: 10 min, 1 d, 3 d, 7 d.
- **Recompensa solo por memoria demostrada:** las mayores recompensas son recuperar errores, recordar repasos y dominar palabras, no tocar rápido.
- **Dificultad adaptativa:** se mantiene la zona de flujo (≈ 80–85 % de acierto).

## 4. Salvaguardas implementadas
- Sin pagos, anuncios ni moneda.
- Sesión cerrada de 45 s; «Terminar» siempre visible; salir de la pestaña cierra la sesión sin castigo.
- La suerte solo amplifica un acierto y nunca sustituye al aprendizaje.
- Se respetan `prefers-reduced-motion` y los interruptores de voz, música, sonidos y efectos.
- El texto final muestra qué se aprendió, no solo los puntos.

## Fuentes de referencia
- Skinner, programas de refuerzo de razón variable.
- Schüll, *Addiction by Design* (2012): near-miss y pérdidas disfrazadas.
- Dixon et al. (2010), *losses disguised as wins*.
- Roediger & Karpicke (2006), *testing effect*.
- Cepeda et al. (2006), espaciado.
- Jonasson & Purho, «Juice it or lose it» (2012).
- Charla GDC sobre el diseño de feedback de Candy Crush (King).
- Wilson et al. (2019), «The 85 % rule for optimal learning».
