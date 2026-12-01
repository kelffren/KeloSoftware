import {action,drawHome,homeAction,node} from './community-home.js';
import {createPracticeInbox,renderPracticeInbox} from './practice-inbox.js';

export function startPractice(dialog,onClose,initial='home'){
  let role='seller',view=initial,model=createPracticeInbox(),events=[],teamPosts=[],socialTab='General',joined=false,reactions=new Set();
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
      const panel=node('section');panel.className='kelo-community';
      const make=(tag,cls,text)=>{const el=node(tag,text);el.className=cls;return el};
      panel.append(node('h2','KELO Community'),node('small','DEMO · 4 compañeros conectados'));
      const salon=action('',()=>{joined=!joined;paint()});salon.className='salon';
      const info=make('span','salon-info');info.append(node('strong',joined?'Estás en el salón':'El salón'),node('small',joined?'5 participantes · práctica':'4 compañeros conversando · práctica'));
      const avatars=make('span','avatars');for(const name of ['Carlos','Laura','Miguel','Ana',...(joined?['Tú']:[])]){const avatar=make('span','avatar',name[0]);avatar.title=name;avatars.append(avatar)}
      info.append(avatars);salon.append(info,make('span','salon-state',joined?'🎧 Salir de práctica':'🎧 Sala activa'));panel.append(salon);
      const tabs=make('nav','tabs');for(const label of ['General','Clanes','Privados']){const btn=action(label,()=>{socialTab=label;paint()});btn.setAttribute('aria-pressed',String(socialTab===label));tabs.append(btn)}panel.append(tabs);
      const feed=make('div','social-feed');feed.setAttribute('aria-live','polite');
      function message(name,text,time){const row=make('article','social-message'),content=node('div');row.append(make('span','avatar',name[0]),content);content.append(node('strong',name),node('small',time),make('p','bubble',text));return {row,content}}
      if(socialTab==='General'){
        feed.append(node('small','Hoy · Nuestra comunidad'));
        const first=message('Carlos','¡Buenos días, equipo! Acabo de cerrar mi primera venta del día 🔥','9:41');const bar=make('div','tabs');
        for(const [emoji,count] of [['🔥',8],['👏',5],['❤️',3]]){const btn=action(emoji+' '+(count+Number(reactions.has(emoji))),()=>{reactions.has(emoji)?reactions.delete(emoji):reactions.add(emoji);paint()});btn.className='reaction';btn.setAttribute('aria-pressed',String(reactions.has(emoji)));bar.append(btn)}first.content.append(bar);feed.append(first.row);
        const achievement=make('article','social-event');achievement.append(node('strong','🏆 ¡Nuevo logro colectivo!'),node('small','El equipo ha completado 100 ventas · práctica'));feed.append(achievement,message('Laura','Si alguien necesita ayuda para cerrar una venta, estoy disponible.','Mentora · 9:43').row);
        const welcome=make('article','social-event');welcome.append(node('strong','👋 Miguel se ha unido al equipo.'),action('Darle la bienvenida',()=>{teamPosts.push({tab:'General',text:'¡Bienvenido, Miguel!'});paint()}));feed.append(welcome);
      }else feed.append(node('small',socialTab==='Clanes'?'Clan Diamante · conversación de práctica':'Conversación privada de práctica'));
      for(const post of teamPosts.filter(p=>p.tab===socialTab))feed.append(message('Tú',post.text,'Ahora').row);
      panel.append(feed);
      const form=make('form','compose'),input=node('input');input.required=true;input.maxLength=1000;input.placeholder='Escribe un mensaje...';input.setAttribute('aria-label','Mensaje de práctica');
      form.onsubmit=e=>{e.preventDefault();if(input.value.trim()){teamPosts.push({tab:socialTab,text:input.value.trim()});event('Publicaste en el equipo de práctica');paint()}};
      form.append(input,node('button','Enviar'));panel.append(form);body.append(panel);

    }
  }
  dialog.onclose=()=>{dialog.classList.remove('with-inbox');dialog.replaceChildren();onClose?.()};paint();dialog.showModal();
}
