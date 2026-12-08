# KELO Time Rush — recuperación maestra
8 diciembre 2026. Archivo consolidado de diseño, no publicación GitHub.

Se preserva íntegramente el blueprint v0.7 recuperado, el Black Lab y el anexo sensorial. Las categorías de riesgo se documentan para evaluación, no como requisitos para inducir dependencia. Las referencias científicas anteriores no están verificadas. ECLIPSE V2 fue el último prototipo conversacional; V5.1 Voice es la última exportación original recuperada en disco. No son la misma rama de desarrollo.

## Taxonomía de 20 mecánicas de casino discutidas
1. Recompensa de razón variable; 2. Casi acierto; 3. Pérdidas disfrazadas de victoria; 4. Aversión a pérdidas; 5. Coste hundido; 6. FOMO; 7. Escasez artificial; 8. Urgencia artificial; 9. Bucle infinito; 10. Distorsión temporal; 11. Ilusión de control; 12. Persecución de pérdidas; 13. Loot boxes; 14. Condicionamiento sensorial; 15. Obligación social; 16. Horarios obligatorios; 17. Rachas punitivas; 18. Fricción de salida; 19. Grinding artificial; 20. Nagging.

## Otras 20 líneas de diseño discutidas
Flow, progreso inicial demostrado, gradiente de meta, efecto Zeigarnik, curiosidad, techo de habilidad, juego emergente, microdecisiones, propiedad personal, colección, transformación, reconocimiento social, rivalidad, profundidad estratégica, predicción, fluidez motora, sincronización audiovisual, regla pico-final, autoeficacia y descubrimiento. Ascension: poderes por traducción, escucha, recuperación y construcción de oraciones; mapa de 731 palabras y evolución por dominio. Conceptos pendientes, no implementación.

## ECLIPSE V2 — estado posterior al anexo Black Lab
Prototipo jugado en conversación: 45 segundos, 30 elementos, cuatro opciones, traducción bidireccional y escucha, corrección de 1.5 s sin pausa, reintento tras pregunta intermedia, multiplicador x1–x6, partículas, mensajes visuales, jefe después de 10 respuestas, bonus 500, música sintetizada, voz en-US y control de volumen, récord local y salida manual. No incluye Ghost Battle ni memoria persistente por palabra. Voz demasiado baja según el fundador incluso aislada; comparar Safari antes de cambiar motor. El código exacto de esta versión no estaba en el ZIP recuperado; la exportación original V5.1 se conserva sin modificar.

---
# KELO Time Rush — Blueprint conceptual v0.7
Fecha: 2026-12-08. Estado: diseño, no producción.

## Misión
Aprender jugando las 731 palabras de alta frecuencia seleccionadas por KELO Academy y progresar hacia las 1.000 oraciones esenciales. El jugador decide jugar; el motor decide qué necesita aprender. La métrica principal es conocimiento retenido por minuto, no tiempo de pantalla.

## Mecánicas aprobadas
- Cronómetro de 45 segundos, presión progresiva y respuesta táctil inmediata; modo sin presión opcional.
- Dificultad dinámica: aumentar gradualmente con precisión y velocidad; mantener o reducir ante errores. No confundir velocidad con dominio.
- Memory Loop: al fallar, mostrar respuesta correcta; presentar una pregunta de otra palabra y luego volver a preguntar la palabra fallada, cambiando posición de opciones.
- Combos, puntuación, récord personal, animaciones breves y progreso permanente. Recuperación de combo como propuesta, no requisito aprobado.

## Adaptive Memory Engine
Mantener estado por usuario, palabra y modalidad: aciertos, errores, latencia, confusiones, última aparición, próxima aparición, etapa, reconocimiento auditivo y uso contextual. Persistir entre sesiones. Priorizar palabras débiles y repasos vencidos; introducir nuevas sin saturar y mantener repasos de las dominadas. No seleccionar uniformemente ni repetir inmediatamente tras revelar la respuesta.

### Secuencia propuesta
Tras error: respuesta correcta, una pregunta distinta, recuperación. Tras aciertos independientes: espaciar 3, 7, 15 y 30 preguntas distintas; posteriormente 10 minutos, 1 día, 3 días y 7 días. Si falla, reiniciar intervalo corto. Los intervalos son hipótesis experimentales. Si varias palabras vencen simultáneamente, priorizar por debilidad y antigüedad; garantizar que ninguna se quede indefinidamente sin repaso. Una recuperación temprana no prueba retención duradera.

### Ejemplo
Word → respuesta incorrecta Jugar → mostrar Palabra → Money → Word (opciones reordenadas) → si acierta, programar después de tres preguntas distintas. Más adelante invertir traducción y usar en contexto.

### Dificultad
Aumentar opciones de 2 a 4 y 6, invertir traducción, usar distractores similares, reconocimiento auditivo, completar y construir oraciones, contexto conversacional. Ajustar por palabra y modalidad, además del nivel global. El prototipo 2.0 subía nivel con seis respuestas recientes, precisión >=83% y promedio <3.5 s; estos umbrales no están validados.

## Experiencia y arquitectura
Time Engine, Adaptive Engine, Memory Loop, Combo Engine y Mastery Engine como responsabilidades lógicas, no necesariamente módulos independientes. Procesamiento local sin IA de pago por partida. Interacciones disponibles cada 1–2 segundos sin exigir esa velocidad. Sonido y vibración configurables; sin penalizaciones por descansar. Compatible con acceso gratuito de Academy.

## Validación
Medir recuerdo sin ayuda a 24 horas y 7 días, transferencia a contexto nuevo, precisión y latencia, satisfacción y retorno voluntario. Comparar con repaso uniforme. No equiparar puntuación a palabras dominadas. Mostrar progreso de 731 palabras con criterios de dominio explícitos.

## Conservación del prototipo
El prototipo Time Rush 2.0 de esta conversación fue preferido por el fundador. Debe archivarse íntegro como anexo de referencia antes de refactorizar. Este archivo contiene la especificación conceptual, no el código original; su incorporación exacta queda pendiente. No se ha implementado ni publicado en producción.


## Arena — PvP y competencias
Propuesta del fundador: duelos de habilidad lingüística inspirados en competencias de cubos de Rubik. Dos jugadores empiezan con 100 HP; gana quien deja al rival sin vida. Cronómetro visible, ataques por aciertos, bonificación por velocidad y precisión, combos, pérdida de vida por error o tiempo agotado, corrección inmediata y recuperación de vida al recordar una palabra fallada. Daño, curación y duración máxima pendientes de equilibrio. En caso de empate, regla determinista publicada antes de competir.
Modos: 1v1, Speed Rush (misma secuencia, menor tiempo con precisión), 2v2, torneos locales/nacionales/globales y práctica contra bots identificados como tales. Emparejamiento por habilidad, preguntas equivalentes en competición oficial; errores alimentan la memoria individual para entrenamiento posterior. No ventajas competitivas compradas. Clasificación voluntaria por ciudad elegida, sin dirección precisa.

## Persistencia híbrida y seguridad
IndexedDB para memoria educativa, preferencias y práctica offline; sincronización de copia de seguridad con Supabase, considerando borrado del navegador y conflictos entre dispositivos. Puntos offline no canjeables. Backend autoritativo para sesiones oficiales, cronómetro, respuestas, daño, clasificación y saldos. WebSocket o Supabase Realtime para duelos; validación de secuencias, identificadores únicos, expiración, límites de frecuencia, idempotencia y detección de anomalías. No confiar en puntuaciones ni tiempos declarados por cliente. Validar partidas individuales por lotes cuando sea viable; esto no elimina bots. RLS y transacciones atómicas para monedas, canjes y donaciones. Sin IA generativa por partida; capacidad y costes pendientes de pruebas.

## Conquista 2.0 y economía
Sistema transversal a los juegos de Academy. Separar XP acumulada (nobleza), Rush Score (competición), KELO Coins (saldo gastable) y Honor (contribución comunitaria). Rangos propuestos: Ciudadano, Caballero, Barón, Conde, Marqués, Duque, Rey, Emperador. Récords personales, ligas por habilidad y región, títulos y logros. Monedas por aprendizaje validado y retenido, no por repetir indefinidamente ni por horas excesivas. Canje opcional por un mes Premium; umbrales, presupuesto, límites y condiciones pendientes de aprobación. Fondo de becas: donación voluntaria de monedas virtuales para accesos financiados por KELO, con honor y títulos de benefactor; no equivale a donación de dinero. Sin apuestas, transferencias especulativas ni premios aleatorios de valor. No penalizar descansos.

## Inventario de funcionalidades de interés y participación
1. Cronómetro visible y presión temporal configurable.
2. Partidas cortas y reinicio sencillo.
3. Interacción táctil frecuente y transiciones rápidas.
4. Respuesta audiovisual inmediata, animaciones, sonido y vibración configurables.
5. Combos, multiplicadores y ataques especiales basados en habilidad.
6. Récord personal y superación medible.
7. Dificultad adaptativa global e individual.
8. Memory Loop: corrección, interferencia y recuperación diferida.
9. Frecuencia personalizada y espaciado progresivo.
10. Variación de desafíos: traducción, escucha y contexto.
11. Recuperación de combo y Revenge Rush (propuestas).
12. Conquista de las 731 palabras y progreso persistente.
13. Rangos de nobleza, títulos y logros.
14. Ligas locales, nacionales y globales por habilidad.
15. Duelos PvP con barras de vida, ataques y curación por aprendizaje.
16. Speed Rush, 2v2, torneos y bots de entrenamiento.
17. Boss Battles (propuesta).
18. Monedas por dominio validado y canje Premium.
19. Contribución voluntaria a becas y reputación comunitaria.
20. Evolución visual del perfil y reconocimiento de logros.

Todas las ampliaciones son conceptuales; no se han desplegado. Validar aprendizaje, satisfacción, equidad, accesibilidad y costes antes de producción. No optimizar compulsión ni tiempo de pantalla. El código exacto de Time Rush 2.0 sigue pendiente de archivado; publicación GitHub pendiente.


## Fire Combo Engine — referencia aprobada
Multiplicadores ×1, ×1.5, ×2, ×3, ×4, ×5. Fuego progresivo: blanco, chispas amarillas, llamas naranjas, fuego intenso, rojo, azul eléctrico. Cada error reduce un nivel y reinicia la racha; conserva los puntos acumulados. Corrección visible aproximadamente 1,5 segundos, sin detener el cronómetro, seguida de una pregunta distinta y recuperación de la palabra fallada.

Hype Engine propuesto: mensajes aleatorios por ascenso (Nice work!, OMG, you're killing it!, You're on fire!, Legendary!), sin bloquear preguntas; sonido, vibración y movimiento configurables. Audio y mensajes aleatorios pendientes de integración.

### Anexo: código original de la demostración Fire Combo
Se conserva el HTML/CSS/JS de la demostración, con envoltura HTML para abrirla independientemente. No es el juego completo ni incluye audio. No se ha probado en navegador en esta revisión.

```html
<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KELO Fire Combo</title>
<div style="background:#110f1c;color:white;border-radius:20px;padding:20px;text-align:center;font-family:system-ui">
<div style="font-size:11px;letter-spacing:3px;color:#aaa0c1">TIME RUSH · FIRE COMBO</div>
<div id="stage" style="height:190px;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden">
<div id="flames" style="position:absolute;inset:0;pointer-events:none"></div>
<div id="multi" style="font-size:82px;font-weight:1000;z-index:2;color:white;transition:all .2s">×1</div>
</div>
<div id="status" style="font-weight:900;letter-spacing:2px;color:#ffbf65">CALENTANDO</div>
<p id="streak" style="color:#bdb4d0;font-size:13px">0 aciertos consecutivos</p>
<div style="display:flex;gap:10px">
<button id="hit" style="flex:1;background:#238b60;color:white;border:0;border-radius:12px;padding:16px;font-weight:bold;font-size:16px">✓ Acierto</button>
<button id="miss" style="flex:1;background:#963b51;color:white;border:0;border-radius:12px;padding:16px;font-weight:bold;font-size:16px">✗ Error</button>
</div>
<button id="reset" style="margin-top:14px;background:transparent;color:#aaa0c1;border:0;padding:8px">Reiniciar</button>
</div>
<style>
@keyframes kfire{0%{transform:translateY(20px) scale(.6);opacity:0}25%{opacity:.85}100%{transform:translateY(-135px) scale(.15);opacity:0}}
@keyframes kburst{0%{transform:scale(1.25)}100%{transform:scale(1)}}
@media(prefers-reduced-motion:reduce){#flames{display:none!important}#multi{animation:none!important}}
</style>
<script>
(()=>{
let level=0,streak=0;
const $=id=>document.getElementById(id);
const values=[1,1.5,2,3,4,5],names=['CALENTANDO','ENCENDIDO','FIRE COMBO','ON FIRE','INFERNO','LEGENDARY'],colors=['#ffffff','#ffd46a','#ff9b36','#ff5b25','#ff3859','#8ccfff'],needed=[3,3,4,5,5,Infinity];
function render(){
$('multi').textContent='×'+values[level];
$('multi').style.color=colors[level];
$('multi').style.textShadow=level?'0 0 '+(level*9)+'px '+colors[level]:'none';
$('status').textContent=names[level];
$('status').style.color=colors[level];
$('streak').textContent=streak+' aciertos hacia el siguiente nivel';
$('flames').innerHTML='';
for(let i=0;i<level*9;i++){
let p=document.createElement('div');
let size=12+Math.random()*35;
p.style.cssText=`position:absolute;bottom:0;left:${20+Math.random()*60}%;width:${size}px;height:${size*1.8}px;border-radius:65% 35% 60% 40%;background:radial-gradient(ellipse at bottom,#fff4a1,${colors[level]} 45%,transparent 75%);filter:blur(2px);animation:kfire ${.6+Math.random()*.8}s ${Math.random()*-1.5}s infinite;`;
$('flames').append(p);
}
}
$('hit').onclick=()=>{streak++;if(streak>=needed[level]){level++;streak=0;$('multi').animate([{transform:'scale(1.3)'},{transform:'scale(1)'}],{duration:240})}render()};
$('miss').onclick=()=>{level=Math.max(0,level-1);streak=0;render()};
$('reset').onclick=()=>{level=0;streak=0;render()};render();
})();
</script></html>

```


## V5 — Overdrive (referencia aprobada por el fundador)
Prototipo interactivo de la conversación del 8 de diciembre de 2026. Conservar sin sustituir V4. El código fuente íntegro de V5 permanece pendiente de exportación; este anexo registra sus reglas observadas en el código de la conversación.

| Mecánica | Implementación del prototipo V5 |
|---|---|
| Cronómetro | 45 segundos, nunca se pausa al corregir; verde, amarillo y rojo según tiempo restante |
| Fire Combo | ×1, ×1.5, ×2, ×3, ×4, ×5; ascensos tras 3, 3, 4, 5, 5 aciertos respectivamente; partículas y fuego azul final |
| Hype | Mensajes ingleses aleatorios por ascenso, voz opcional, evitar repetición cuando hay alternativas |
| Corrección | Ficha incorrecta roja, correcta verde, traducción explícita, voz opcional, 1500 ms; acierto 180 ms |
| Colores | Morado, azul, naranja, índigo, rosa y violeta neutros; verde reservado al acierto, rojo al error |
| Adaptación | Cinco niveles; seis respuestas recientes, precisión >=83% y media <3.5 s para subir; cuatro o más y precisión <60% para bajar |
| Memory Loop | Error: programar tras una pregunta distinta, priorizar errores vencidos; aciertos: intervalos 3, 7, 15, 30 preguntas; ponderar errores y rachas |
| Power Rush | Diez aciertos cargan energía; cinco aciertos en fase especial, +300 puntos al completar; prioriza palabras débiles cuando no hay repasos vencidos |
| Golden Challenge | Cada nueve respuestas, siguiente desafío con doble puntuación |
| Combo Shield | Recuperar palabra fallada concede escudo para proteger multiplicador de un error; la racha se reinicia igualmente |
| Comeback | Recuperación de palabra fallada: +50 puntos y mensaje WHAT A COMEBACK! |
| Ghost Rival | Guarda trayectoria de puntuación del récord local y compara en tiempo equivalente |
| Boss Battle | Tras 12 respuestas aparece jefe con 100 HP; cada acierto resta 20; victoria +500 |
| Música dinámica | Osciladores Web Audio, ritmo y frecuencia aumentan con multiplicador; opcional |
| Dynamic Challenges | Alterna traducción, inversa, escucha (si voz disponible), completar oración con pista española |
| Persistencia | localStorage para estadísticas, récord y trayectoria; no es almacenamiento oficial seguro |
| Puntuación | 100 × nivel × multiplicador, doble en Golden, más bonificaciones |

### Limitaciones y validación pendiente
42 elementos de demostración; banco oficial de 731 palabras pendiente. La cola de repasos se reinicia entre partidas, aunque persisten estadísticas; no equivale a repetición espaciada duradera. Power Rush y Boss Battle pueden solaparse. Escudo constituye excepción explícita a la caída de multiplicador por error. Audio dependiente del entorno. No hay PvP real, monedas oficiales, validación antitrampas ni sincronización remota. No se ha validado el equilibrio ni la eficacia educativa. Priorizar recuerdo a 24 h y 7 días, transferencia y satisfacción; mantener salida libre, opciones sensoriales y ausencia de penalizaciones por descansar. No se ha publicado en GitHub.


## Anexo V5 — Overdrive, exportación independiente
Reconstrucción del prototipo interactivo a partir del archivo V4 y las reglas V5 documentadas. No es una copia byte por byte del bloque original. Conserva las ocho ampliaciones; las opciones de completar frases se generan desde el banco general con pista española. Pendiente prueba funcional en iPhone.

Archivo: `KELO-TIME-RUSH-V5.html`.

```html
<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KELO Time Rush V5 — Overdrive</title><style>body{background:#100d1d;color:white;font:16px system-ui;margin:0}main{max-width:480px;margin:auto;padding:20px}header,.stats{display:flex;justify-content:space-between;align-items:center}small{color:#b8aecf}#fire{height:110px;position:relative;overflow:hidden;text-align:center}#flames{position:absolute;inset:0;pointer-events:none}#multi{position:relative;font-size:64px;font-weight:950}#hype{position:relative;font-weight:900;color:#ffd166;height:24px}#bar{height:8px;background:#65e6a8;border-radius:8px;transition:width .1s}#tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}button{font:700 17px system-ui;color:white;background:#7958ce;border:0;border-radius:14px;padding:17px;touch-action:manipulation;cursor:pointer}#tiles button{min-height:76px;box-shadow:inset 0 -5px #0003}button:active{transform:scale(.96)}#prompt{text-align:center;font-size:30px;margin:20px 0}#feedback{text-align:center;min-height:48px;color:#ffe09a;margin:12px 0}#time{font-size:36px;font-weight:900}#score{font-size:26px;font-weight:900}@keyframes kfire{0%{transform:translateY(20px) scale(.6);opacity:0}25%{opacity:.85}100%{transform:translateY(-135px) scale(.15);opacity:0}}@media(prefers-reduced-motion:reduce){#flames{display:none}} </style><main><header><b>⚡ TIME RUSH · OVERDRIVE</b><small id="level">NIVEL 1</small></header><div class="stats"><div><small>PUNTOS</small><div id="score">0</div></div><div id="time">45.0</div><div><small>PRECISIÓN</small><div id="acc">—</div></div></div><div style="background:#39334e;border-radius:8px"><div id="bar"></div></div><div id="fire"><div id="flames"></div><div id="multi">×1</div><div id="hype">CALENTANDO</div></div><div id="power">⚡ POWER RUSH 0%</div><progress id="energy" max="100" value="0" style="width:100%"></progress><div id="shield">◇ Sin escudo</div><div id="ghost"></div><div id="boss" hidden>BOSS BATTLE <progress id="hp" max="100" value="100"></progress></div><small id="mode"></small><div id="prompt">¿Listo para jugar?</div><div id="tiles"></div><div id="feedback">45 segundos para demostrar lo que sabes.</div><button id="start" style="width:100%">JUGAR</button><p><label><input type="checkbox" id="audio"> Voz</label> <label><input type="checkbox" id="music"> Música</label> · <small id="best">Récord: 0</small></p><button id="stop" style="background:#39334e">Salir</button></main><script>
const $=id=>document.getElementById(id), words=[['Water','Agua',1],['House','Casa',1],['Money','Dinero',1],['Work','Trabajo',1],['Word','Palabra',1],['Play','Jugar',1],['Good','Bueno',1],['Time','Tiempo',1],['Need','Necesitar',1],['Help','Ayudar',1],['Today','Hoy',1],['People','Personas',1],['Always','Siempre',2],['Never','Nunca',2],['Before','Antes',2],['After','Después',2],['Enough','Suficiente',2],['Already','Ya',2],['Without','Sin',2],['Together','Juntos',2],['Almost','Casi',2],['Something','Algo',2],['Although','Aunque',3],['Instead','En lugar de',3],['Perhaps','Quizás',3],['Whether','Si',3],['During','Durante',3],['However','Sin embargo',3],['Rather','Más bien',3],['Either','Cualquiera de los dos',3],['I need help','Necesito ayuda',4],['I have enough','Tengo suficiente',4],['What happened?','¿Qué pasó?',4],['I am ready','Estoy listo',4],['I will be there','Estaré allí',4],['How much is it?','¿Cuánto cuesta?',4],['I have never seen it','Nunca lo he visto',5],['Let me know','Avísame',5],['It depends on you','Depende de ti',5],['I used to work here','Antes trabajaba aquí',5],['I would rather stay','Preferiría quedarme',5],['I am looking forward to it','Lo espero con ilusión',5]];
const mult=[1,1.5,2,3,4,5],need=[3,3,4,5,5,Infinity],colors=['#fff','#ffd46a','#ff9b36','#ff5b25','#ff3859','#8ccfff'],messages=[[],['Nice work!','Great job!','Well done!'],["Let's go!",'Amazing!','Awesome!'],["You're on fire!","OMG, you're killing it!",'Incredible!'],["You're unstoppable!","You're crushing it!",'Outstanding!'],['Legendary!',"You're a champion!",'Phenomenal!']];let memory={},best=0;try{memory=JSON.parse(localStorage.rushMemory||'{}');best=+localStorage.rushBest||0}catch{}let energy=0,power=0,shield=false,boss=0,ghost=[],trace=[],mode=0,gold=false,ctx,beat=0,nextBeat=0;try{ghost=JSON.parse(localStorage.overGhost||"[]")}catch{};let running=false,token=0,timer,score,n,hits,level,fire,streak,queue,recent,last,current,reverse,shown,end,locked,used;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};function speak(t){if($('audio').checked&&window.speechSynthesis){speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang='en-US';speechSynthesis.speak(u)}}function tone(hz,d=.12){try{if(!ctx||!$("music").checked)return;let o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=hz;g.gain.setValueAtTime(.025,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+d);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+d)}catch{}}function save(){try{localStorage.rushMemory=JSON.stringify(memory);localStorage.rushBest=best;localStorage.overGhost=JSON.stringify(ghost)}catch{}}function renderFire(msg){$('multi').textContent='×'+mult[fire];$('multi').style.color=colors[fire];$('multi').style.textShadow=`0 0 ${fire*9}px ${colors[fire]}`;$('hype').textContent=msg||['CALENTANDO','ENCENDIDO','FIRE COMBO','ON FIRE','INFERNO','LEGENDARY'][fire];$('flames').replaceChildren();for(let i=0;i<fire*9;i++){let p=document.createElement('i'),s=12+Math.random()*35;p.style.cssText=`position:absolute;bottom:0;left:${20+Math.random()*60}%;width:${s}px;height:${s*1.8}px;border-radius:65% 35%;background:radial-gradient(ellipse at bottom,#fff4a1,${colors[fire]} 45%,transparent 75%);filter:blur(2px);animation:kfire ${.6+Math.random()*.8}s ${Math.random()*-1.5}s infinite`; $('flames').append(p)}}function update(){$("power").textContent=power?"⚡ POWER RUSH · "+power+" restantes":"⚡ POWER RUSH "+energy+"%";$("energy").value=power?power*20:energy;$("shield").textContent=shield?"🛡 Escudo activo":"◇ Sin escudo";$("boss").hidden=!boss;$("hp").value=boss;$('score').textContent=score;$('acc').textContent=n?Math.round(hits/n*100)+'%':'—';$('level').textContent='NIVEL '+level;$('best').textContent='Récord: '+best}
function question(){if(!running)return;locked=false;let due=Object.keys(queue).map(Number).filter(i=>queue[i].at<=n&&i!==last).sort((a,b)=>queue[a].at-queue[b].at);let pool=words.map((_,i)=>i).filter(i=>words[i][2]<=level&&i!==last&&!(i in queue));if(!pool.length)pool=words.map((_,i)=>i).filter(i=>i!==last&&words[i][2]<=level);let weighted=pool.flatMap(i=>Array(Math.max(1,Math.min(8,3+(memory[i]?.errors||0)-(memory[i]?.streak||0)))).fill(i));current=due[0]??(power?pool.sort((a,b)=>(memory[b]?.errors||0)-(memory[a]?.errors||0))[0]:shuffle(weighted)[0]);mode=queue[current]?.failed?0:n%4;if(mode===2&&(!$("audio").checked||!window.speechSynthesis))mode=1;const sentences=["I drink ___ .","This is my ___ .","I need ___ to pay.","I go to ___ every day.","What does this ___ mean?","Children like to ___ .","That is a ___ idea.","I need more ___ .","I ___ your help.","Can you ___ me?","I am working ___ .","Many ___ live here.","I ___ brush my teeth.","I have ___ been there.","Wash your hands ___ eating.","We can talk ___ lunch.","I have ___ money.","I have ___ eaten.","Coffee ___ sugar, please.","We work ___ .","I am ___ ready.","I want ___ to eat.","___ it was raining, we went out.","I chose tea ___ of coffee."];if(mode===3&&!sentences[current])mode=0;reverse=mode===1||mode===3;gold=n>0&&n%9===0;$("mode").textContent=(gold?"✦ GOLDEN CHALLENGE · ":"")+["TRADUCE AL ESPAÑOL","TRADUCE AL INGLÉS","ESCUCHA Y ELIGE","COMPLETA LA ORACIÓN"][mode];let w=words[current];$('prompt').textContent=mode===2?'🔊 Escucha':mode===3?sentences[current]+' ('+w[1]+')':w[reverse?1:0];$('prompt').onclick=()=>{if(mode===2)speak(w[0])};if(mode===2)speak(w[0]);$('tiles').replaceChildren();let opts=shuffle([current,...shuffle(words.map((_,i)=>i).filter(i=>i!==current&&words[i][2]===w[2])).slice(0,level===1?3:5)]);opts.forEach((i,j)=>{let b=document.createElement('button');b.textContent=words[i][reverse?0:1];b.style.background=['#7854c8','#237eaa','#b66a36','#76609c','#a84979','#5364b9'][j];b.dataset.id=i;b.onclick=()=>answer(i,b);$('tiles').append(b)});shown=performance.now()}
function answer(i,b){if(!running||locked)return;if(performance.now()>=end){finish(true);return}locked=true;let ok=i===current,elapsed=(performance.now()-shown)/1000,s=memory[current]??={errors:0,streak:0},old=queue[current];n++;if(ok){hits++;s.streak++;score+=Math.round(100*level*mult[fire]*(gold?2:1));streak++;let msg;if(streak>=need[fire]){fire++;streak=0;let choices=messages[fire].filter(x=>!used.has(x));msg=shuffle(choices.length?choices:messages[fire])[0];used.add(msg);speak(msg);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('multi').animate([{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:240})}renderFire(msg);b.style.background='#249c69';$('feedback').textContent=old?.failed?'¡Palabra recuperada!':'¡Correcto!';tone(440+fire*80);if(old?.failed){score+=50;shield=true;renderFire('WHAT A COMEBACK!')}if(power){power--;if(!power){score+=300;$('feedback').textContent+=' · POWER COMPLETE!'}}else{energy+=10;if(energy>=100){energy=0;power=5}}if(boss){boss=Math.max(0,boss-20);if(!boss){score+=500;$('feedback').textContent+=' · BOSS DEFEATED!'}}queue[current]={at:n+[3,7,15,30][Math.min(3,s.streak-1)],failed:false}}else{s.errors++;s.streak=0;if(shield){shield=false;renderFire('SHIELD USED!')}else{fire=Math.max(0,fire-1);renderFire('KEEP GOING!')}streak=0;tone(165);queue[current]={at:n+1,failed:true};b.style.background='#b93850';$('tiles').querySelector(`[data-id="${current}"]`).style.background='#249c69';$('feedback').textContent=words[current][0]+' = '+words[current][1];speak(words[current][0])}if(n===12)boss=100;trace.push([45-(end-performance.now())/1000,score]);recent.push({ok,elapsed});if(recent.length>6)recent.shift();let a=recent.filter(x=>x.ok).length/recent.length;if(recent.length===6&&a>=.83&&recent.reduce((v,x)=>v+x.elapsed,0)/6<3.5&&level<5){level++;recent=[]}else if(recent.length>=4&&a<.6&&level>1){level--;recent=[]}last=current;update();save();let t=token;setTimeout(()=>{if(running&&t===token){$('feedback').textContent='';question()}},ok?180:1500)}
function tick(){let left=Math.max(0,(end-performance.now())/1000);$('time').textContent=left.toFixed(1);$('bar').style.width=left/45*100+'%';$('time').style.color=$('bar').style.background=left>15?'#65e6a8':left>5?'#ffd166':'#ff637c';let rival=ghost.filter(x=>x[0]<=45-left).at(-1)?.[1]||0;$("ghost").textContent=ghost.length?"Ghost Rival: "+rival+" · "+(score-rival):"Ghost Rival · Sin récord anterior";if(performance.now()>=nextBeat){tone([110,165,220,165][beat++%4]*(1+fire*.15));nextBeat=performance.now()+Math.max(220,650-fire*65)}if(!left)finish(true)}function start(){clearInterval(timer);token++;score=n=hits=fire=streak=0;level=1;energy=power=boss=0;shield=false;trace=[];nextBeat=0;try{if($("music").checked){ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume()}}catch{};last=-1;queue={};recent=[];used=new Set;running=true;end=performance.now()+45000;$('start').hidden=true;$('feedback').textContent='';renderFire();update();question();tick();timer=setInterval(tick,100)}function finish(done){if(!running)return;running=false;token++;clearInterval(timer);if(done&&score>best){best=score;ghost=trace.slice()}save();update();$('tiles').replaceChildren();$('prompt').textContent=done?'🏆 '+score+' puntos':'Sesión finalizada';$('feedback').textContent=hits+' aciertos · '+(n-hits)+' errores';$('start').hidden=false;$('start').textContent='VOLVER A JUGAR'}$('start').onclick=start;$('stop').onclick=()=>finish(false);$('best').textContent='Récord: '+best;
</script></html>

```


---

# KELO BLACK LAB — Blueprint experimental

## Registro sujeto 000 — CHAOS V1
Diversión 9/10; intensidad 6/10; inmersión 6/10; ganas de repetir 8/10. Media 7,25/10. Autoinforme individual; no demuestra aprendizaje ni causalidad. Reporte: audio de escucha demasiado bajo.

## Investigación conceptual
Taxonomía discutida: recompensas variables, near miss, pérdidas disfrazadas, aversión a pérdidas, coste hundido, FOMO, escasez y urgencia artificiales, bucles infinitos, distorsión temporal, ilusión de control, persecución de pérdidas, loot boxes, condicionamiento sensorial, obligación social, horarios obligatorios, rachas punitivas, fricción de salida, grinding y nagging. Fenómenos adicionales: atrapamiento, absorción, disociación, pensamiento anticipatorio, saliencia, compulsión de completar, identidad, autoestima contingente, escapismo y descuento temporal. Son categorías de riesgo, no requisitos de implementación. Referencias científicas mencionadas anteriormente no verificadas en esta sesión.

## CHAOS V1
Prototipo conversacional: 45 s, 28 elementos, eventos cada cinco respuestas, multiplicador x1–x5, jefe tras diez respuestas, música reactiva, voz opcional, recuperación de errores. El código exacto de CHAOS V1 no se ha exportado en este paquete.

## ECLIPSE V2 — propuesta, pendiente
Impact Engine, Cinematic Evolution, Dynamic Soundtrack, Perfect Strike, Boss Intelligence, Voice Personality, Elemental Combo, Challenge Diversity, Ghost Battle y Final Cinematic. Evaluar disfrute, intensidad, inmersión, recuerdo a 24 h y facilidad para terminar.

## Voice Engine V5.1 — código incluido
Parche sobre la exportación V5, no sobre CHAOS V1. Voz activada inicialmente, selección en-US preferentemente natural/enhanced, velocidad 0.88, volumen independiente, música silenciada durante pronunciación, prioridad de escucha, botón de repetición y prueba, recuperación visual ante fallo de audio. El reloj no se pausa. La síntesis depende del navegador y del sistema operativo. Pendiente prueba real en iPhone; no garantiza volumen físico. No publicado en GitHub.


---

# KELO Time Rush — Black Lab
## Anexo: Sensory Reward Engine
Fecha: 2026-12-08. Estado: propuesta experimental, no implementada.

Objetivo: mejorar la satisfacción audiovisual de cada interacción y medir aprendizaje e inmersión. Sin apuestas, resultados engañosos ni obstáculos para salir.

## Mecánicas
1. Explosión de puntuación: partículas hacia el marcador.
2. Contador ascendente: animación de puntos reales.
3. Rodillos: traducción, escucha y contexto, completados por habilidad demostrada.
4. Lluvia de monedas visuales al cumplir objetivos reales.
5. Multiplicador físico: escala, vibración y fuego.
6. Campanas de victoria al superar récords.
7. Vibración progresiva configurable, según soporte del dispositivo.
8. Revelación cinematográfica de habilidades desbloqueadas.
9. Fusión de símbolos de competencias dominadas.
10. Ondas expansivas en aciertos perfectos.
11. Música dinámica según multiplicador.
12. Esfera de energía cargada con aciertos.
13. Descarga visual al completar el objetivo.
14. Cascada de combinaciones por objetivos simultáneos reales.
15. Transformación ambiental según rendimiento.
16. Golpes de impacto al derrotar jefes.
17. Notas musicales acumulativas sincronizadas con aciertos.
18. Cristales coleccionables por dominio demostrado.
19. Celebraciones proporcionales al logro.
20. Animación especial al superar récords.

## Arquitectura propuesta
- Impact Engine: partículas, ondas, vibraciones y movimiento.
- Reward Engine: puntuación animada y celebraciones.
- Anticipation Engine: carga y revelación de objetivos explícitos.
- Sound Engine: efectos originales, música dinámica y prioridad absoluta de voz durante escucha.
- Combo Engine: multiplicadores, fusiones y reacciones en cadena.

Contratos propuestos: eventos answer.correct, answer.incorrect, combo.changed, mastery.earned, boss.defeated, record.beaten. El estado educativo y la puntuación son independientes de la animación. Los efectos no bloquean respuestas ni alteran el cronómetro. Mantener corrección visible 1.5 segundos y reintento tras una pregunta intermedia. Ajustes de sonido y movimiento reducido. Verificar volumen en Safari/iPhone; la voz del prototipo integrado se escucha baja según el fundador.

## Validación
Comparar ECLIPSE V2 con el módulo activado y desactivado. Referencia subjetiva anterior (CHAOS V1): diversión 9/10, intensidad 6/10, inmersión 6/10, ganas de repetir 8/10. Medir además precisión, recuperación a 24 horas, conocimiento adquirido por minuto y facilidad de finalizar. No atribuir causalidad a una sola prueba. Sin implementación ni validación técnica todavía.

## Valor y costes
Comprador: estudiante de inglés. Valor indirecto: experiencia y aprendizaje; ingresos no estimados. Mantener compatibilidad con acceso gratuito 80/20. Costes previstos bajos con CSS/Web Audio y recursos propios; verificar rendimiento, accesibilidad y licencias. No activar gastos. Dependencias: Time Rush, eventos de puntuación y dominio, audio y almacenamiento local. Priorizar prototipo sensorial antes de mapas y personajes.
