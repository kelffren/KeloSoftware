// KELO Academy · Vista «Juegos»
// Biblioteca de videojuegos de la academia: una sola pestaña reúne todos los
// juegos. El dock principal solo navega entre secciones (Inicio, Juegos,
// Aprender, Perfil); los juegos viven aquí, cada uno con su tarjeta, su
// progreso real y su botón JUGAR. Añadir un juego nuevo = añadir una tarjeta
// a este archivo, sin tocar la navegación principal.
//
// Entradas y salidas:
// - juegosScreen(box, {show, enterTimeRush}) pinta la biblioteca en `box`.
// - show(id) cambia de vista dentro de la carcasa (wordrush, lingo, courses…).
// - enterTimeRush(modo) entra a Time Rush y, si el modo es 'berserker' o
//   'coliseo', abre su puerta real dentro del propio juego.
// El progreso se lee de las claves que los juegos ya guardan
// (localStorage 'kelo-word-rush' para Word Rush y el Árbol, 'kelo-rpg-rank'
// para el RPG). Esta vista no escribe ni renombra ninguna clave.

import {sfx} from './ganar-mas-audio.mjs?v=madera7';
import {isMuted} from './sfx.mjs';
import {el, button as btn, icon, progressBar} from './ui.mjs';

/** Palabras encendidas en Word Rush (done[] de su clave). 0 si aún no hay partida. */
function palabrasEncendidas(){
  try{
    const wr=JSON.parse(localStorage.getItem('kelo-word-rush')||'{}');
    return Array.isArray(wr.done)?wr.done.length:0;
  }catch{return 0}
}

/** Rango guardado por KELO RPG, si el estudiante ya creó su personaje. */
function rangoRpg(){
  try{return localStorage.getItem('kelo-rpg-rank')||''}catch{return ''}
}

// Fila de la lámina, categoría y color de cada juego.
const covers={
  rush:[0,'Velocidad','#135fd2','#084291'],
  pares:[1,'Práctica guiada','#155ac2','#0b3985'],
  word:[1,'Vocabulario','#007e63','#065649'],
  rpg:[2,'Aventura','#7940cd','#512094'],
  lingo:[3,'Conversación','#c63954','#95223a'],
  arbol:[4,'Progreso','#08798a','#045766'],
  lecciones:[5,'Inglés diario','#3455be','#203b91'],
};

function tarjeta({id,titulo,descripcion,progreso,acciones,nota}){
  const [index,category,color,edge]=covers[id];
  const card=el('article',undefined,'jg-card');
  card.dataset.game=id;
  card.style.setProperty('--row',index*20+'%');
  card.style.setProperty('--accent',color);
  card.style.setProperty('--edge',edge);
  const banner=el('div',undefined,'jg-banner');
  const title=el('h2',titulo,'jg-title');
  title.id='game-'+id;
  card.setAttribute('aria-labelledby',title.id);
  banner.append(el('span',category,'jg-category'),title);
  card.append(banner,el('p',descripcion,'jg-desc'));
  if(progreso)card.append(progreso);
  if(nota)card.append(el('p',nota,'jg-note'));
  const row=el('div',undefined,'jg-actions');
  for(const action of acciones){
    if(action.matches('button')){
      action.setAttribute('aria-label',action.textContent+' · '+titulo);
      action.append(icon('t-chevronRight',19));
    }
    row.append(action);
  }
  card.append(row);
  return card;
}

function barraProgreso(valor,total,etiqueta){
  const wrap=el('div',undefined,'jg-progress');
  wrap.append(progressBar(Math.round(valor/total*100),{label:etiqueta}));
  wrap.append(el('span',valor+' de '+total,'jg-progress-num'));
  return wrap;
}

export function juegosScreen(box,{show,enterTimeRush}){
  const page=el('div',undefined,'jg-page');
  page.append(el('h1','Juegos','jg-heading'));
  const grid=el('div',undefined,'jg-grid');

  // TIME RUSH — un solo juego con tres modos. El selector de modo vive aquí:
  // «Time Rush» entra directo; «Berserker» y «Coliseo · PvP» entran al juego
  // y abren su puerta real («Retar a un amigo») dentro de la portada.
  const modos=el('div',undefined,'jg-modes');
  modos.setAttribute('role','group');
  modos.setAttribute('aria-label','Modos de Time Rush');
  for(const [modo,etiqueta,simbolo] of [['rush','Jugar Time Rush','play'],['berserker','Berserker','flame'],['coliseo','Coliseo · PvP','shield-check']]){
    const b=btn(etiqueta,()=>enterTimeRush(modo),'jg-mode');
    b.dataset.modo=modo;
    b.prepend(icon(simbolo,18));
    modos.append(b);
  }
  grid.append(tarjeta({
    id:'rush',titulo:'Time Rush',
    descripcion:'Reconoce las palabras antes de que se agote el tiempo.',
    acciones:[modos],
  }));

  // WORD RUSH — juego independiente de adquisición de palabras.
  const encendidas=palabrasEncendidas();
  grid.append(tarjeta({
    id:'pares',titulo:'Pares y Tutor',
    descripcion:'Une palabras, escucha ejemplos y desbloquea temas con gemas. Progreso local en este navegador.',
    acciones:[btn('Practicar',()=>{location.href='./pares/'},'primary')],
  }));

  grid.append(tarjeta({
    id:'word',titulo:'Word Rush',
    descripcion:'Domina 721 palabras esenciales en inglés.',
    progreso:barraProgreso(encendidas,721,encendidas+' de 721 palabras encendidas'),
    acciones:[btn('Jugar',()=>show('wordrush'),'primary')],
  }));

  // KELO RPG — juego independiente; vive en su propia página (../rpg/).
  const rango=rangoRpg();
  grid.append(tarjeta({
    id:'rpg',titulo:'KELO RPG',
    descripcion:'Mejora tu equipo y reta a otros jugadores en el Coliseo.',
    nota:rango?('Tu rango: '+rango):null,
    acciones:[btn('Entrar al RPG',()=>{location.href='../rpg/'},'primary')],
  }));

  // KELO LINGO — conversación por niveles, dentro de la carcasa.
  grid.append(tarjeta({
    id:'lingo',titulo:'KeloLingo',
    descripcion:'Practica inglés con conversaciones de la vida diaria.',
    acciones:[btn('Jugar',()=>show('lingo'),'primary')],
  }));

  // ÁRBOL DE CONOCIMIENTO — no es un juego: es la infraestructura de
  // progresión compartida. Se marca como tal y muestra el mismo contador.
  grid.append(tarjeta({
    id:'arbol',titulo:'Árbol de conocimiento',
    descripcion:'Descubre cuánto ha crecido tu vocabulario.',
    progreso:barraProgreso(encendidas,721,encendidas+' de 721 palabras en el árbol'),
    acciones:[btn('Ver el Árbol',()=>{location.href='../arbol-palabras/'},'primary')],
  }));

  grid.append(tarjeta({
    id:'lecciones',titulo:'Kelo Lecciones',
    descripcion:'Resuelve seis retos cortos con Kelffren.',
    acciones:[btn('Ver lecciones',()=>{location.href='../aprende/kelo-lecciones/'},'primary')],
  }));

  const filters=el('div',undefined,'jg-filters');
  filters.setAttribute('role','group');
  filters.setAttribute('aria-label','Filtrar juegos');
  for(const [label,ids] of [['Todos',null],['Practicar',['practica','pares','word','lingo','arbol','lecciones','misiones']],['Competir',['rush','rpg']]]){
    const tab=btn(label,()=>{
      for(const b of filters.children)b.setAttribute('aria-pressed',String(b===tab));
      for(const game of grid.children)game.hidden=!!ids&&!ids.includes(game.dataset.game);
    },'jg-filter');
    tab.setAttribute('aria-pressed',String(!ids));
    filters.append(tab);
  }
  page.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button&&!isMuted())sfx(button.matches('.jg-filter')?'tab':'select');
  },true);
  page.append(filters,grid);
  box.append(page);
}
