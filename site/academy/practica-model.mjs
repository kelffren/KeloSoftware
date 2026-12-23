// Cuatro destrezas por frase. La clave depende del rango NGSL y la destreza,
// nunca de la posición en pantalla ni de la permutación de las respuestas.
export const modes=['Comprensión','Respuesta','Dictado','Construcción'];
export const key='kelo.academy.practica.v1';
export function bank(words){
 const en=new Set(),es=new Set(),cards=[];
 for(const w of words){
  const parts=w.phrase.split(/\s+/);
  const pos=parts.findIndex(s=>s.replace(/[^a-z']/gi,'').toLowerCase()===w.word.toLowerCase());
  if(pos<0||parts.length<3||!w.audio.enPhrase||en.has(w.phrase)||es.has(w.phraseEs))continue;
  en.add(w.phrase);es.add(w.phraseEs);
  for(let mode=0;mode<modes.length;mode++)cards.push({id:w.rank+'-'+mode,w,mode,pos,parts});
 }
 return cards;
}
export function mix(list){
 const a=[...list];
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}
export function load(storage){
 try{
  const data=JSON.parse(storage.getItem(key));
  if(data&&['won','review','queue','today'].every(k=>Array.isArray(data[k])))return data;
 }catch{}
 return {won:[],review:[],queue:[],today:[]};
}
export function round(cards,state,zone='',review=false){
 const pool=review?state.review:state.won;
 const known=new Set(pool);
 const available=mix(cards.filter(c=>(!zone||c.w.zone===zone)&&known.has(c.id)===review));
 const chosen=[],used=new Set();
 for(let i=0;i<5&&available.length;i++){
  const wanted=(state.won.length+i)%4;
  const next=available.find(c=>c.mode===wanted&&!used.has(c.w.rank))||available.find(c=>!used.has(c.w.rank))||available[0];
  chosen.push(next.id);used.add(next.w.rank);
  available.splice(available.indexOf(next),1);
 }
 return chosen;
}
export function grade(state,id,correct){
 if(state.queue[0]!==id)return false;
 if(!correct){
  if(!state.review.includes(id))state.review.push(id);
  state.missed=true;
  return false;
 }
 const fresh=!state.won.includes(id);
 if(fresh)state.won.push(id);
 if(!state.missed)state.review=state.review.filter(x=>x!==id);
 if(!state.today.includes(id))state.today.push(id);
 state.queue.shift();state.missed=false;
 return fresh;
}
