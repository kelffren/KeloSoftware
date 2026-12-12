// «Inglés para Ganar Más» screens: the single course card for Explorar, the sales cover (owner's text, lines appear
// one by one; reduced motion shows them all at once) and the PREMIUM course screen (rediseño 2026-12-10):
// hero con anillo de progreso y «Día X de 30», panel de presión «Ya deberías saber», la RUTA DE 30 DÍAS jugable
// (ganar-mas-days.mjs + ganar-mas-player.mjs), repasos SRS vencidos, documentación de la metodología, panel del
// ecosistema (curso serio vs apps de práctica) y, debajo, los módulos de siempre como «Profundiza».
// El progreso clásico viene de ganar-mas-model.mjs (solo LEE el estado histórico); el de la ruta 30 vive en su
// propia clave (ganar-mas-days.mjs). Nada se migra y nadie pierde progreso.
import {el,button as btn,icon,artImage} from './ui.mjs';
import {COVER,COURSE_TITLE,MODULES,pathItems,courseProgress,moduleProgress,nextItem,itemDone,itemStarted,planDay,readCourseMeta,writeCourseMeta,checkoutTarget} from './ganar-mas-model.mjs';
import {DAYS,MILESTONES,shouldKnow,readPlan,writePlan,currentDay,dueCards,VOICE_PASS,personalizeText} from './ganar-mas-days.mjs?v=escena-premium-1';
import {EPISODES,ACTS,actOf,THEMES,KELFFREN,setArt} from './ganar-mas-cine.mjs?v=escena-premium-1';
import {createNarrator,narratorControls} from './ganar-mas-voz.mjs?v=escena-premium-1';

/* Kelffren acompaña en CADA pantalla del curso (orden del fundador): avatar presente, explicación
 * breve en voz en español + texto en burbuja, inglés nativo cuando pronuncia una frase, y controles
 * «Silenciar explicación» / «Repetir» persistentes. Sin gesto previo, solo texto (política iOS). */
function companion(storage,face,segments){
  const wrap=el('div',undefined,'gm-companion');
  const img=el('img',undefined,'gm-companion-face');img.src=KELFFREN[face]||KELFFREN.saludo;img.alt='Kelffren, tu mentor';img.loading='lazy';
  const bubble=el('p',undefined,'gm-companion-bubble');bubble.setAttribute('role','status');
  const narrator=createNarrator({storage,bubble});
  const controls=narratorControls(narrator,{btn,el});
  wrap.append(img,bubble,controls.wrap);
  narrator.explain(segments);
  wrap.addEventListener('pointerdown',()=>{const was=narrator.unlocked;narrator.unlock();if(!was)narrator.explain(segments)},{once:true});
  return wrap;
}

const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const KIND={academy:'Lección',learn:'Entrenamiento',episode:'Episodio interactivo',video:'Video'};

function bar(percent,label){
  const row=el('div',undefined,'ac-progress');const track=el('div',undefined,'ac-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label',label);
  track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(percent));
  const fill=el('span');fill.style.width=percent+'%';track.append(fill);row.append(track,el('span',percent+' %','ac-pct'));return row;
}

/** Tarjeta espresso del curso activo («Tu clase» y listado): un solo botón vino. */
export function ganarMasCard(state,{onOpen,compact}={}){
  const p=courseProgress(state),total=pathItems().length;
  const card=el('section',undefined,'ac-continue gm-card k3-active-card'+(compact?' is-compact':''));card.setAttribute('aria-label',COURSE_TITLE);
  const text=el('div',undefined,'ac-continue-text');
  text.append(el('span','INGLÉS','k3-badge-bronce'),el('h3',COURSE_TITLE,'k3-serif'),
    el('p',total+' lecciones · '+MODULES.filter(m=>!m.extra).length+' módulos · 30 días','ac-sub'));
  const go=btn(undefined,()=>onOpen(),'ac-cta k3-cta');go.append(el('span','Entrar a clase'));
  card.append(text,bar(p.percent,'Progreso de '+COURSE_TITLE),go);
  return card;
}

/** Sales cover. onStart() runs after the CTA when there is no checkout URL (the button does not charge). */
export function ganarMasCover(box,{storage,onStart,onClose}){
  const page=el('div',undefined,'gm-cover');page.setAttribute('role','region');page.setAttribute('aria-label','Presentación de '+COURSE_TITLE);
  const close=btn(undefined,onClose,'gm-close');close.setAttribute('aria-label','Cerrar presentación');close.append(icon('t-x',20));
  const hero=el('header',undefined,'gm-hero');
  const arts=el('div',undefined,'gm-arts');arts.append(artImage('headset',{size:150}),artImage('economy',{size:120}));
  hero.append(el('p',COVER.eyebrow,'gm-eyebrow'),el('h1',COVER.title,'gm-title'),el('p',COVER.tagline,'gm-tagline'),arts,el('p',COVER.promise,'gm-promise'));
  const story=el('div',undefined,'gm-story');
  const comp=companion(storage,'saludo',[['es','Soy Kelffren y te acompaño en todo el curso. En 30 días vas a conversar en los temas de tu vida, empezando por saludar a un cliente así:'],['en','Hello! How can I help you today?'],['es','Primero te explico cada frase pieza por pieza; después practicas y hablas. Si quieres, silencia mi explicación y léela.']]);
  const lines=COVER.story.map((t,i)=>{const p=el('p',t,'gm-line'+(i===0?' gm-q':'')+(t===COVER.story[8]?' gm-brand':''));story.append(p);return p});
  const cta=btn(undefined,()=>{
    const m=readCourseMeta(storage);writeCourseMeta(storage,{...m,introSeen:true,startedAt:m.startedAt??Date.now()});
    const url=checkoutTarget();if(url)location.href=url;else onStart();
  },'ac-cta gm-cta');cta.append(el('span',checkoutTarget()?COVER.cta:'Empezar gratis'));
  const foot=el('footer',undefined,'gm-foot');if(!checkoutTarget())foot.append(el('p','Practica las lecciones de inglés sin tarjeta ni suscripción. El progreso se guarda en este navegador.','gm-closing'));foot.append(cta,el('p',COVER.closing,'gm-closing'));
  page.append(close,hero,comp,story,foot);box.append(page);
  let timer=null;
  const showAll=()=>{clearTimeout(timer);for(const l of lines)l.classList.add('on');skip.hidden=true};
  const skip=btn('Ver todo',showAll,'gm-skip');story.append(skip);
  if(reduced()){showAll();page.classList.add('gm-static')}
  else{let i=0;const step=()=>{lines[i]?.classList.add('on');i++;if(i<lines.length)timer=setTimeout(step,1100);else skip.hidden=true};timer=setTimeout(step,500)}
  return ()=>clearTimeout(timer);
}

/** Course screen (premium): hero + presión + ruta 30 días jugable + SRS + metodología + ecosistema + profundiza. */
export function ganarMasScreen(box,{state,storage,courses,openLesson,onCover,onBack,onOpenDay}){
  const p=courseProgress(state),next=nextItem(state),meta=readCourseMeta(storage),today=planDay(meta.startedAt);
  const plan30d=readPlan(storage), cur=currentDay(plan30d);
  const doneDays=Object.values(plan30d.days).filter(x=>x?.done).length;
  const due=dueCards(plan30d,Math.min(cur,30));
  const open=item=>{
    const m=readCourseMeta(storage);if(m.startedAt==null)writeCourseMeta(storage,{...m,startedAt:Date.now()});
    if(item.kind==='academy'){const c=courses.find(x=>x.id===item.course),l=c?.lessons.find(x=>x.id===item.lesson);if(c&&l)openLesson(c,l);return}
    location.href=item.href;
  };
  const page=el('div',undefined,'gm-course');box.append(page);
  const back=btn(undefined,onBack,'back-btn');back.append(icon('previous',16),el('span','Academia'));
  page.append(back);

  /* ——— INTERIOR APROBADO (foto del fundador 2026-12-12): Día X de 30 · A1, «Inglés para
   * la vida real», tarjeta cinematográfica del episodio con botón vino «Empezar lección» y
   * frase del día con audio. Debajo sigue todo lo demás (ruta, repaso, método). ——— */
  const epCur=EPISODES[Math.min(cur,30)], dayCur=DAYS[Math.min(cur,30)-1];
  const head=el('header',undefined,'gm-head k3-course-head');
  const heroBg=el('img',undefined,'k3-course-hero-img');heroBg.src='../rpg/assets/fiel/fondo-atenas.webp';heroBg.alt='';heroBg.loading='eager';
  const week=Math.min(5,Math.ceil(Math.min(cur,30)/7));
  const weekName=week===1?'Supervivencia':actOf(Math.min(cur,30)).name.split(' · ')[1];
  const headText=el('div',undefined,'k3-course-head-text');
  headText.append(el('p','DÍA '+Math.min(cur,30)+' DE 30 · A1','k3-eyebrow'),
    el('h1',cur>30?'Temporada completada. Ya conversas.':'Inglés para la vida real','k3-serif k3-course-title'),
    el('p','Semana '+week+' · '+weekName,'k3-hero-sub'));
  head.append(heroBg,headText);
  const epCard=el('section',undefined,'k3-episode-card');
  const epImg=el('img',undefined,'k3-episode-img');epImg.src='./products/english/media/hero-mobile.webp';epImg.alt='';epImg.loading='eager';
  const epBody=el('div',undefined,'k3-episode-body');
  epBody.append(el('p','EPISODIO '+String(Math.min(cur,30)).padStart(2,'0'),'k3-episode-kicker'),
    el('h2',epCur.title,'k3-episode-title'),
    el('p',dayCur.hook.split('. ')[0]+'.','k3-episode-hook'));
  if(cur<=30){const go=btn(undefined,()=>onOpenDay?.(cur,'day'),'ac-cta k3-cta k3-episode-cta');go.append(icon('play',18),el('span','Empezar lección'));epBody.append(go)}
  epCard.append(epImg,epBody);
  head.append(epCard);
  /* Frase del día: la primera frase real del día, con audio nativo (speechSynthesis). */
  const phrase=dayCur.phrases[0];
  if(phrase){
    const frase=el('section',undefined,'k3-frase');
    const fraseText=el('div',undefined,'k3-frase-text');
    fraseText.append(el('p','FRASE DEL DÍA','k3-eyebrow'),el('p',phrase[0],'k3-frase-en'),el('p',phrase[1],'k3-frase-es'));
    const say=btn(undefined,()=>{
      try{const u=new SpeechSynthesisUtterance(phrase[0]);u.lang='en-US';speechSynthesis.cancel();speechSynthesis.speak(u)}catch{/* sin audio en este navegador */}
    },'k3-frase-audio');
    say.setAttribute('aria-label','Oír la frase del día');say.append(icon('play',22));
    frase.append(fraseText,say);head.append(frase);
  }
  /* Progreso de temporada: barra con los 4 actos y sus finales (7/14/21/30), sin duplicar datos. */
  const season=el('div',undefined,'gm-season');
  season.setAttribute('role','progressbar');season.setAttribute('aria-label','Temporada 1: '+doneDays+' de 30 episodios');
  season.setAttribute('aria-valuemin','0');season.setAttribute('aria-valuemax','30');season.setAttribute('aria-valuenow',String(doneDays));
  for(const act of ACTS){
    const seg=el('span',undefined,'gm-season-seg');
    seg.style.flexGrow=String(act.to-act.from+1);
    const fill=el('span',undefined,'gm-season-fill');
    fill.style.width=Math.max(0,Math.min(100,(doneDays-act.from+1)/(act.to-act.from+1)*100))+'%';
    seg.append(fill);season.append(seg);
  }
  const seasonMeta=el('div',undefined,'gm-season-meta');
  seasonMeta.append(el('span',cur>30?'Temporada 1 · completa':'Día '+cur+' de 30','gm-season-now'),
    el('span',(plan30d.xp||0)+' XP'+(doneDays?' · '+doneDays+(doneDays===1?' conversación tuya':' conversaciones tuyas') :' · hoy hablas'),'gm-season-xp'));
  head.append(season,seasonMeta);
  if(due.length){
    const actions=el('div',undefined,'gm-actions');
    const rv=btn(undefined,()=>onOpenDay?.(due[0].day,'review'),'gm-ghost');rv.append(icon('refresh',16),el('span','Repaso de hoy · '+due.length+' frase(s)'));actions.append(rv);
    head.append(actions);
  }
  if(cur<30){
    const teaser=el('div',undefined,'gm-teaser');
    const mini=el('span',undefined,'gm-teaser-mini');
    mini.append(el('span','EP. '+(cur+1),'gm-teaser-ep'),icon('locked',16));
    const teaserText=el('span',undefined,'gm-teaser-text');
    teaserText.append(el('strong','En el próximo episodio…'),el('span',epCur.cliff));
    teaser.append(mini,teaserText);head.append(teaser);
  }
  const coverLink=btn('Ver presentación',onCover,'gm-cover-link');head.append(coverLink);
  page.append(head);
  page.append(companion(storage,doneDays?'anima':'saludo',
    [['es',cur>30?'Temporada completada, protagonista. Sigue con tu repaso para que nada se te olvide.':'Soy Kelffren. Hoy es el episodio '+cur+': «'+epCur.title+'». Toca «Ver Ep. '+cur+'» y entramos a la escena; primero te explico todo, después decides tú. Tu primera frase de hoy suena así:'],
     ...(cur<=30?[['en',dayCur.phrases[0][0]]]:[]),
     ['es','Si prefieres leer sin mi voz, toca «Silenciar explicación».']]));

  /* ——— PRESIÓN: ya deberías saber + atraso ——— */
  const pressure=el('section',undefined,'gm-pressure');pressure.setAttribute('aria-label','Lo que ya deberías saber');
  pressure.append(el('h2','Ya deberías saber…','ac-h2'));
  if(cur===1)pressure.append(el('p','Hoy empiezas de cero y hoy ya hablas: tu primera conversación sale en esta primera sesión. Sin prisa falsa y sin pausa: un día, una conversación.','ac-sub'));
  else{
    const know=shouldKnow(Math.min(cur,30));
    pressure.append(el('p','Vas por el día '+cur+': ya son tuyas '+know.phrases+' frases y '+know.conversations.length+' conversaciones completas. El curso lo comprueba hablando, sin apuntes, antes de dejarte avanzar.','ac-sub'));
    const ul=el('ul',undefined,'gm-know-list');
    for(const t of know.conversations.slice(-4))ul.append(el('li','✓ '+t));
    pressure.append(ul);
    const lastMile=[7,14,21,30].filter(m=>m<cur).pop();
    if(lastMile)pressure.append(el('p','Hito superado · día '+lastMile+': '+MILESTONES[lastMile],'gm-mile-line'));
  }
  if(meta.startedAt!=null&&today>cur&&cur<=30)pressure.append(el('p','Vas '+(today-cur)+' día(s) por detrás de tu calendario. Ponte al día hoy: completa el día '+cur+' y tu repaso pendiente. El tiempo va a pasar igual; que te encuentre hablando.','gm-late'));
  const nextMile=[7,14,21,30].find(m=>m>=cur);
  if(nextMile)pressure.append(el('p','Próximo hito · día '+nextMile+': '+MILESTONES[nextMile],'gm-mile-next'));
  page.append(pressure);

  /* ——— PERSONALIZACIÓN: la ruta habla de ti (nombre y país reales en tus frases) ——— */
  const prof=el('section',undefined,'gm-pressure gm-profile');prof.setAttribute('aria-label','Personaliza tu ruta');
  const paintProfile=()=>{
    prof.replaceChildren(el('h2','Tu ruta habla de ti','ac-h2'));
    const cur2=readPlan(storage).profile;
    if(cur2?.name)prof.append(el('p','Tus frases de presentación ya dicen: «My name is '+cur2.name+'. I am from '+(cur2.country||'')+'». Así se practica: con tu vida, no con la de otro.','ac-sub'));
    else prof.append(el('p','Dinos tu nombre y tu país y las frases de presentación e historia del curso dirán tu nombre y tu país, no los de un personaje.','ac-sub'));
    const form=el('div',undefined,'gm-profile-form');
    const inName=el('input',undefined,'gm-input');inName.type='text';inName.placeholder='Tu nombre (ej.: María)';inName.value=cur2?.name||'';inName.setAttribute('aria-label','Tu nombre');
    const inCountry=el('input',undefined,'gm-input');inCountry.type='text';inCountry.placeholder='Tu país, en inglés (ej.: Mexico)';inCountry.value=cur2?.country||'';inCountry.setAttribute('aria-label','Tu país en inglés');
    const inCountryEs=el('input',undefined,'gm-input');inCountryEs.type='text';inCountryEs.placeholder='Tu país, en español (ej.: México)';inCountryEs.value=cur2?.countryEs||'';inCountryEs.setAttribute('aria-label','Tu país en español');
    const save=btn(undefined,()=>{
      const name=inName.value.trim(),country=inCountry.value.trim(),countryEs=inCountryEs.value.trim();
      if(!name){inName.focus();return}
      const p2=readPlan(storage);writePlan(storage,{...p2,profile:{name,country:country||'the Dominican Republic',countryEs:countryEs||'República Dominicana'}});
      paintProfile();
    },'gm-ghost');save.append(icon('done',16),el('span',cur2?.name?'Actualizar mis datos':'Guardar y hacerla mía'));
    form.append(inName,inCountry,inCountryEs,save);prof.append(form);
  };
  paintProfile();page.append(prof);

  /* ——— RUTA DE 30 DÍAS ——— */
  const ruta=el('section',undefined,'gm-ruta');ruta.setAttribute('aria-label','Ruta de 30 días');
  ruta.append(el('h2','Tu ruta · 30 conversaciones','ac-h2'),el('p','Temporada 1 en 4 actos: un episodio por día, con personajes que vuelven. Cada episodio: escena → frases → pieza por pieza → plantilla → comprensión suave → tu voz → práctica → decisión de la historia → examen sin apuntes.','ac-sub'));
  const list=el('ol',undefined,'gm-path');
  for(const d of DAYS){
    const act=ACTS.find(a=>a.from===d.n);
    if(act){const ah=el('li',act.name+' · Episodios '+act.from+'–'+act.to,'gm-act-head');list.append(ah)}
    const st=plan30d.days[d.n], isDone=!!st?.done, isCur=d.n===cur, locked=d.n>cur;
    const row=btn(undefined,()=>{if(!locked)onOpenDay?.(d.n,'day')},'gm-node'+(isDone?' done':isCur?' current':'')+(locked?' locked':''));
    row.disabled=locked;
    row.setAttribute('aria-label','Día '+d.n+': '+d.title+(locked?' (se desbloquea al completar el día anterior)':isDone?' (completado)':''));
    const num=el('span',isDone?'✓':String(d.n),'gm-node-num');num.style.background=THEMES[EPISODES[d.n].theme].glow+','+THEMES[EPISODES[d.n].theme].sky;
    const texts=el('span',undefined,'gm-node-text');
    texts.append(el('strong','Ep. '+d.n+' · «'+EPISODES[d.n].title+'»'),el('span',d.title+' · '+d.place+' · '+d.minutes+' min'+(isDone&&st.voice?' · voz '+st.voice+'/100':''),'gm-node-sub'));
    row.append(num,texts,icon(locked?'locked':isDone?'done':'next',18));
    list.append(row);
  }
  ruta.append(list);page.append(ruta);

  /* ——— SRS vencido ——— */
  if(due.length){
    const srs=el('section',undefined,'gm-srs');srs.setAttribute('aria-label','Repaso espaciado de hoy');
    srs.append(el('h2','Repaso de hoy','ac-h2'),el('p','Tu memoria olvida en curva: estas frases vuelven justo antes de que las pierdas (días +1, +3, +7 y +14). Repásalas en voz alta.','ac-sub'));
    for(const c of due.slice(0,5)){
      const d=DAYS[c.day-1];if(!d)continue;
      const b=btn(undefined,()=>onOpenDay?.(c.day,'review'),'gm-ghost gm-srs-btn');
      b.append(icon('refresh',16),el('span','Día '+c.day+' · «'+personalizeText(d.voice,plan30d.profile)+'»'));
      srs.append(b);
    }
    page.append(srs);
  }

  /* ——— METODOLOGÍA (documentación adjunta) ——— */
  const method=el('details',undefined,'gm-method');
  method.append(el('summary','Documentación de la metodología'));
  const mBody=el('div',undefined,'gm-method-body');
  mBody.append(
    el('p','La fórmula: frecuencia (las 721 palabras de la NGSL-Spoken, Browne & Culligan 2017, hasta ~90% del inglés hablado) × frases completas, nunca palabras sueltas × recuperación espaciada × hablar desde el día 1 con corrección.'),
    el('p','La evidencia manda: recordar sin mirar y espaciar son las técnicas de alta utilidad (Dunlosky et al., 2013); releer y subrayar, las de baja. Por eso aquí primero se explica pieza por pieza y recién después se decide, se habla y se examina de memoria, dentro de una temporada con historia y personajes que vuelven.'),
    el('p','Tiempos honestos (Cambridge): A1 ≈ 90–100 h guiadas, A2 ≈ 180–200, B1 ≈ 350–400, B2 ≈ 500–600, C1 ≈ 700–800. Este curso no promete C1 en un mes: promete que en 30 días conversas de forma útil y real en los temas de tu vida (A2 sólido, B1 funcional en ellos) mientras sigues aprendiendo. La investigación completa vive en el repositorio (docs/KELO-INGLES-GANAR-MAS.md).'),
    el('p','Tu voz se procesa solo en tu dispositivo: la grabación no se sube a ningún servidor y el puntaje (0–100, umbral '+VOICE_PASS+') es aproximado: sirve para obligarte a hablar y medir tu progreso, no es una certificación fonética.'));
  method.append(mBody);page.append(method);

  /* ——— ECOSISTEMA ——— */
  const eco=el('section',undefined,'gm-eco');eco.setAttribute('aria-label','El curso y las apps de práctica');
  eco.append(el('h2','Aquí se aprende. Fuera, se practica.','ac-h2'),
    el('p','Este curso es la parte seria de KELO: explica, exige y comprueba. Word Rush, Time Rush y KeloLingo son práctica voluntaria y ligera: juego y refuerzo, sin obligación de hablar ni bloqueos. La práctica recomendada refuerza lo del día; nunca sustituye a la lección.','ac-sub'));
  page.append(eco);

  /* El plan clásico de 30 días se retiró de esta pantalla (auditoría premium: duplicaba la ruta día a día).
   * El modelo plan30() sigue vivo para quien lo necesite; la ruta seria ES el plan ahora. */

  /* ——— PROFUNDIZA: los módulos de siempre ——— */
  const profHead=el('div',undefined,'gm-prof-head');
  profHead.append(el('h2','Profundiza · las lecciones de siempre','ac-h2'),el('p','El material completo de Academy, KELO Learn y la serie, en orden. Tu progreso guardado cuenta en la barra general: '+p.done+' de '+p.total+' lecciones dominadas.','ac-sub'),bar(p.percent,'Progreso del curso'));
  if(next){const go=btn(undefined,()=>open(next),'gm-ghost');go.append(icon('play',16),el('span','Continuar · '+next.title));profHead.append(go)}
  page.append(profHead);
  for(const m of MODULES){
    const sec=el('section',undefined,'gm-module'+(m.extra?' extra':''));sec.setAttribute('aria-label',m.title);
    const mp=moduleProgress(state,m);
    sec.append(el('h2',m.title,'ac-h2'),el('p',m.subtitle+(m.extra?'':' · '+mp.done+'/'+mp.total),'ac-sub'));
    for(const item of m.items){
      const done=itemDone(state,item),started=itemStarted(state,item);
      const row=btn(undefined,()=>open(item),'lesson-row gm-row'+(done?' done':''));
      row.append(icon(done?'done':item.kind==='video'?'play':started?'review':'learning',18),el('span',item.title,'lesson-title'),el('span',KIND[item.kind]+' · '+item.minutes+' min','gm-kind'));
      sec.append(row);
    }
    page.append(sec);
  }
  /* Nav local del curso (foto aprobada): Curso = arriba/ruta, Repaso = repaso de hoy o ruta,
   * Método = documentación de la metodología. No sustituye la navegación de la Academia. */
  const localNav=el('nav',undefined,'k3-course-nav');localNav.setAttribute('aria-label','Curso');
  const scrollToEl=target=>target?.scrollIntoView({behavior:'smooth',block:'start'});
  const navBtn=(label,iconName,fn,on)=>{
    const b=btn(undefined,fn,'k3-course-nav-btn'+(on?' on':''));b.append(icon(iconName,22),el('span',label));
    if(on)b.setAttribute('aria-current','page');return b;
  };
  localNav.append(
    navBtn('Curso','cap',()=>scrollToEl(head),true),
    navBtn('Repaso','refresh',()=>due.length?onOpenDay?.(due[0].day,'review'):scrollToEl(ruta)),
    navBtn('Método','book-open',()=>{method.open=true;scrollToEl(method)}),
  );
  page.append(localNav);
}
