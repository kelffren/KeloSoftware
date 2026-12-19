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

/** Tarjeta base de la biblioteca: portada, título, descripción, progreso y acciones. */
function tarjeta({icono, titulo, descripcion, progreso, acciones, nota}){
  const card=el('article',undefined,'jg-card');
  card.dataset.game=icono;
  const head=el('div',undefined,'jg-head');
  const arte=el('span',undefined,'jg-arte');arte.append(icon(icono,30));
  const copy=el('div',undefined,'jg-copy');
  copy.append(el('h3',titulo,'jg-title'),el('p',descripcion,'jg-desc'));
  head.append(arte,copy);
  card.append(head);
  if(progreso)card.append(progreso);
  if(nota)card.append(el('p',nota,'jg-note'));
  const row=el('div',undefined,'jg-actions');
  for(const a of acciones)row.append(a);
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
  box.append(el('h1','Juegos','ac-title'),el('p','¿Qué quieres entrenar hoy?','ac-lead'));
  const grid=el('div',undefined,'jg-grid');

  // TIME RUSH — un solo juego con tres modos. El selector de modo vive aquí:
  // «Time Rush» entra directo; «Berserker» y «Coliseo · PvP» entran al juego
  // y abren su puerta real («Retar a un amigo») dentro de la portada.
  const modos=el('div',undefined,'jg-modes');
  modos.setAttribute('role','group');
  modos.setAttribute('aria-label','Modos de Time Rush');
  for(const [modo,etiqueta] of [['rush','⏱️ Time Rush'],['berserker','🔥 Berserker'],['coliseo','⚔️ Coliseo · PvP']]){
    const b=btn(etiqueta,()=>enterTimeRush(modo),'jg-mode');
    b.dataset.modo=modo;
    modos.append(b);
  }
  grid.append(tarjeta({
    icono:'clock-3',titulo:'Time Rush',
    descripcion:'Reconoce palabras a contrarreloj.',
    nota:'Elige tu modo',
    acciones:[modos],
  }));

  // WORD RUSH — juego independiente de adquisición de palabras.
  const encendidas=palabrasEncendidas();
  grid.append(tarjeta({
    icono:'languages',titulo:'Word Rush',
    descripcion:'Descubre, aprende y conquista las 721 palabras esenciales del inglés.',
    progreso:barraProgreso(encendidas,721,encendidas+' de 721 palabras encendidas'),
    acciones:[btn('Jugar',()=>show('wordrush'),'primary')],
  }));

  // KELO RPG — juego independiente; vive en su propia página (../rpg/).
  const rango=rangoRpg();
  grid.append(tarjeta({
    icono:'shield-check',titulo:'KELO RPG',
    descripcion:'Tu personaje, tu poder, tu aventura. El inglés que aprendes se vuelve poder.',
    nota:rango?('Tu rango: '+rango):'Personaje · Equipamiento · Coliseo · Clanes · PvP',
    acciones:[btn('Entrar al RPG',()=>{location.href='../rpg/'},'primary')],
  }));

  // KELO LINGO — conversación por niveles, dentro de la carcasa.
  grid.append(tarjeta({
    icono:'messages-square',titulo:'KeloLingo',
    descripcion:'Convierte tus palabras en conversaciones reales, paso a paso.',
    acciones:[btn('Jugar',()=>show('lingo'),'primary')],
  }));

  // ÁRBOL DE CONOCIMIENTO — no es un juego: es la infraestructura de
  // progresión compartida. Se marca como tal y muestra el mismo contador.
  grid.append(tarjeta({
    icono:'t-book',titulo:'Árbol de conocimiento',
    descripcion:'El progreso compartido entre todos los juegos: cada palabra que enciendes crece aquí.',
    progreso:barraProgreso(encendidas,721,encendidas+' de 721 palabras en el árbol'),
    nota:'Progreso compartido · También está en Aprender.',
    acciones:[btn('Ver el Árbol',()=>{location.href='../arbol-palabras/'},'primary')],
  }));

  const filters=el('div',undefined,'ap-filters');
  filters.setAttribute('role','group');
  filters.setAttribute('aria-label','Filtrar juegos');
  for(const [label,games] of [
    ['Todos',null],['Rapidez',['clock-3']],['Palabras',['languages','t-book']],['Aventura',['shield-check']],['Hablar',['messages-square']]
  ]){
    const filter=btn(label,()=>{
      for(const tab of filters.children)tab.setAttribute('aria-pressed',String(tab===filter));
      for(const card of grid.children)card.hidden=!!games&&!games.includes(card.dataset.game);
    },'ap-filter');
    filter.setAttribute('aria-pressed',String(!games));
    filters.append(filter);
  }
  box.append(filters,grid);
}
