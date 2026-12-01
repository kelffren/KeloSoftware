import {action,drawHome,homeAction,node} from './community-home.js';

// All practice records belong to this dialog instance. Closing it discards them.
export function startPractice(dialog,onClose){
  let role='seller',stage='available',view='home',events=[],messages=[],teamPosts=[];
  const event=text=>events.unshift({text,at:new Date().toISOString()});
  function move(next){view=next;paint()}
  function paint(){
    const bar=node('div');bar.className='demo-bar';
    bar.append(node('strong','DEMO · Datos de práctica'),action('Salir de la demo',()=>dialog.close()));
    const roles=node('div');roles.className='home-tools';roles.append(node('span','Probar como'));
    for(const [value,label] of [['seller','Vendedor'],['admin','Administrador']]){
      const btn=action(label,()=>{role=value;move('home')});btn.setAttribute('aria-pressed',String(value===role));roles.append(btn);
    }
    const body=node('div');dialog.replaceChildren(bar,roles,body);
    if(view==='home'){
      const boss=role==='admin',data={team:['Ana · Demo','Luis · Demo'],activity:events,requests:stage==='pending'?1:0,
        candidate:stage==='rejected'?null:{label:'Comprador de práctica',mine:stage==='assigned'&&!boss,requested:stage==='pending'}};
      const task=homeAction(data,boss);
      drawHome(body,{...data,...task},{team:()=>move('team'),primary:()=>{
        if(task.route==='claim'){stage='pending';event('Solicitaste el chat de práctica');paint()}
        else move(({open:stage==='assigned'?'chat':'waiting',admin:'admin',connect:'team'})[task.route]);
      }});
      if(stage==='pending'&&!boss)body.append(node('p','Cambia a Administrador para decidir sobre tu solicitud.'));
      if(stage==='rejected')body.append(node('p','Solicitud rechazada. Puedes reiniciar la práctica para probar otra decisión.'));
      body.append(action('Reiniciar práctica',()=>{role='seller';stage='available';events=[];messages=[];teamPosts=[];move('home')}));
      return;
    }
    body.append(action('Volver a Inicio',()=>move('home')));
    if(view==='admin'){
      body.append(node('h2','Solicitudes de chat'));
      if(stage!=='pending'){body.append(node('p','Sin solicitudes pendientes.'));return}
      body.append(node('p','Comprador de práctica · Vendedor de prueba'));
      for(const [label,next] of [['Aprobar','assigned'],['Rechazar','rejected']])body.append(action(label,()=>{
        stage=next;event(next==='assigned'?'Solicitud aprobada. El chat ya está asignado.':'Solicitud rechazada.');move('home');
      }));
    }else if(view==='waiting'){body.append(node('p','Pendiente de aprobación.'))}
    else if(view==='team'||view==='chat'){
      const isTeam=view==='team',items=isTeam?teamPosts:messages;
      body.append(node('h2',isTeam?'Chat del equipo · Demo':'Comprador de práctica'),node('p','Los mensajes de práctica se quedan aquí.'));
      for(const text of items)body.append(node('p',text));
      const form=node('form'),input=node('input'),send=node('button','Enviar en la demo');
      input.required=true;input.maxLength=1000;input.setAttribute('aria-label','Mensaje de práctica');
      form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text)return;items.push(text);event(isTeam?'Publicaste en el equipo de práctica':'Enviaste una respuesta de práctica');paint()};
      form.append(input,send);body.append(form);
    }
  }
  dialog.onclose=()=>{dialog.replaceChildren();onClose?.()};paint();dialog.showModal();
}
