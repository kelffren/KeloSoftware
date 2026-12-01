import {action,drawHome,homeAction,node} from './community-home.js';
import {createPracticeInbox,renderPracticeInbox} from './practice-inbox.js';

export function startPractice(dialog,onClose,initial='home'){
  let role='seller',view=initial,model=createPracticeInbox(),events=[],teamPosts=[];
  const event=text=>events.unshift({text,at:new Date().toISOString()});
  function change(c,next){
    c.stage=next;
    if(next==='assigned'&&!model.order.includes(c.id))model.order.push(c.id);
    event(({pending:'Solicitaste',assigned:'Aprobaste',rejected:'Rechazaste'})[next]+' el chat de '+c.label);
  }
  function move(next){view=next;paint()}
  function paint(){
    dialog.classList.toggle('with-inbox',view==='inbox');
    const bar=node('div');bar.className='demo-bar';
    bar.append(node('strong','DEMO · Datos de práctica'),action('Salir de la demo',()=>dialog.close()));
    const roles=node('div');roles.className='home-tools';roles.append(node('span','Probar como'));
    for(const [value,label] of [['seller','Vendedor'],['admin','Administrador']]){
      const btn=action(label,()=>{role=value;move('home')});btn.setAttribute('aria-pressed',String(value===role));roles.append(btn);
    }
    const body=node('div');dialog.replaceChildren(bar,roles,body);
    if(view==='inbox'){
      const top=node('div');top.className='inbox-title';top.append(node('h1','Conversaciones'),action('Volver a Inicio',()=>move('home')));body.append(top);
      renderPracticeInbox(body,model,{role,change,record:event});return;
    }
    const c=model.chats[model.active-1],pending=model.chats.filter(c=>c.stage==='pending');
    if(view==='home'){
      const boss=role==='admin',data={team:['Ana · Demo','Luis · Demo'],activity:events,requests:pending.length,
        candidate:c.stage==='rejected'?null:{label:c.label,mine:c.stage==='assigned'&&!boss,requested:c.stage==='pending'}};
      const task=homeAction(data,boss);
      body.append(action('Abrir bandeja de chats',()=>move('inbox')));
      const home=node('div');body.append(home);
      drawHome(home,{...data,...task},{team:()=>move('team'),primary:()=>{
        if(task.route==='claim'){change(c,'pending');paint()}
        else if(task.route==='open'){model.mobile='thread';move('inbox')}
        else move(task.route==='admin'?'admin':'team');
      }});
      if(pending.length&&!boss)body.append(node('p','Cambia a Administrador para decidir sobre tus solicitudes.'));
      body.append(action('Reiniciar práctica',()=>{role='seller';model=createPracticeInbox();events=[];teamPosts=[];move('home')}));return;
    }
    body.append(action('Volver a Inicio',()=>move('home')));
    if(view==='admin'){
      body.append(node('h2','Solicitudes de chat'));
      if(!pending.length)body.append(node('p','Sin solicitudes pendientes.'));
      for(const item of pending){const line=node('article');line.append(node('h3',item.label));
        for(const [label,next] of [['Aprobar','assigned'],['Rechazar','rejected']])line.append(action(label,()=>{change(item,next);paint()}));body.append(line);}
    }else if(view==='team'){
      body.append(node('h2','Chat del equipo · Demo'));for(const text of teamPosts)body.append(node('p',text));
      const form=node('form'),input=node('input');input.required=true;input.maxLength=1000;input.setAttribute('aria-label','Mensaje de práctica');
      form.onsubmit=e=>{e.preventDefault();if(input.value.trim()){teamPosts.push(input.value.trim());event('Publicaste en el equipo de práctica');paint()}};
      form.append(input,node('button','Enviar en la demo'));body.append(form);
    }
  }
  dialog.onclose=()=>{dialog.classList.remove('with-inbox');dialog.replaceChildren();onClose?.()};paint();dialog.showModal();
}
