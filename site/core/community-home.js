export const demoEnabled = true;
const titles = {claim:'Un vendedor solicitó un chat',approve:'Solicitud de chat aprobada',assign:'Chat asignado',schedule:'Seguimiento programado',complete:'Seguimiento completado'};
export function node(tag,text) {
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  return el;
}
export function action(label,run) {
  const btn=node('button',label);btn.type='button';btn.onclick=async()=>{
    btn.disabled=true;
    try{await run()}finally{btn.disabled=false}
  };return btn;
}
export function drawHome(root,data,handlers){
  const panel=node('section');panel.className='community-home';
  const next=node('article');next.className='home-next';
  next.append(node('h2',data.title),node('p',data.description),action(data.primary,handlers.primary));
  const team=node('article');team.append(node('h2','Tu equipo'));
  const people=node('ul');people.className='home-people';
  for(const name of data.team){
    const person=node('li'),avatar=node('span',name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()||'K');
    avatar.setAttribute('aria-hidden','true');person.append(avatar,document.createTextNode(name));people.append(person);
  }
  team.append(data.team.length?people:node('p','Todavía no hay miembros en el directorio.'),action('Abrir chat del equipo',handlers.team));
  const feed=node('article');feed.className='home-feed';feed.append(node('h2','Actividad reciente'));
  if(!data.activity.length)feed.append(node('p','Aquí aparecerán las novedades de tus conversaciones.'));
  for(const item of data.activity){
    const line=node('p'),time=node('time',new Date(item.at).toLocaleString('es',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}));
    line.append(node('span',item.text||titles[item.kind]||'Actividad comercial'),time);feed.append(line);
  }
  panel.append(next,team,feed);root.replaceChildren(panel);
}
export function homeAction(data,boss){
  const c=data.candidate;
  if(boss && data.requests) return {title:'Solicitudes de chat',description:data.requests+' pendientes de revisión.',primary:'Revisar solicitudes',route:'admin'};
  if(c?.mine)return {title:c.label,description:'Tienes una conversación asignada.',primary:'Continuar mi chat',route:'open'};
  if(c && !boss)return {title:c.label,description:c.requested?'Tu solicitud está pendiente de aprobación.':'Esta conversación está disponible para ti.',primary:c.requested?'Ver mi solicitud':'Solicitar este chat',route:c.requested?'open':'claim'};
  return boss?{title:'Tu espacio de administración',description:'Estás al día con las solicitudes de chat.',primary:'Abrir administración',route:'admin'}:
    {title:'Conoce a tu equipo',description:'Puedes presentarte mientras llega la próxima oportunidad.',primary:'Presentarme al equipo',route:'connect'};
}
