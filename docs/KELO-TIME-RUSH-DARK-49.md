# KELO Time Rush · Modo Dark: 49 funciones para «una más»

> Investigación (t80u/t81u) · implementación (t81u: top 10, t82u: las 49). **Experimental, solo para comparación.** Todo con fichas ficticias, sin dinero real, sin compras, sin enlaces ni servicios de pago. Las funciones de riesgo alto se documentan para decidir, no se recomiendan para estudiantes reales ni menores. **t82u:** a pedido del dueño («ponles todas»), las 49 están implementadas en el Modo Dark, incluidas las de riesgo alto.
> Page interactiva (tabla filtrable): https://cursor.com/canvas/store-d84c7091-842c-4ef3-b12d-22c08767d749/2e134e0f-00cc-4121-bc4f-b4a15a151835
> Fuente única de los datos: la Page «KELO Time Rush · Modo Dark: 49 funciones» y este documento se generan del mismo listado.

## 1. Diagnóstico: por qué el Modo Dark aburre en 10-30 s
Medido jugando el modo en vivo con un jugador que acierta ~85 % (iPhone 13, capturas en `/workspace/kelo-timerush/diagnostico/`) y simulando 3.000 sesiones de 20 respuestas con `spin()`.

1. **Premios pequeños y repetidos.** 84 % de las tiradas pagan 25 fichas o menos (5 % de la cartera inicial de 500) y solo 9 % pagan 100 o más. El texto «¡GANASTE +25!» se repite casi igual en cada respuesta, así que la novedad se agota en unos 10 s.
2. **El «casi jackpot» es ruido.** Sale en 34 % de las tiradas y en 87 % de ellas paga 25 o menos: «¡CASI JACKPOT! +25» se contradice a sí mismo y pierde tensión.
3. **El jackpot casi nunca llega.** Con 3 % por tirada, el 47 % de las sesiones de 20 respuestas no ve ningún jackpot. No hay garantía ni pico planeado.
4. **No hay meta visible en la partida.** El cofre de 200 fichas solo se ve en la pantalla de inicio. Dentro de los 45 s hay un contador de fichas sin destino ni objetivos.
5. **Los rodillos son un adorno.** Cajas de 62 px entre el multiplicador gigante y la pregunta, que paran en 160-480 ms. La atención se queda en el texto de aprendizaje y el «juego» no tiene presencia.
6. **Sesión plana de 45 s.** Sin hitos a los 15 y 30 s y sin cierre en pico: la intensidad es igual al segundo 3 que al 44, y la regla pico-final dice que lo que se recuerda es el pico y el final.
7. **«Una más» sin motivo.** El botón ofrece +100 fichas sin decir para qué. Falta el «casi tienes el cofre» que haga irresistible un intento más.

## 2. Top 10 (implementado en t81u) (impacto/esfuerzo)
| # | Función | Impacto | Esfuerzo | Riesgo |
|---|---|---|---|---|
| 1 | Premio de bienvenida en 3 s (n.º 1) | 5 | 1 | medio |
| 2 | Barra «Cofre en vivo» dentro de la partida (n.º 2) | 5 | 1 | bajo |
| 3 | «Te faltan N fichas» para el cofre al terminar (n.º 5) | 5 | 1 | medio |
| 4 | Cadena de rondas escalonada (n.º 6) | 5 | 1 | medio |
| 5 | Ritmo de máquina: tirada de 350 ms, suspenso solo en premios grandes (n.º 4) | 4 | 1 | medio |
| 6 | Ronda final dorada (cierre en pico) (n.º 7) | 4 | 1 | bajo |
| 7 | Distancia al ranking en vivo (n.º 10) | 4 | 1 | medio |
| 8 | Racha de sesiones del día (Hat-trick) (n.º 12) | 4 | 1 | medio |
| 9 | Escala de celebración de 4 niveles (n.º 3) | 5 | 2 | bajo |
| 10 | Meta de sesión: 3 objetivos visibles (n.º 8) | 4 | 2 | bajo |

Criterio: ratio impacto/esfuerzo, con impacto 4 o más y que responda al diagnóstico. Estado de implementación: ver §5.

## 3. Las 49 funciones, ordenadas por impacto/esfuerzo
Escalas: impacto en «una más» 1-5 (5 = el mayor); esfuerzo 1-5 (5 = el mayor); riesgo ético/legal bajo, medio o alto. Ya implementado antes y excluido salvo como mejora: jackpot aleatorio 3 %, multiplicador sorpresa, near-miss, pérdidas disfrazadas con coste de tirada, cofres con rarezas, bonus relámpago, fichas ×2 15 min, racha diaria perdible y salvable, «una más» automática a 5 s, ranking ficticio, sonidos y flash.

### 1. Premio de bienvenida en 3 s · TOP 1
- **Categoría:** Recompensa variable · **Impacto:** 5/5 · **Esfuerzo:** 1/5 · **Ratio:** 5 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** La primera respuesta correcta de cada sesión dispara siempre un premio grande: +150 fichas, rodillos 7️⃣7️⃣7️⃣ y ×3 durante 5 s. Convierte los 3 primeros segundos en el momento más memorable.
- **Instinto o sesgo:** Victorias tempranas, efecto de progreso dotado
- **Riesgo:** Una primera victoria «arreglada» es una táctica de casino; aquí es un regalo etiquetado y de fichas ficticias.
- **Fuentes:** [Revisión narrativa: tragamonedas = razón aleatoria, victorias tempranas y falacia del jugador](https://www.tandfonline.com/doi/full/10.1080/19012276.2019.1616320) · [Nunes & Drèze 2006, Endowed progress effect (J. Consumer Research)](https://academic.oup.com/jcr/article-abstract/32/4/504/1787425)
- **Estado:** implementada sí (t81u) · `welcomeSpin()`

### 2. Barra «Cofre en vivo» dentro de la partida · TOP 2
- **Categoría:** Progreso y metas · **Impacto:** 5/5 · **Esfuerzo:** 1/5 · **Ratio:** 5 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** En la cabecera de juego, barra de fichas hacia el cofre de 200: se llena con cada tirada, late al 80 % y estalla al llegar. Hoy el cofre solo se ve en la pantalla de inicio.
- **Instinto o sesgo:** Gradiente de meta, Zeigarnik
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Kivetz, Urminsky & Zheng 2006, Goal-gradient (Columbia)](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration) · [Meta-análisis Zeigarnik/Ovsiankina (2025, Nature HSSC)](https://www.nature.com/articles/s41599-025-05000-w)
- **Estado:** implementada sí (t81u) · `addProgress() + barra #dkChestBar`

### 3. «Te faltan N fichas» para el cofre al terminar · TOP 3
- **Categoría:** Casi-premio · **Impacto:** 5/5 · **Esfuerzo:** 1/5 · **Ratio:** 5 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** La pantalla final muestra la barra del cofre con «¡te faltan 30 fichas!»; el botón «UNA MÁS» promete exactamente esas fichas.
- **Instinto o sesgo:** Near-miss de meta, gradiente de meta
- **Riesgo:** Es un casi-premio dirigido; honesto si el dato es real.
- **Fuentes:** [Clark et al. 2013 (near-miss) resumido en Reducing Gambling Harms](https://www.reducinggamblingharms.org/addiction-by-design-slot-machine-psychology/) · [Kivetz, Urminsky & Zheng 2006, Goal-gradient (Columbia)](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration)
- **Estado:** implementada sí (t81u) · `endGoal()`

### 4. Cadena de rondas escalonada · TOP 4
- **Categoría:** Juego continuo · **Impacto:** 5/5 · **Esfuerzo:** 1/5 · **Ratio:** 5 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Rondas encadenadas dan bono creciente: la 2.ª +100, la 3.ª +200, la 4.ª +300 fichas y un contador «Cadena ×3». Romper la cadena (decir «No, gracias») la reinicia.
- **Instinto o sesgo:** Costo hundido, escalada
- **Riesgo:** Escalar el premio por seguir jugando es el núcleo del «juego sin fin»; la salida sigue visible.
- **Fuentes:** [Arkes & Blumer 1985, The psychology of sunk cost](https://doi.org/10.1016/0749-5978(85)90049-4) · [Kivetz, Urminsky & Zheng 2006, Goal-gradient (Columbia)](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration)
- **Estado:** implementada sí (t81u) · `chainBonus()`

### 5. Ritmo de máquina: tirada de 350 ms, suspenso solo en premios grandes · TOP 5
- **Categoría:** Juice sensorial · **Impacto:** 4/5 · **Esfuerzo:** 1/5 · **Ratio:** 4 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Los rodillos paran en 100/200/350 ms en tiradas normales; solo si hay premio grande el tercero tarda 900 ms con tic-tic creciente. Mantiene el ritmo y reserva la tensión.
- **Instinto o sesgo:** Velocidad de juego («machine zone»), dopamina anticipatoria
- **Riesgo:** La velocidad continua es un factor de riesgo del juego problemático; se mantiene el cierre de 45 s.
- **Fuentes:** [Schüll, Addiction by Design (Princeton, 2012)](https://www.natashadowschull.org/addiction-by-design/) · [Schüll, introducción: la «machine zone» (Princeton)](https://assets.press.princeton.edu/chapters/i9156.pdf)
- **Estado:** implementada sí (t81u) · `paradas 110/220/350 ms en answer()`

### 6. Ronda final dorada (cierre en pico) · TOP 6
- **Categoría:** Juice sensorial · **Impacto:** 4/5 · **Esfuerzo:** 1/5 · **Ratio:** 4 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** En los últimos 5 s todo paga ×2, la música sube y los rodillos van a velocidad doble. La sesión acaba en el momento más intenso, que es el que se recuerda.
- **Instinto o sesgo:** Regla pico-final
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [NN/g: regla pico-final (Kahneman)](https://www.nngroup.com/articles/peak-end-rule/)
- **Estado:** implementada sí (t81u) · `FINAL_MS en tick()`

### 7. Distancia al ranking en vivo · TOP 7
- **Categoría:** Social · **Impacto:** 4/5 · **Esfuerzo:** 1/5 · **Ratio:** 4 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Durante la partida, «a 120 pts del puesto 5» con barra que se acorta. Al pasar a un rival ficticio: destello y «+1 puesto». Usa el ranking simulado.
- **Instinto o sesgo:** Comparación social, gradiente de meta
- **Riesgo:** Competidores simulados: deben seguir etiquetados como ficticios.
- **Fuentes:** [Lenny’s Newsletter: ligas y notificaciones de Duolingo (+17 % de tiempo de estudio)](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth) · [Kivetz, Urminsky & Zheng 2006, Goal-gradient (Columbia)](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration)
- **Estado:** implementada sí (t81u) · `rankInfo() + ticker()`

### 8. Racha de sesiones del día (Hat-trick) · TOP 8
- **Categoría:** Rachas · **Impacto:** 4/5 · **Esfuerzo:** 1/5 · **Ratio:** 4 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Jugar 3 rondas el mismo día da un cofre «Hat-trick». El contador «2/3» se ve en la pantalla final.
- **Instinto o sesgo:** Gradiente de meta, completar
- **Riesgo:** Ver §4.
- **Fuentes:** [Kivetz, Urminsky & Zheng 2006, Goal-gradient (Columbia)](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration) · [Duolingo: cómo la racha construye hábito, freeze y pérdida](https://blog.duolingo.com/how-duolingo-streak-builds-habit/)
- **Estado:** implementada sí (t81u) · `hatTrick()`

### 9. Bono de regreso tras ausencia
- **Categoría:** Rachas · **Impacto:** 3/5 · **Esfuerzo:** 1/5 · **Ratio:** 3 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Si faltas varios días, un cofre «bienvenido de nuevo» tanto mayor cuanto más tiempo. Contrapeso ético a la racha perdible.
- **Instinto o sesgo:** Reciprocidad, progreso dotado
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Nunes & Drèze 2006, Endowed progress effect (J. Consumer Research)](https://academic.oup.com/jcr/article-abstract/32/4/504/1787425) · [Wiz Kids: la línea de los dark patterns en apps infantiles (secundaria)](https://wiz.kids/learn/game-based-learning/dark-patterns-line)
- **Estado:** implementada sí (t82u) · `returnBonus()`

### 10. Frenesí de los últimos 10 s
- **Categoría:** Juice sensorial · **Impacto:** 3/5 · **Esfuerzo:** 1/5 · **Ratio:** 3 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Música ×1,3, bordes parpadeantes, rodillos instantáneos y un contador «¡10 respuestas más!».
- **Instinto o sesgo:** Activación, regla pico-final
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [NN/g: regla pico-final (Kahneman)](https://www.nngroup.com/articles/peak-end-rule/) · [Schüll, Addiction by Design (Princeton, 2012)](https://www.natashadowschull.org/addiction-by-design/)
- **Estado:** implementada sí (t82u) · `FRENZY_MS + setFrenzy() + audio.setTempo()`

### 11. Cofre con probabilidades visibles y garantía
- **Categoría:** Cofres y colección · **Impacto:** 3/5 · **Esfuerzo:** 1/5 · **Ratio:** 3 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Muestra los porcentajes y garantiza una legendaria cada 20 cofres. Es la salvaguarda recomendada.
- **Instinto o sesgo:** Transparencia, costo hundido
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Zendle & Cairns 2018: cajas de botín y juego problemático (PLOS ONE)](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0206767) · [Xiao 2024: regulación de loot boxes en el mundo](https://journals.sagepub.com/doi/10.1089/glr2.2024.0006)
- **Estado:** implementada sí (t82u) · `RARITY visible + rollRarity() (legendaria cada 20)`

### 12. Escala de celebración de 4 niveles · TOP 9
- **Categoría:** Juice sensorial · **Impacto:** 5/5 · **Esfuerzo:** 2/5 · **Ratio:** 2.5 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Cada premio se celebra según su tamaño: pequeño (tintineo), medio (monedas + flash), grande (lluvia + temblor), MEGA (pantalla dorada, voz «JACKPOT»). Evita la habituación al mismo «¡GANASTE +25!».
- **Instinto o sesgo:** Habituación, anticipación, regla pico-final
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Yu-kai Chou: mecánicas de Candy Crush (mapa, vidas, estrellas, feedback)](https://yukaichou.com/gamification-study/game-mechanics-research-candy-crush-addicting/) · [NN/g: regla pico-final (Kahneman)](https://www.nngroup.com/articles/peak-end-rule/) · [Schüll, Addiction by Design (Princeton, 2012)](https://www.natashadowschull.org/addiction-by-design/)
- **Estado:** implementada sí (t81u) · `tierOf() + celebrate()`

### 13. Meta de sesión: 3 objetivos visibles · TOP 10
- **Categoría:** Progreso y metas · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Al empezar se muestran tres tareas con tic (p. ej. «10 aciertos», «recupera 2 errores», «llega a ×3»). Cada una paga un cofre-llave; las tres, un cofre extra. Da sentido a los 45 s.
- **Instinto o sesgo:** Zeigarnik, competencia (SDT)
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Meta-análisis Zeigarnik/Ovsiankina (2025, Nature HSSC)](https://www.nature.com/articles/s41599-025-05000-w) · [Ryan & Deci 2000, teoría de la autodeterminación](https://pubmed.ncbi.nlm.nih.gov/11392867) · [Kivetz, Urminsky & Zheng 2006, Goal-gradient (Columbia)](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration)
- **Estado:** implementada sí (t81u) · `pickGoals() / checkGoals()`

### 14. Palabra dorada ×5
- **Categoría:** Aprendizaje ligado · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Cada 9 respuestas una palabra aparece con marco dorado: acertarla paga ×5 y la voz la repite. La sorpresa depende de aprender, no de la suerte.
- **Instinto o sesgo:** Recompensa variable ligada al logro
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Ferster & Skinner, Schedules of Reinforcement: razón variable (B. F. Skinner Foundation)](https://www.bfskinner.org/wp-content/uploads/2015/05/Schedules_of_Reinforcement_PDF.pdf) · [Roediger & Karpicke 2006, efecto de la evaluación](https://journals.sagepub.com/doi/10.1111/j.1467-9280.2006.01693.x)
- **Estado:** implementada sí (t81u) · `GOLDEN_WORD`

### 15. Jackpot progresivo con garantía (pity)
- **Categoría:** Recompensa variable · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** La probabilidad de jackpot sube con cada tirada sin él y se garantiza en la 25.ª. Hoy hay 47 % de sesiones sin ver un jackpot.
- **Instinto o sesgo:** Costo hundido, persecución de pérdidas
- **Riesgo:** Los contadores de garantía son habituales en gacha; mostrar las probabilidades reduce el riesgo regulatorio.
- **Fuentes:** [Zendle & Cairns 2018: cajas de botín y juego problemático (PLOS ONE)](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0206767) · [Arkes & Blumer 1985, The psychology of sunk cost](https://doi.org/10.1016/0749-5978(85)90049-4) · [Xiao 2024: regulación de loot boxes en el mundo](https://journals.sagepub.com/doi/10.1089/glr2.2024.0006)
- **Estado:** implementada sí (t82u) · `jackpotChance() / PITY`

### 16. Estrellas ★ por sesión
- **Categoría:** Progreso y metas · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** 1-3 estrellas según puntos y errores recuperados, con los umbrales visibles durante la partida, como los niveles de Candy Crush.
- **Instinto o sesgo:** Competencia, completar
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Yu-kai Chou: mecánicas de Candy Crush (mapa, vidas, estrellas, feedback)](https://yukaichou.com/gamification-study/game-mechanics-research-candy-crush-addicting/) · [Ryan & Deci 2000, teoría de la autodeterminación](https://pubmed.ncbi.nlm.nih.gov/11392867)
- **Estado:** implementada sí (t82u) · `starsOf() / nextStar()`

### 17. Congelador de racha ganado jugando
- **Categoría:** Rachas · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Cada 5 sesiones ganas un «congelador» que cubre un día perdido (máx. 2). Reduce la ansiedad sin perder el efecto de pérdida.
- **Instinto o sesgo:** Aversión a la pérdida con flexibilidad
- **Riesgo:** Duolingo lo usa y mejoró la retención; es el contrapeso ético de la racha perdible.
- **Fuentes:** [Duolingo: cómo la racha construye hábito, freeze y pérdida](https://blog.duolingo.com/how-duolingo-streak-builds-habit/) · [Duolingo: Weekend Amulet (+4 % vuelven a la semana)](https://blog.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals/)
- **Estado:** implementada sí (t82u) · `earnFreeze() / applyFreezes()`

### 18. Cliffhanger de fin de ronda
- **Categoría:** Aprendizaje ligado · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** La pantalla final muestra «Tu próxima palabra a dominar: “receipt” — te falta 1 acierto» y un botón que arranca justo con ella.
- **Instinto o sesgo:** Zeigarnik, Ovsiankina
- **Riesgo:** El meta-análisis no halla mejor memoria para lo interrumpido, sí ganas de retomarlo.
- **Fuentes:** [Meta-análisis Zeigarnik/Ovsiankina (2025, Nature HSSC)](https://www.nature.com/articles/s41599-025-05000-w) · [Overbaked: psicología de lo inacabado en juegos](https://overbaked.studio/blog/psychology-of-completion-in-games/)
- **Estado:** implementada sí (t82u) · `cliffhanger()` · versión más cercana: El botón no arranca justo con esa palabra: el orden lo decide el motor de memoria, que no se toca. Se muestra la palabra junto al «UNA MÁS».

### 19. Palabras «a punto de olvidarse»
- **Categoría:** Aprendizaje ligado · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Panel «3 palabras en peligro»: las dominadas cuyo repaso vence hoy. Salvarlas da fichas. Une aversión a la pérdida con el espaciado real.
- **Instinto o sesgo:** Aversión a la pérdida de conocimiento
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Cepeda et al. 2006, práctica espaciada (Psychological Bulletin)](https://doi.org/10.1037/0033-2909.132.3.354) · [Kahneman, Knetsch & Thaler 1990, efecto dotación (J. Political Economy)](https://www.journals.uchicago.edu/doi/10.1086/261737)
- **Estado:** implementada sí (t82u) · `dangerWords() + bonus al repasarlas`

### 20. Ronda interrumpida que se puede retomar
- **Categoría:** Juego continuo · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Si sales con «Terminar», queda guardada «ronda a medias: te quedaban 18 s». Un toque la continúa con ×2.
- **Instinto o sesgo:** Zeigarnik / Ovsiankina
- **Riesgo:** Ver §4.
- **Fuentes:** [Meta-análisis Zeigarnik/Ovsiankina (2025, Nature HSSC)](https://www.nature.com/articles/s41599-025-05000-w) · [Overbaked: psicología de lo inacabado en juegos](https://overbaked.studio/blog/psychology-of-completion-in-games/)
- **Estado:** implementada sí (t82u) · `savePending() / pendingOffer()` · versión más cercana: El reloj de 45 s es núcleo: la ronda no se reanuda con los segundos que quedaban; esos segundos vuelven como ventana ×2 al empezar una ronda nueva.

### 21. Desafío del día con la misma ronda para todos
- **Categoría:** Social · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Un set diario fijo de 15 palabras, el mismo para todos, con una sola oportunidad de cofre doble. Escasez y conversación.
- **Instinto o sesgo:** Escasez, normas sociales
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Northeastern: qué hace grande a Wordle (una al día, cuadrícula)](https://news.northeastern.edu/2022/01/21/what-makes-wordle-so-g-r-e-a-t/) · [NYT: Everyone Wants to Be Wordle](https://www.nytimes.com/2022/01/14/crosswords/everyone-wants-to-be-wordle.html)
- **Estado:** implementada sí (t82u) · `dailyChallenge() / challengeDone()` · versión más cercana: Lo común a todos es el objetivo del día (semilla por fecha), no la lista de palabras, que la elige el motor de memoria.

### 22. Racha con hitos 3/7/14/30
- **Categoría:** Rachas · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Cada hito abre un cofre mayor y deja una insignia visible junto a la llama.
- **Instinto o sesgo:** Gradiente de meta, aversión a la pérdida
- **Riesgo:** Ver §4.
- **Fuentes:** [Duolingo: cómo la racha construye hábito, freeze y pérdida](https://blog.duolingo.com/how-duolingo-streak-builds-habit/) · [Kivetz, Urminsky & Zheng 2006, Goal-gradient (Columbia)](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration)
- **Estado:** implementada sí (t82u) · `streakMilestone()`

### 23. Rodillos calientes por racha real
- **Categoría:** Recompensa variable · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** La probabilidad de símbolo premium sube con tu racha de aciertos. Se ve un halo «CALIENTE». Une habilidad y azar.
- **Instinto o sesgo:** Creencia de «mano caliente», competencia
- **Riesgo:** Alimenta la falacia del jugador si se presenta como causalidad del azar.
- **Fuentes:** [Revisión narrativa: tragamonedas = razón aleatoria, victorias tempranas y falacia del jugador](https://www.tandfonline.com/doi/full/10.1080/19012276.2019.1616320) · [Ryan & Deci 2000, teoría de la autodeterminación](https://pubmed.ncbi.nlm.nih.gov/11392867)
- **Estado:** implementada sí (t82u) · `heat() + spin({ hot })`

### 24. Revelado lento del cofre
- **Categoría:** Juice sensorial · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** El cofre brilla del color de la rareza antes de abrirse, con tic-tic y una pausa de 1,2 s.
- **Instinto o sesgo:** Anticipación
- **Riesgo:** Ver §4.
- **Fuentes:** [Schüll, Addiction by Design (Princeton, 2012)](https://www.natashadowschull.org/addiction-by-design/) · [Clark et al. 2013 (near-miss) resumido en Reducing Gambling Harms](https://www.reducinggamblingharms.org/addiction-by-design-slot-machine-psychology/)
- **Estado:** implementada sí (t82u) · `chest(): brillo de rareza 1,2 s`

### 25. Ruleta diaria
- **Categoría:** Recompensa variable · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** alto
- **Cómo funciona en Time Rush:** Una vez al día, una ruleta de 8 sectores en la pantalla de inicio; la aguja se frena «casi» en el premio mayor.
- **Instinto o sesgo:** Recompensa variable, near-miss
- **Riesgo:** Ruleta + near-miss es una mecánica de casino directa; solo con fichas ficticias y nunca con menores.
- **Fuentes:** [Clark et al. 2013 (near-miss) resumido en Reducing Gambling Harms](https://www.reducinggamblingharms.org/addiction-by-design-slot-machine-psychology/) · [Ferster & Skinner, Schedules of Reinforcement: razón variable (B. F. Skinner Foundation)](https://www.bfskinner.org/wp-content/uploads/2015/05/Schedules_of_Reinforcement_PDF.pdf)
- **Estado:** implementada sí (t82u) · `spinWheel() + #dkWheelBox`

### 26. Doble o nada final
- **Categoría:** Recompensa variable · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** alto
- **Cómo funciona en Time Rush:** En los últimos 10 s puedes arriesgar las fichas de la sesión a un ×2 o perderlas.
- **Instinto o sesgo:** Búsqueda de riesgo tras pérdidas
- **Riesgo:** Es apuesta pura con moneda ficticia; los casinos sociales se asocian al paso al juego real.
- **Fuentes:** [Revisión narrativa: tragamonedas = razón aleatoria, victorias tempranas y falacia del jugador](https://www.tandfonline.com/doi/full/10.1080/19012276.2019.1616320) · [Casinos sociales y riesgo de juego en jóvenes (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5264407/)
- **Estado:** implementada sí (t82u) · `doubleOrNothing() + #dkDouble`

### 27. Dificultad en la zona del 85 %
- **Categoría:** Aprendizaje ligado · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Ajusta el nivel para mantener ~85 % de aciertos: sin aburrir ni frustrar. Mantiene el flujo y alimenta la racha.
- **Instinto o sesgo:** Flujo, competencia
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Wilson et al. 2019, regla del 85 % (Nature Communications)](https://www.nature.com/articles/s41467-019-12552-4) · [Ryan & Deci 2000, teoría de la autodeterminación](https://pubmed.ncbi.nlm.nih.gov/11392867)
- **Estado:** implementada sí (t82u) · `zoneOf()` · versión más cercana: La dificultad ya la adapta el motor de aprendizaje, que no se toca; Dark muestra la precisión frente al 85 % y paga un bonus dentro de la zona.

### 28. Tabla «a un paso del puesto»
- **Categoría:** Casi-premio · **Impacto:** 4/5 · **Esfuerzo:** 2/5 · **Ratio:** 2 · **Riesgo:** alto
- **Cómo funciona en Time Rush:** El ranking marca al jugador siempre a pocos puntos del puesto superior, empujando a «una más».
- **Instinto o sesgo:** Near-miss social
- **Riesgo:** Si la distancia se fabrica en vez de calcularla, es engañoso.
- **Fuentes:** [Clark et al. 2013 (near-miss) resumido en Reducing Gambling Harms](https://www.reducinggamblingharms.org/addiction-by-design-slot-machine-psychology/) · [Lenny’s Newsletter: ligas y notificaciones de Duolingo (+17 % de tiempo de estudio)](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth)
- **Estado:** implementada sí (t82u) · `tightBoard()`

### 29. Pausa inteligente con premio de despedida
- **Categoría:** Juego continuo · **Impacto:** 2/5 · **Esfuerzo:** 1/5 · **Ratio:** 2 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Cada 10 rondas ofrece «terminar con bono» y muestra el tiempo jugado. Cierra con un pico y reduce el riesgo.
- **Instinto o sesgo:** Cierre positivo, regla pico-final
- **Riesgo:** Es una salvaguarda; baja un poco el «una más» pero protege la confianza.
- **Fuentes:** [NN/g: regla pico-final (Kahneman)](https://www.nngroup.com/articles/peak-end-rule/) · [Better Internet for Kids (UE): diseño persuasivo](https://better-internet-for-kids.europa.eu/en/learning-corners/teachers-and-educators/persuasive-design) · [FTC 2022, Bringing Dark Patterns to Light](https://search.ftc.gov/system/files/ftc_gov/pdf/P214800%20Dark%20Patterns%20Report%209.14.2022%20-%20FINAL.pdf)
- **Estado:** implementada sí (t82u) · `pauseOffer() + #dkPause`

### 30. Ligas semanales con zona de descenso
- **Categoría:** Social · **Impacto:** 5/5 · **Esfuerzo:** 3/5 · **Ratio:** 1.67 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Bronce → Diamante con 20 bots etiquetados como simulados; los 5 últimos bajan. Muestra «estás en descenso» en vivo.
- **Instinto o sesgo:** Comparación social, aversión a la pérdida
- **Riesgo:** Duolingo reportó +17 % de tiempo de estudio; con rivales ficticios exige etiqueta clara.
- **Fuentes:** [Lenny’s Newsletter: ligas y notificaciones de Duolingo (+17 % de tiempo de estudio)](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth)
- **Estado:** implementada sí (t82u) · `leagueState() / leagueBoard()`

### 31. Mapa de progreso «Camino KELO»
- **Categoría:** Progreso y metas · **Impacto:** 5/5 · **Esfuerzo:** 3/5 · **Ratio:** 1.67 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Camino de 50 nodos; cada sesión avanza según aciertos y hay un jefe cada 5 nodos. Se ve entre sesiones y crea una meta de largo plazo.
- **Instinto o sesgo:** Gradiente de meta, completar
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Yu-kai Chou: mecánicas de Candy Crush (mapa, vidas, estrellas, feedback)](https://yukaichou.com/gamification-study/game-mechanics-research-candy-crush-addicting/) · [TIME: Candy Crush’s Architects of Addiction](https://time.com/archive/6644409/candy-crushs-architects-of-addiction/) · [Kivetz, Urminsky & Zheng 2006, Goal-gradient (Columbia)](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration)
- **Estado:** implementada sí (t82u) · `pathAdvance()`

### 32. Cuadrícula para compartir tipo Wordle
- **Categoría:** Social · **Impacto:** 3/5 · **Esfuerzo:** 2/5 · **Ratio:** 1.5 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Botón «Copiar resultado» con 🟩🟨🟥 de la sesión, el combo máximo y las palabras recuperadas, sin spoilers.
- **Instinto o sesgo:** Prueba social, identidad
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Northeastern: qué hace grande a Wordle (una al día, cuadrícula)](https://news.northeastern.edu/2022/01/21/what-makes-wordle-so-g-r-e-a-t/) · [NYT: Everyone Wants to Be Wordle](https://www.nytimes.com/2022/01/14/crosswords/everyone-wants-to-be-wordle.html)
- **Estado:** implementada sí (t82u) · `shareGrid()`

### 33. Hora feliz personalizada
- **Categoría:** Tiempo y FOMO · **Impacto:** 3/5 · **Esfuerzo:** 2/5 · **Ratio:** 1.5 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Ventana ×2 en la hora a la que sueles jugar, con cuenta regresiva en el inicio.
- **Instinto o sesgo:** FOMO, señal de hábito
- **Riesgo:** Ver §4.
- **Fuentes:** [Stanford: Fogg Behavior Model (motivación + capacidad + aviso)](https://behaviordesign.stanford.edu/resources/fogg-behavior-model)
- **Estado:** implementada sí (t82u) · `noteHour() / happyHour()`

### 34. Voz de locutor con inglés
- **Categoría:** Juice sensorial · **Impacto:** 3/5 · **Esfuerzo:** 2/5 · **Ratio:** 1.5 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Frases cortas en inglés por nivel de premio («Nice!», «Awesome!», «JACKPOT!»), que refuerzan vocabulario y euforia.
- **Instinto o sesgo:** Refuerzo sensorial
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Yu-kai Chou: mecánicas de Candy Crush (mapa, vidas, estrellas, feedback)](https://yukaichou.com/gamification-study/game-mechanics-research-candy-crush-addicting/)
- **Estado:** implementada sí (t82u) · `ANNOUNCER + celebrate()`

### 35. Álbum de símbolos y colecciones
- **Categoría:** Cofres y colección · **Impacto:** 3/5 · **Esfuerzo:** 2/5 · **Ratio:** 1.5 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Cada símbolo y cofre abierto llena un álbum; completar una serie da una insignia. Muestra huecos vacíos.
- **Instinto o sesgo:** Completar, Zeigarnik
- **Riesgo:** Ver §4.
- **Fuentes:** [Overbaked: psicología de lo inacabado en juegos](https://overbaked.studio/blog/psychology-of-completion-in-games/) · [Kahneman, Knetsch & Thaler 1990, efecto dotación (J. Political Economy)](https://www.journals.uchicago.edu/doi/10.1086/261737)
- **Estado:** implementada sí (t82u) · `albumAdd() / SERIES`

### 36. Fantasma de tu mejor partida
- **Categoría:** Social · **Impacto:** 4/5 · **Esfuerzo:** 3/5 · **Ratio:** 1.33 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Barra paralela con tu mejor ritmo: ves si vas por delante o detrás. Superarlo da cofre.
- **Instinto o sesgo:** Competencia, autonomía
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Ryan & Deci 2000, teoría de la autodeterminación](https://pubmed.ncbi.nlm.nih.gov/11392867)
- **Estado:** implementada sí (t82u) · `ghostAt() + ghostRun`

### 37. Rodillos con las palabras de la sesión
- **Categoría:** Aprendizaje ligado · **Impacto:** 4/5 · **Esfuerzo:** 3/5 · **Ratio:** 1.33 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Los símbolos de los rodillos son las palabras recién vistas (🐱 cat). Tres iguales dan «Triple palabra» y la voz la pronuncia.
- **Instinto o sesgo:** Variedad, recuperación
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Roediger & Karpicke 2006, efecto de la evaluación](https://journals.sagepub.com/doi/10.1111/j.1467-9280.2006.01693.x) · [Cepeda et al. 2006, práctica espaciada (Psychological Bulletin)](https://doi.org/10.1037/0033-2909.132.3.354)
- **Estado:** implementada sí (t82u) · `wordFits() + WORD_REEL_P`

### 38. Cadena en cascada (estilo Candy Crush)
- **Categoría:** Juice sensorial · **Impacto:** 4/5 · **Esfuerzo:** 3/5 · **Ratio:** 1.33 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Tras un premio, los símbolos caen y hay una tirada gratis si la siguiente respuesta llega en menos de 1,5 s. Se encadenan hasta 4.
- **Instinto o sesgo:** Cascadas, anticipación
- **Riesgo:** Ver §4.
- **Fuentes:** [Yu-kai Chou: mecánicas de Candy Crush (mapa, vidas, estrellas, feedback)](https://yukaichou.com/gamification-study/game-mechanics-research-candy-crush-addicting/)
- **Estado:** implementada sí (t82u) · `cascadeNext() + applySpin({ free })`

### 39. Boosters previos a la ronda
- **Categoría:** Cofres y colección · **Impacto:** 4/5 · **Esfuerzo:** 3/5 · **Ratio:** 1.33 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Antes de jugar eliges con fichas: +5 s, escudo extra o arranque ×2. Da control y gasto de fichas.
- **Instinto o sesgo:** Efecto dotación, control
- **Riesgo:** Ver §4.
- **Fuentes:** [Yu-kai Chou: mecánicas de Candy Crush (mapa, vidas, estrellas, feedback)](https://yukaichou.com/gamification-study/game-mechanics-research-candy-crush-addicting/) · [Kahneman, Knetsch & Thaler 1990, efecto dotación (J. Political Economy)](https://www.journals.uchicago.edu/doi/10.1086/261737)
- **Estado:** implementada sí (t82u) · `BOOSTERS / buyBoosters()` · versión más cercana: «+5 s» pasó a «+5 s de ×3»: el reloj de 45 s no cambia.

### 40. Ranuras de cofre con ronda (no con tiempo)
- **Categoría:** Cofres y colección · **Impacto:** 4/5 · **Esfuerzo:** 3/5 · **Ratio:** 1.33 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** 4 ranuras: cada cofre se abre al acumular N aciertos, no esperando horas. Ranuras llenas generan ganas de jugar para vaciarlas.
- **Instinto o sesgo:** Aversión a la pérdida, completar
- **Riesgo:** Clash Royale usaba temporizadores y los eliminó; aquí no hay espera.
- **Fuentes:** [Game Developer: Deconstructing Clash Royale (cofres con temporizador)](https://www.gamedeveloper.com/business/deconstructing-clash-royale) · [PocketGamer.biz: gacha y retención de Clash Royale](https://www.pocketgamer.biz/monetizer-mavens-on-clash-royale/)
- **Estado:** implementada sí (t82u) · `earnChest() / slotTick() / readyCount()`

### 41. Multilínea con pequeños premios constantes
- **Categoría:** Casi-premio · **Impacto:** 4/5 · **Esfuerzo:** 3/5 · **Ratio:** 1.33 · **Riesgo:** alto
- **Cómo funciona en Time Rush:** Cinco líneas de pago visibles: casi todas las tiradas iluminan alguna línea con +2 a +8 fichas, que cuestan 10.
- **Instinto o sesgo:** Pérdidas disfrazadas de ganancias
- **Riesgo:** El estudio de Dixon vincula la excitación del LDW con el juego problemático.
- **Fuentes:** [Dixon et al. 2010, Losses disguised as wins (Addiction)](https://onlinelibrary.wiley.com/doi/10.1111/j.1360-0443.2010.03050.x)
- **Estado:** implementada sí (t82u) · `paylines() + spin({ lines })`

### 42. Recordatorio de racha limitado a 1 al día
- **Categoría:** Rachas · **Impacto:** 4/5 · **Esfuerzo:** 3/5 · **Ratio:** 1.33 · **Riesgo:** alto
- **Cómo funciona en Time Rush:** Aviso opcional (Web Push con consentimiento) «tu racha vence a las 22:00», máximo uno diario.
- **Instinto o sesgo:** Aversión a la pérdida, aviso (Fogg)
- **Riesgo:** Los avisos de pérdida se señalan como nudge contra el interés del menor.
- **Fuentes:** [Lenny’s Newsletter: ligas y notificaciones de Duolingo (+17 % de tiempo de estudio)](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth) · [Stanford: Fogg Behavior Model (motivación + capacidad + aviso)](https://behaviordesign.stanford.edu/resources/fogg-behavior-model)
- **Estado:** implementada sí (t82u) · `streakReminder() + #dkRemind` · versión más cercana: Aviso dentro de la página (banner con cuenta atrás, uno al día), sin Web Push ni e-mail.

### 43. Jardín de palabras dominadas
- **Categoría:** Aprendizaje ligado · **Impacto:** 4/5 · **Esfuerzo:** 3/5 · **Ratio:** 1.33 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Cada palabra dominada es una gema en una bóveda que crece y se puede mostrar. Perder el repaso la apaga.
- **Instinto o sesgo:** Efecto dotación, costo hundido
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Kahneman, Knetsch & Thaler 1990, efecto dotación (J. Political Economy)](https://www.journals.uchicago.edu/doi/10.1086/261737) · [Arkes & Blumer 1985, The psychology of sunk cost](https://doi.org/10.1016/0749-5978(85)90049-4) · [Cepeda et al. 2006, práctica espaciada (Psychological Bulletin)](https://doi.org/10.1037/0033-2909.132.3.354)
- **Estado:** implementada sí (t82u) · `garden()`

### 44. Rival fantasma con nombre
- **Categoría:** Social · **Impacto:** 4/5 · **Esfuerzo:** 3/5 · **Ratio:** 1.33 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Un rival simulado con avatar que adelantas durante la partida; si pierdes, revancha inmediata.
- **Instinto o sesgo:** Competencia, revancha
- **Riesgo:** Ver §4.
- **Fuentes:** [Lenny’s Newsletter: ligas y notificaciones de Duolingo (+17 % de tiempo de estudio)](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth)
- **Estado:** implementada sí (t82u) · `rivalPlan() / rivalScore()`

### 45. Pase de temporada gratuito de 30 niveles
- **Categoría:** Progreso y metas · **Impacto:** 5/5 · **Esfuerzo:** 4/5 · **Ratio:** 1.25 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** XP por cada respuesta correcta. Solo vía gratuita: fichas, insignias y skins.
- **Instinto o sesgo:** Costo hundido, completar
- **Riesgo:** Sin vía de pago no hay riesgo FTC; el riesgo es la presión de completarlo.
- **Fuentes:** [Game Developer: Deconstructing Clash Royale (cofres con temporizador)](https://www.gamedeveloper.com/business/deconstructing-clash-royale) · [Arkes & Blumer 1985, The psychology of sunk cost](https://doi.org/10.1016/0749-5978(85)90049-4)
- **Estado:** implementada sí (t82u) · `passAdd() / passReward()`

### 46. Vidas con recarga
- **Categoría:** Tiempo y FOMO · **Impacto:** 3/5 · **Esfuerzo:** 3/5 · **Ratio:** 1 · **Riesgo:** alto
- **Cómo funciona en Time Rush:** 5 vidas; empezar una ronda gasta una y se recargan en 25 min o con fichas.
- **Instinto o sesgo:** Escasez, aversión a la pérdida
- **Riesgo:** Esperas artificiales para presionar el gasto son un patrón oscuro, sobre todo con menores.
- **Fuentes:** [TIME: Candy Crush’s Architects of Addiction](https://time.com/archive/6644409/candy-crushs-architects-of-addiction/) · [Yu-kai Chou: mecánicas de Candy Crush (mapa, vidas, estrellas, feedback)](https://yukaichou.com/gamification-study/game-mechanics-research-candy-crush-addicting/)
- **Estado:** implementada sí (t82u) · `livesNow() / useLife() / refillLives() + canStart()`

### 47. Prestigio tras 50 palabras dominadas
- **Categoría:** Progreso y metas · **Impacto:** 3/5 · **Esfuerzo:** 3/5 · **Ratio:** 1 · **Riesgo:** medio
- **Cómo funciona en Time Rush:** Reinicia el medidor cosmético a cambio de un multiplicador permanente +10 %.
- **Instinto o sesgo:** Costo hundido, progresión
- **Riesgo:** Ver §4.
- **Fuentes:** [Arkes & Blumer 1985, The psychology of sunk cost](https://doi.org/10.1016/0749-5978(85)90049-4)
- **Estado:** implementada sí (t82u) · `canPrestige() / prestige()`

### 48. Duplicados a polvo
- **Categoría:** Cofres y colección · **Impacto:** 3/5 · **Esfuerzo:** 3/5 · **Ratio:** 1 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Las insignias repetidas se convierten en polvo para fabricar la que quieres.
- **Instinto o sesgo:** Efecto dotación
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Kahneman, Knetsch & Thaler 1990, efecto dotación (J. Political Economy)](https://www.journals.uchicago.edu/doi/10.1086/261737)
- **Estado:** implementada sí (t82u) · `addBadge() / craft()`

### 49. Avatar y skins de rodillos
- **Categoría:** Identidad · **Impacto:** 3/5 · **Esfuerzo:** 3/5 · **Ratio:** 1 · **Riesgo:** bajo
- **Cómo funciona en Time Rush:** Cambia el tema de los rodillos y el avatar con fichas. Es identidad, no ventaja.
- **Instinto o sesgo:** Efecto dotación, autonomía
- **Riesgo:** Sin riesgo particular con fichas ficticias.
- **Fuentes:** [Kahneman, Knetsch & Thaler 1990, efecto dotación (J. Political Economy)](https://www.journals.uchicago.edu/doi/10.1086/261737) · [Ryan & Deci 2000, teoría de la autodeterminación](https://pubmed.ncbi.nlm.nih.gov/11392867)
- **Estado:** implementada sí (t82u) · `SKINS / buySkin() / buyAvatar()`

## 4. Riesgo ético y legal (resumen)
- **Dinero real:** ninguna función lo usa. Las fichas son ficticias, no se compran ni se canjean.
- **Loot boxes:** la evidencia correlaciona el gasto en cajas con el juego problemático (r = 0,26) y Bélgica y Países Bajos las trataron como juego; con fichas ganadas jugando y sin pago el riesgo legal baja, pero la presentación es la misma.
- **Casinos sociales:** el gasto en fichas virtuales se asocia con paso a juego con dinero; aquí no hay compra.
- **Dark patterns (FTC):** la FTC multó a Epic con 245 M USD por patrones oscuros de cobro y cancelación; Time Rush no cobra, pero los avisos de pérdida, la urgencia fabricada y la salida difícil son categorías señaladas.
- **Menores:** el Código de Diseño Apropiado para la Edad del Reino Unido (ICO) y la guía europea sobre diseño persuasivo cuestionan los nudges contra el interés del menor. Las funciones de riesgo alto no deben mostrarse a menores.
- **Salvaguardas que se mantienen:** sesión de 45 s, «Terminar» siempre visible, «No, gracias» en «una más», etiquetas «ficticio» y «simulado», y las métricas Ético vs Dark para decidir con datos.

## 5. Estado de implementación (t82u)
Las 49 están implementadas en el Modo Dark (`site/academy/time-rush/modes/dark.mjs` y `modes/dark-extra.mjs`): el top 10 y la palabra dorada en t81u, las otras 38 en t82u a pedido del dueño («ponles todas»), incluidas las de riesgo alto. Siempre con fichas ficticias, sin dinero real, sin compras y con avisos solo dentro de la página. El modo Ético y el núcleo de aprendizaje no cambian. Seis son la versión más cercana posible sin tocar el núcleo (n.º 15, 17, 20, 27, 35 y 40); el motivo está en la tabla.

| n.º | Función | Implementada | Versión | Código | Nota |
|---|---|---|---|---|---|
#### Top 10 (t81u) en detalle
| Top | Función | Dónde |
|---|---|---|
| 1 | Premio de bienvenida | `welcomeSpin()`: la primera respuesta correcta paga +150 con rodillos 7️⃣7️⃣7️⃣ y ×3 durante 5 s |
| 2 | Barra de cofre en vivo | `addProgress()` y `#dkChestBar`; en t81u el cofre se completaba con 600 fichas ganadas (ahora 1.000 puntos de cofre) |
| 3 | «Te faltan N fichas» | `endGoal()` en la pantalla final |
| 4 | Cadena de rondas | `chainBonus()`: en t81u +100, +200… hasta +500; en t82u +200… hasta +1.000 |
| 5 | Ritmo de máquina | rodillos a 110/220/350 ms; 900 ms solo en premio grande o casi-jackpot |
| 6 | Ronda final dorada | últimos 5 s con pagos ×2, borde dorado y flash |
| 7 | Ranking en vivo | `rankInfo()` en la línea que rota bajo las metas |
| 8 | Hat-trick | `hatTrick()`: la 3.ª ronda del día da un cofre a tu ranura |
| 9 | Celebración en 4 niveles | `tierOf()`: pequeña, media, grande y mega |
| 10 | Metas de sesión | `pickGoals()` y `checkGoals()`: 3 metas, cada una suma puntos de cofre |
| extra | Palabra dorada | el reto dorado del motor: ×5 en t81u, ×3 en t82u |

Las 49 en detalle:

| n.º | Función | Implementada | Versión | Código | Nota |
|---|---|---|---|---|---|
| 1 | Premio de bienvenida en 3 s | sí | t81u | `welcomeSpin()` |  |
| 2 | Barra «Cofre en vivo» dentro de la partida | sí | t81u | `addProgress() + barra #dkChestBar` |  |
| 3 | Escala de celebración de 4 niveles | sí | t81u | `tierOf() + celebrate()` |  |
| 4 | Ritmo de máquina: tirada de 350 ms, suspenso solo en premios grandes | sí | t81u | `paradas 110/220/350 ms en answer()` |  |
| 5 | «Te faltan N fichas» para el cofre al terminar | sí | t81u | `endGoal()` |  |
| 6 | Cadena de rondas escalonada | sí | t81u | `chainBonus()` |  |
| 7 | Ronda final dorada (cierre en pico) | sí | t81u | `FINAL_MS en tick()` |  |
| 8 | Meta de sesión: 3 objetivos visibles | sí | t81u | `pickGoals() / checkGoals()` |  |
| 9 | Palabra dorada ×5 | sí | t81u | `GOLDEN_WORD` |  |
| 10 | Distancia al ranking en vivo | sí | t81u | `rankInfo() + ticker()` |  |
| 11 | Jackpot progresivo con garantía (pity) | sí | t82u | `jackpotChance() / PITY` |  |
| 12 | Racha de sesiones del día (Hat-trick) | sí | t81u | `hatTrick()` |  |
| 13 | Estrellas ★ por sesión | sí | t82u | `starsOf() / nextStar()` |  |
| 14 | Congelador de racha ganado jugando | sí | t82u | `earnFreeze() / applyFreezes()` |  |
| 15 | Cliffhanger de fin de ronda | sí | t82u | `cliffhanger()` | Versión más cercana: El botón no arranca justo con esa palabra: el orden lo decide el motor de memoria, que no se toca. Se muestra la palabra junto al «UNA MÁS». |
| 16 | Palabras «a punto de olvidarse» | sí | t82u | `dangerWords() + bonus al repasarlas` |  |
| 17 | Ronda interrumpida que se puede retomar | sí | t82u | `savePending() / pendingOffer()` | Versión más cercana: El reloj de 45 s es núcleo: la ronda no se reanuda con los segundos que quedaban; esos segundos vuelven como ventana ×2 al empezar una ronda nueva. |
| 18 | Ligas semanales con zona de descenso | sí | t82u | `leagueState() / leagueBoard()` |  |
| 19 | Mapa de progreso «Camino KELO» | sí | t82u | `pathAdvance()` |  |
| 20 | Desafío del día con la misma ronda para todos | sí | t82u | `dailyChallenge() / challengeDone()` | Versión más cercana: Lo común a todos es el objetivo del día (semilla por fecha), no la lista de palabras, que la elige el motor de memoria. |
| 21 | Cuadrícula para compartir tipo Wordle | sí | t82u | `shareGrid()` |  |
| 22 | Fantasma de tu mejor partida | sí | t82u | `ghostAt() + ghostRun` |  |
| 23 | Racha con hitos 3/7/14/30 | sí | t82u | `streakMilestone()` |  |
| 24 | Rodillos calientes por racha real | sí | t82u | `heat() + spin({ hot })` |  |
| 25 | Rodillos con las palabras de la sesión | sí | t82u | `wordFits() + WORD_REEL_P` |  |
| 26 | Cadena en cascada (estilo Candy Crush) | sí | t82u | `cascadeNext() + applySpin({ free })` |  |
| 27 | Boosters previos a la ronda | sí | t82u | `BOOSTERS / buyBoosters()` | Versión más cercana: «+5 s» pasó a «+5 s de ×3»: el reloj de 45 s no cambia. |
| 28 | Ranuras de cofre con ronda (no con tiempo) | sí | t82u | `earnChest() / slotTick() / readyCount()` |  |
| 29 | Pase de temporada gratuito de 30 niveles | sí | t82u | `passAdd() / passReward()` |  |
| 30 | Revelado lento del cofre | sí | t82u | `chest(): brillo de rareza 1,2 s` |  |
| 31 | Ruleta diaria | sí | t82u | `spinWheel() + #dkWheelBox` |  |
| 32 | Doble o nada final | sí | t82u | `doubleOrNothing() + #dkDouble` |  |
| 33 | Multilínea con pequeños premios constantes | sí | t82u | `paylines() + spin({ lines })` |  |
| 34 | Vidas con recarga | sí | t82u | `livesNow() / useLife() / refillLives() + canStart()` |  |
| 35 | Recordatorio de racha limitado a 1 al día | sí | t82u | `streakReminder() + #dkRemind` | Versión más cercana: Aviso dentro de la página (banner con cuenta atrás, uno al día), sin Web Push ni e-mail. |
| 36 | Hora feliz personalizada | sí | t82u | `noteHour() / happyHour()` |  |
| 37 | Bono de regreso tras ausencia | sí | t82u | `returnBonus()` |  |
| 38 | Jardín de palabras dominadas | sí | t82u | `garden()` |  |
| 39 | Prestigio tras 50 palabras dominadas | sí | t82u | `canPrestige() / prestige()` |  |
| 40 | Dificultad en la zona del 85 % | sí | t82u | `zoneOf()` | Versión más cercana: La dificultad ya la adapta el motor de aprendizaje, que no se toca; Dark muestra la precisión frente al 85 % y paga un bonus dentro de la zona. |
| 41 | Frenesí de los últimos 10 s | sí | t82u | `FRENZY_MS + setFrenzy() + audio.setTempo()` |  |
| 42 | Voz de locutor con inglés | sí | t82u | `ANNOUNCER + celebrate()` |  |
| 43 | Tabla «a un paso del puesto» | sí | t82u | `tightBoard()` |  |
| 44 | Rival fantasma con nombre | sí | t82u | `rivalPlan() / rivalScore()` |  |
| 45 | Álbum de símbolos y colecciones | sí | t82u | `albumAdd() / SERIES` |  |
| 46 | Duplicados a polvo | sí | t82u | `addBadge() / craft()` |  |
| 47 | Cofre con probabilidades visibles y garantía | sí | t82u | `RARITY visible + rollRarity() (legendaria cada 20)` |  |
| 48 | Avatar y skins de rodillos | sí | t82u | `SKINS / buySkin() / buyAvatar()` |  |
| 49 | Pausa inteligente con premio de despedida | sí | t82u | `pauseOffer() + #dkPause` |  |

## 6. Fuentes
- [Revisión narrativa: tragamonedas = razón aleatoria, victorias tempranas y falacia del jugador](https://www.tandfonline.com/doi/full/10.1080/19012276.2019.1616320)
- [Nunes & Drèze 2006, Endowed progress effect (J. Consumer Research)](https://academic.oup.com/jcr/article-abstract/32/4/504/1787425)
- [Kivetz, Urminsky & Zheng 2006, Goal-gradient (Columbia)](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration)
- [Meta-análisis Zeigarnik/Ovsiankina (2025, Nature HSSC)](https://www.nature.com/articles/s41599-025-05000-w)
- [Yu-kai Chou: mecánicas de Candy Crush (mapa, vidas, estrellas, feedback)](https://yukaichou.com/gamification-study/game-mechanics-research-candy-crush-addicting/)
- [NN/g: regla pico-final (Kahneman)](https://www.nngroup.com/articles/peak-end-rule/)
- [Schüll, Addiction by Design (Princeton, 2012)](https://www.natashadowschull.org/addiction-by-design/)
- [Schüll, introducción: la «machine zone» (Princeton)](https://assets.press.princeton.edu/chapters/i9156.pdf)
- [Clark et al. 2013 (near-miss) resumido en Reducing Gambling Harms](https://www.reducinggamblingharms.org/addiction-by-design-slot-machine-psychology/)
- [Arkes & Blumer 1985, The psychology of sunk cost](https://doi.org/10.1016/0749-5978(85)90049-4)
- [Ryan & Deci 2000, teoría de la autodeterminación](https://pubmed.ncbi.nlm.nih.gov/11392867)
- [Ferster & Skinner, Schedules of Reinforcement: razón variable (B. F. Skinner Foundation)](https://www.bfskinner.org/wp-content/uploads/2015/05/Schedules_of_Reinforcement_PDF.pdf)
- [Roediger & Karpicke 2006, efecto de la evaluación](https://journals.sagepub.com/doi/10.1111/j.1467-9280.2006.01693.x)
- [Lenny’s Newsletter: ligas y notificaciones de Duolingo (+17 % de tiempo de estudio)](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth)
- [Zendle & Cairns 2018: cajas de botín y juego problemático (PLOS ONE)](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0206767)
- [Xiao 2024: regulación de loot boxes en el mundo](https://journals.sagepub.com/doi/10.1089/glr2.2024.0006)
- [Duolingo: cómo la racha construye hábito, freeze y pérdida](https://blog.duolingo.com/how-duolingo-streak-builds-habit/)
- [Duolingo: Weekend Amulet (+4 % vuelven a la semana)](https://blog.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals/)
- [Overbaked: psicología de lo inacabado en juegos](https://overbaked.studio/blog/psychology-of-completion-in-games/)
- [Cepeda et al. 2006, práctica espaciada (Psychological Bulletin)](https://doi.org/10.1037/0033-2909.132.3.354)
- [Kahneman, Knetsch & Thaler 1990, efecto dotación (J. Political Economy)](https://www.journals.uchicago.edu/doi/10.1086/261737)
- [TIME: Candy Crush’s Architects of Addiction](https://time.com/archive/6644409/candy-crushs-architects-of-addiction/)
- [Northeastern: qué hace grande a Wordle (una al día, cuadrícula)](https://news.northeastern.edu/2022/01/21/what-makes-wordle-so-g-r-e-a-t/)
- [NYT: Everyone Wants to Be Wordle](https://www.nytimes.com/2022/01/14/crosswords/everyone-wants-to-be-wordle.html)
- [Game Developer: Deconstructing Clash Royale (cofres con temporizador)](https://www.gamedeveloper.com/business/deconstructing-clash-royale)
- [PocketGamer.biz: gacha y retención de Clash Royale](https://www.pocketgamer.biz/monetizer-mavens-on-clash-royale/)
- [Casinos sociales y riesgo de juego en jóvenes (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5264407/)
- [Dixon et al. 2010, Losses disguised as wins (Addiction)](https://onlinelibrary.wiley.com/doi/10.1111/j.1360-0443.2010.03050.x)
- [Stanford: Fogg Behavior Model (motivación + capacidad + aviso)](https://behaviordesign.stanford.edu/resources/fogg-behavior-model)
- [Wiz Kids: la línea de los dark patterns en apps infantiles (secundaria)](https://wiz.kids/learn/game-based-learning/dark-patterns-line)
- [Wilson et al. 2019, regla del 85 % (Nature Communications)](https://www.nature.com/articles/s41467-019-12552-4)
- [Better Internet for Kids (UE): diseño persuasivo](https://better-internet-for-kids.europa.eu/en/learning-corners/teachers-and-educators/persuasive-design)
- [FTC 2022, Bringing Dark Patterns to Light](https://search.ftc.gov/system/files/ftc_gov/pdf/P214800%20Dark%20Patterns%20Report%209.14.2022%20-%20FINAL.pdf)
