// Word Rush — tests estáticos por ciclo (sin red). Correr: node work/tests/wordrush.test.mjs
import fs from 'node:fs';
const h=fs.readFileSync(new URL('../site/word-rush/index.html',import.meta.url),'utf8');
let n=0; const ok=(c,m)=>{n++; if(!c){console.error('FAIL',m);process.exit(1);} console.log('ok',n,m);};
// Patrón KeloLingo: unlock en cada toque + elemento reutilizado
ok(h.includes('function unlockVoice')&&h.includes("addEventListener('pointerdown',unlockVoice,true)"),'lingo unlock en cada toque');
ok(!h.includes('voiceAudio=new Audio(file)'),'lingo sin Audio nuevo fuera del gesto');
ok(h.includes('la respuesta correcta se ESCUCHA'),'lingo respuesta suena al contestar');
ok(h.includes('el ejercicio fallado vuelve al final'),'lingo fallo vuelve a la cola');
// Intocables
ok(h.includes('prueba-45.js')&&h.includes('data-juego="Word Rush"'),'?prueba=45 intacto');
ok(h.includes("const SAVE_KEY='kelo-word-rush'"),'clave localStorage conservada');
ok(!/createOscillator|OscillatorNode/.test(h),'cero osciladores');
ok(h.includes('../kelo-audio/words-data.js'),'datos 721 externos intactos');
// Ciclo 1 propósito
ok(h.includes('function purposeChips')&&h.includes('Siguiente zona'),'c1 propósito: ganas/zona/siguiente');
ok(h.includes('Meta: las')&&h.includes('Cada ronda suma 1'),'c1 propósito en mapa y colección');
ok(h.includes('repaso justo')&&h.includes('S.done.includes(w[0])'),'c2 repaso solo de conquistadas');
ok(h.includes('id="again0"')&&h.includes('siguiente:'),'c2 otra ronda inmediata con siguiente palabra');
ok(h.includes('Toca para seguir'),'c2 feedback a un toque');
for(const f of ['finish','dailyStreak','goalReached','gem','coin','chestOpen','streak'])
  ok(h.includes("'"+f+"'"),'c3 sfx familia: '+f);
ok(h.includes('COMBO ×')&&h.includes('comboPop'),'c3 milestone combo visual');
ok(h.includes('const LOGROS')&&h.includes('Próximo logro'),'c4 escalera de logros');
ok(!h.includes('Una ronda más y casi'),'c4 fuera el casi-logro falso');
ok(h.includes('Logro desbloqueado'),'c4 desbloqueo celebrado en resultado');
ok(h.includes('S.daily')&&h.includes('DAILY_GOAL=3'),'c5 misión día persistente aditiva');
ok(h.includes('Meta de hoy cumplida')&&h.includes('sfxGoal'),'c5 meta con premio y sonido');
ok(h.includes("S.streak===1?' día'"),'c5 racha gramática 1 día');
ok(h.includes('arbolPanel')&&h.includes('KeloArbolBus.estado()'),'c6 árbol visible vía API existente');
ok(h.includes('encendida en tu Árbol')&&h.includes('id="coll0"'),'c6 palabra encendida + vuelta a colección');
ok(!h.includes('.card.fit) .stage{display:none}'),'c7 Kelffren visible en partida');
ok(h.includes('CHEST_SVG')&&h.includes('optkey'),'c7 cofre SVG y letras A-D');
ok(h.includes('.zone{flex:none}'),'c7 mapa sin tarjetas cortadas');
const main=[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
let parses=true; try{ new Function(main); }catch(e){ parses=false; console.error(e.message); }
ok(parses,'JS principal parsea sin errores de sintaxis');
ok(h.includes('id="exitGame"'),'c8 salida de partida sin callejón');
ok(!h.includes('user-scalable=no')&&h.includes('aria-live="polite"'),'c8 zoom permitido y feedback aria-live');
ok(h.includes("e.key==='Enter'")||h.includes('Enter'),'c8 teclado Enter/Espacio');
ok(h.includes('min-height:44px'),'c8 objetivos táctiles 44px');
ok(h.includes('SESSION_SOFT=90')&&h.includes('SESSION_HARD=120'),'c9 techo de sesión 90/120');
ok(h.includes('Victoria parcial')&&h.includes('countDailyRound'),'c9 victoria parcial cuenta misión');
ok(h.includes('parkedToday')&&h.includes('descansa'),'c9 palabra aparcada tras 2 parciales');
ok(h.includes('arbolChip'),'c9 portada refleja bus');
ok(h.includes('+5 encendida'),'c9 primera recompensa visible <10s');
ok(h.includes('PROMISED')&&h.includes("get('palabra')")&&h.includes('startSession(PROMISED)'),'c10 ?palabra=THE arranca la prometida');
ok(h.includes("has('prueba')"),'c10 ?prueba=45 intacta con palabra');
ok(h.includes('--kelo-toast-bottom:282px')&&h.includes('toastZone'),'c10 toast sin tapar botones/cara');
ok(h.includes('.card.fit.intro .scene{flex:none')&&h.includes('class="steps"'),'c11 intro sin aire muerto');
ok(h.includes('max-height:74px')&&h.includes('min-height:62px'),'c11/c14 opciones compactas >=44px texto mayor');
ok(h.includes('resultcard')&&h.includes('sesprog'),'c11 resultado sin scroll + progreso sesión');
ok(h.includes('SESSION_MAX_ANSWERS=20')&&h.includes("capReason()"),'c12 techo 20 respuestas además del tiempo');
ok(h.includes('cada ficha es una respuesta')&&h.includes("chest(true,'respuestas')"),'c12 fichas y cierre por respuestas cuentan');
ok(h.includes('Cerramos a las 20 respuestas, sin eternizar'),'c12 victoria parcial digna por techo');
ok(h.includes('máx. 20 respuestas'),'c12 techo visible en partida');
ok(h.includes('function encendidas()')&&h.includes("/721 encendidas 🌳"),'c13 cifra única X/721 encendidas desde el bus');
ok(!h.includes('/721 descubiertas')&&!h.includes('descubiertas 🌳'),'c13 fuera descubiertas como /721');
ok(h.includes('tuyas aquí'),'c13 otros números etiquetados distinto');
ok(h.includes('#app:has(#play){overflow:hidden}')&&h.includes('#app:has(#play)~.foot{display:none}'),'c13 Jugar sin scroll ni scrollbar en portada');
ok(h.includes('clamp(19px,5.2vw,22px)'),'c14 opciones texto mayor sin aire muerto');
ok(h.includes('.card.fit.resultcard .playdock{flex:none')&&h.includes('.card.fit.resultcard .scene{flex:1 1 auto'),'c14 resultado acciones fijas visibles sin bajar');
ok(h.includes('id="map0"')&&h.includes('id="coll0"')&&h.includes('id="again0"'),'c14 Mapa/Colección/Otra ronda en resultado');
console.log('PASS',n,'checks');
