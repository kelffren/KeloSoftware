// «Entrenamiento interactivo» card in Explorar: entry to the kelo-learn lessons (site/academy/learn/).
// Kept in its own file so explore.mjs only gains one import and one line.
import {el,button as btn,icon,artImage} from './ui.mjs';

/** @param {object} state Academy guest state; shows real mastered count from state.learn when present. */
export function learnCard(state){
  const card=el('section',undefined,'ac-continue kelo-motion-rise');card.setAttribute('aria-label','Entrenamiento interactivo');
  const text=el('div',undefined,'ac-continue-text');
  const done=Object.values(state?.learn?.lessons||{}).filter(l=>l?.mastered).length;
  text.append(el('span','ENTRENAMIENTO INTERACTIVO','ac-eyebrow'),el('h3','En el taller mecánico'),el('p',(done?done+' lecciones dominadas · ':'')+'Inglés y ventas en situaciones reales: decide, escucha, escribe y ordena con corrección inmediata','ac-sub'));
  const art=el('div',undefined,'ac-continue-art');art.append(artImage('marketing',{size:200}));
  const go=btn(undefined,()=>{location.href='./learn/'},'ac-cta');go.append(icon('play',18),el('span','Entrenar ahora'));
  card.append(text,art,go);
  return card;
}
