import {readPlan,currentDay,DAYS} from './ganar-mas-days.mjs?v=escena-premium-1';

// La ruta de conversaciones y las lecturas de los módulos tienen registros independientes.
export function routeProgress(storage){
 const plan=readPlan(storage);
 const done=DAYS.filter((_,i)=>plan.days[i+1]?.done).length;
 const next=DAYS[currentDay(plan)-1];
 return {done,total:DAYS.length,percent:Math.round(done*100/DAYS.length),
  started:done>0||plan.xp>0,completed:!next,next:next?.title};
}
