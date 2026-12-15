// Tests Árbol de Palabras: compatibilidad del bus (eventos viejos siguen
// encendiendo) + contratos estáticos de la página. node tests/arbol.test.mjs
import {readFileSync} from 'node:fs';import vm from 'node:vm';
let ok=0,fail=0;const t=(n,c)=>{c?ok++:(fail++,console.log('FAIL',n))};
const busSrc=readFileSync(new URL('../site/kelo-arbol-bus.js',import.meta.url),'utf8');
const page=readFileSync(new URL('../site/arbol-palabras/index.html',import.meta.url),'utf8');
function entorno(semilla){
  const store={...(semilla||{})};const eventos=[];
  const ctx={console,CustomEvent:class{constructor(n,o){this.type=n;this.detail=o?.detail}},
    localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=String(v)},
    document:{body:null,createElement:()=>({style:{},setAttribute(){}})},setTimeout,clearTimeout};
  ctx.window={dispatchEvent:e=>eventos.push(e.type)};ctx.window.localStorage=ctx.localStorage;
  vm.createContext(ctx);vm.runInContext(busSrc,ctx);
  return {bus:ctx.window.KeloArbolBus,store,eventos};
}
// --- API vieja intacta ---
let {bus,store,eventos}=entorno();
for(const f of['registrarVista','registrarAcierto','registrarFallo','desbloquear','desbloquearSiguientes','celebrar','estado','nivelDe'])
  t('bus.'+f+' existe',typeof bus[f]==='function');
t('umbrales N9=1400',bus.UMBRALES[9]===1400&&bus.nivelDe(1399)===8&&bus.nivelDe(1400)===9&&bus.nivelDe(99999)===9);
t('vista descubre +5',bus.registrarVista('hello friend','Time Rush').nuevas===1&&bus.estado().descubiertas===1&&bus.estado().raizDescubiertas===1);
t('vista repetida no suma',bus.registrarVista('hello','Time Rush').nuevas===0);
let r=bus.registrarAcierto('good','Word Rush');t('acierto nueva 5+10',r.nuevas===1&&r.puntos===10);
bus.registrarAcierto('good','Word Rush');bus.registrarAcierto('good','Word Rush');
r=bus.registrarAcierto('good','Word Rush');t('anti-farmeo 4º mitad',r.puntos===5);
t('fallo no resta',bus.registrarFallo('good','Word Rush').nuevas===0&&JSON.parse(store['kelo-arbol-v1']).m.good.pts===40);
t('desbloquear frase tokeniza',bus.desbloquear(['I want water'],'Curso','Día 3').nuevas===3);
t('desbloquearSiguientes por frecuencia',bus.desbloquearSiguientes(2,'KELO RPG','jefe').nuevas===2);
t('evento cambio emitido',eventos.includes('kelo-arbol:cambio'));
t('clave sigue kelo-arbol-v1',!!store['kelo-arbol-v1']);
// migración v1 {m:{p},ultima} sin perder
({bus}=entorno({'kelo-arbol-v1':JSON.stringify({m:{good:{p:68,a:4,i:1,f:'Muestra',t:1}},ultima:'good'})}));
t('migración v1 pts=p*14',bus.estado().puntosTotales===952&&bus.estado().descubiertas===1);
// basura no rompe
({bus}=entorno({'kelo-arbol-v1':'{roto'}));t('json roto no rompe',bus.estado().descubiertas===0&&bus.registrarAcierto('hello','X').nuevas===0&&bus.estado().raizDescubiertas===1);
// --- página: contratos ---
t('página usa clave kelo-arbol-v1',page.includes("const CLAVE='kelo-arbol-v1'"));
t('sin osciladores nuevos',!/AudioContext|createOscillator/.test(page));
t('carga el bus',page.includes('../kelo-arbol-bus.js'));
// ciclo 1: misión con salida al juego
t('c1 tarjeta misión',page.includes('id="mision"')&&page.includes('TU PRÓXIMA PALABRA'));
t('c1 CTA a Word Rush',page.includes("url:'../word-rush/'")&&page.includes('Enciéndela en'));
t('c1 próxima = apagada útil',page.includes('function proximaPalabra()'));
t('c1 ficha inicial no es GOOD fija',!page.includes("muestraFicha(nodos[indice.get('good')]);requestAnimationFrame"));
t('c2 casi-logro visible',page.includes('id="m-casi"')&&page.includes('pts de Nivel'));
t('c2 hito encendidas',page.includes('Te faltan')&&page.includes('HITOS'));
t('c3 sfx oficial repo',page.includes('../lingo/assets/sfx/levelUp.ogg')&&page.includes('../lingo/assets/sfx/coin.ogg'));
t('c3 ceremonia nivel',page.includes('id="ceremonia"')&&page.includes('subió a Nivel'));
t('c3 silencio guardado',page.includes("kelo-arbol-sonido"));
t('c4 misión día clave nueva',page.includes("kelo-arbol-mision-v1")&&page.includes('Misión de hoy'));
t('c4 racha',page.includes('racha')&&page.includes('dailyStreak'));
t('c5 visita ceremonia con chips',page.includes('desde tu última visita!')&&page.includes('c-chips'));
t('c5 aviso no trunca',!page.includes('white-space:nowrap;max-width:94vw'));
t('c6 Kelffren presente',page.includes('kelffren-avatar.webp')&&page.includes('pose-'));
t('c6 botones 44',page.includes('.boton-piedra{width:44px')&&page.includes('#altavoz{width:44px'));
t('c7 buscar+zonas',page.includes('hoja-buscar')&&page.includes('zona más floja')&&page.includes('bfiltro'));
t('c8 ficha apagada salida a juego',page.includes('id="f-jugar"'));
t('c8 Esc cierra',page.includes("e.key!=='Escape'"));
t('c8 contador claro',page.includes('encendidas · '));
({bus}=entorno());bus.registrarVista('be the','X');
t('c8 bus.siguiente aditivo',bus.siguiente()==='you');
t('c8 bus API vieja sigue',typeof bus.registrarAcierto==='function'&&bus.estado().descubiertas===2);
// ciclo 9: confirmación dura + 0 honesto + una sola fuente de conteo
t('c9 nuevo no siembra demo',!page.includes('else{siembra()}')&&page.includes("else{ultima='be'}"));
t('c9 confirmación dos pasos',page.includes('id="confirmar"')&&page.includes('pedirConfirmacion')&&page.includes('cf-no')&&page.includes('textoPerdida'));
t('c9 un toque no borra',!page.includes("$('#op-muestra').onclick=()=>{siembra()")&&!page.includes("$('#op-cero').onclick=()=>{for"));
t('c9 ejemplo etiquetado',page.includes('id="ejemplo"')&&page.includes('no es tu progreso')&&page.includes('esMuestra'));
t('c9 respaldo recuperable',page.includes('kelo-arbol-respaldo-v1')&&page.includes('op-respaldo'));
t('c9 contador misma fuente',page.includes('function contador(){const t=progresoTotal()')&&page.includes('function totales(){const t=progresoTotal()'));
t('c9 guarda preserva campos bus',page.includes('Object.assign({},previo,'));
// ciclo 10: misión cruzada + CTA palabra prometida
({bus,store}=entorno());
bus.registrarAcierto('be','Word Rush');bus.registrarVista('the you','Time Rush');
t('c10 bus estadoHoy cruzado',bus.estadoHoy().encendidas===3&&bus.estadoHoy().puntos===25);
t('c10 libro diario en misma clave',!!JSON.parse(store['kelo-arbol-v1']).dias);
({bus}=entorno({'kelo-arbol-v1':JSON.stringify({v:2,m:{be:{pts:15,t:Date.now(),f:'Word Rush'},the:{pts:5,t:Date.now(),f:'Time Rush'}},ultima:'the'})}));
t('c10 retroactivo por marcas t sin libro',bus.estadoHoy().encendidas===2&&bus.estadoHoy().puntos===0);
t('c10 CTA palabra prometida',page.includes("?palabra='+encodeURIComponent(prox.word.toUpperCase())")&&page.includes("'▶ Enciéndela '+prox.word.toUpperCase()"));
t('c10 ficha enlace palabra',page.includes("fj.href='../word-rush/?palabra='"));
t('c10 misión hoy cruzado página',page.includes('function hoyCruzado()')&&page.includes('hoy.enc')&&page.includes('sumaHoyPagina'));
// ciclo 11: toasts sin tapar, compacto, sonido oficial
t('c11 toast bus arriba',busSrc.includes('--kelo-toast-top')&&!busSrc.includes('--kelo-toast-bottom'));
t('c11 aviso sobre ficha real',page.includes("a.style.bottom=($('#ficha').offsetHeight+26)+'px'"));
t('c11 pie ficha sin solape',page.includes('#f-pie{display:flex;align-items:center;gap:10px;margin-top:2px;flex-wrap:wrap}'));
t('c11 sfx encender/nivel/mision',page.includes("encender:'../lingo/assets/sfx/coin.ogg'")&&page.includes("nivel:'../lingo/assets/sfx/levelUp.ogg'")&&page.includes("mision:'../lingo/assets/sfx/finish.ogg'"));
t('c11 ceremonia compacta',page.includes('max-height:62dvh'));

// ciclo 12: conteo único oficial, raíz aparte, modal honesto
({bus}=entorno());let rv=bus.registrarVista('hello hi are my thanks is be the','Time Rush');
t('c12 nuevas solo oficiales',rv.nuevas===2&&rv.nuevasRaiz===6);
let e12=bus.estado();
t('c12 estado enc=desc oficiales',e12.encendidas===2&&e12.descubiertas===2&&e12.totalOficiales===721&&e12.raizDescubiertas===6);
t('c12 puntos oficiales sin raíz',e12.puntosTotales===10&&e12.puntosRaiz===30);
bus.registrarAcierto('hello','X');t('c12 acierto raíz no infla /721',bus.estado().encendidas===2);
t('c12 modal +N oficial y total',page.includes('ofi=nuevasVisita.filter(n=>n.oficial)')&&page.includes('ahora ${enc}/721 encendidas'));
t('c12 chips 12 de N honesto',page.includes("'Te muestro 12 de '+ofi.length")&&page.includes("'+(lista.length-12)+' más'"));
t('c12 raíz etiquetada',page.includes('fuera de las 721')&&page.includes("n.oficial?'':'raíz · '"));

// ciclo 13: práctica encadenada con combo y misión celebrada en el mapa
t('c13 abreReto encadenado',page.includes('function abreReto(n)')&&page.includes('id="reto-siguiente"')&&page.includes('Una más: '));
t('c13 combo sesión',page.includes('comboSesion++')&&page.includes('Combo ×${comboSesion}')&&page.includes('id="reto-combo"'));
t('c13 siguiente cercana vecina',page.includes('function siguienteCercana(n)')&&page.includes('vecinas[indice.get(n.clave)]'));
t('c13 error corta combo',page.includes('comboSesion=0;pintaCombo(false)'));
t('c13 practícala aquí directo',page.includes('abreReto(misionNodo)'));
t('c13 misión recompensa celebrada',page.includes('Recompensa: racha de')&&page.includes('ya te espera en el mapa'));
t('c13 CTA Word palabra honesto sigue',page.includes("?palabra='+encodeURIComponent(prox.word.toUpperCase())"));

// ciclo 14: sonido oficial en cada acción, cero osciladores
for(const f of['correct_0','correct_1','correct_2','correct_3','correct_4','wrong','streak','coin','levelUp','finish','dailyStreak','clickNav'])
  t('c14 sfx '+f,page.includes('../lingo/assets/sfx/'+f+'.ogg'));
t('c14 error suena suave',page.includes("suena('error')")&&page.includes("error:'../lingo/assets/sfx/wrong.ogg'"));
t('c14 combo escala acierto',page.includes("'acierto'+Math.min(4,comboSonido-1)")&&page.includes("suena('combo')"));
t('c14 sfx verificable',page.includes('window.KeloArbol.sfx='));
t('c14 sin osciladores bus+pagina',!/AudioContext|createOscillator/.test(page+busSrc));
// sintaxis de todos los scripts inline (cazó un } perdido en ciclo 5)
for(const m of page.matchAll(/<script>([\s\S]*?)<\/script>/g)){
  let bien=true;try{new Function(m[1])}catch(e){bien=false}
  t('script inline sintaxis ok',bien)}
console.log(`arbol.test: ${ok} ok, ${fail} fail`);process.exit(fail?1:0);
