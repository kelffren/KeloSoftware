import {mountComputerPower} from './computer-power.js';
import {sellers,submitRequest,decide} from './practice-requests.js';
import {action,drawHome,homeAction,node} from './community-home.js';
import {createPracticeInbox,renderPracticeInbox} from './practice-inbox.js';

export function startPractice(dialog,onClose,initial='home'){
  let role='seller',view=initial,model=createPracticeInbox(),events=[],teamPosts=[];
  const event=text=>events.unshift({text,at:new Date().toISOString()});
  function change(c){if(submitRequest(c,model.seller))event('Solicitud enviada para '+c.label)}
  function reviewRequest(c,who,refresh){
    const box=node('section');box.className='decision-box';
    box.append(node('p',c.label+' · Solicitud de '+who));
    function finish(type,detail){
      if(role==='admin'&&decide(model,c,who,type,detail)){
        event('Decisión registrada para '+c.label);refresh();
      }
    }
    box.append(action('Aprobar',()=>finish('assigned')));
    const form=node('form'),choice=node('select'),values=node('div'),confirm=node('button','Confirmar decisión');
    choice.setAttribute('aria-label','Decisión sobre '+c.label);choice.required=true;
    for(const [value,label] of [['','Otra decisión…'],['elsewhere','Asignar a otro vendedor'],['unqualified','El vendedor no cumple un requisito'],['closed','El comprador no califica']]){
      const opt=node('option',label);opt.value=value;choice.append(opt);
    }
    function fields(){
      values.replaceChildren();confirm.hidden=!choice.value;
      if(choice.value==='elsewhere'){
        const recipient=node('select');recipient.setAttribute('aria-label','Vendedor destinatario');recipient.required=true;
        for(const name of sellers.filter(s=>s!==who&&!c.denied[s]))recipient.append(new Option(name,name));
        values.append(recipient);confirm.disabled=!recipient.options.length;
      }else{confirm.disabled=false;
        if(choice.value==='unqualified'){
          const reason=node('input');reason.placeholder='Ej. disponibilidad para entrega hoy';reason.setAttribute('aria-label','Requisito de la oferta');reason.required=true;reason.maxLength=160;
          reason.oninput=()=>reason.setCustomValidity('');values.append(reason);
        }
      }
    }
    choice.onchange=fields;fields();
    form.onsubmit=e=>{e.preventDefault();const detail=values.firstElementChild;
      if(detail && !detail.value.trim()){detail.setCustomValidity('Indica el requisito de esta oferta.');detail.reportValidity();return}
      finish(choice.value,detail?.value||'');
    };
    form.append(choice,values,confirm);box.append(form);return box;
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
    if(role==='seller'){
      const person=node('select');person.setAttribute('aria-label','Vendedor de la demo');
      for(const s of sellers)person.append(new Option(s,s,false,s===model.seller));
      person.onchange=()=>{model.seller=person.value;model.mobile='queue';for(const c of model.chats)c.draft='';move(view==='notices'?'home':view)};
      const unread=model.notices.filter(n=>n.to===model.seller&&!n.read).length;
      roles.append(person,action('Avisos ('+unread+')',()=>{
        for(const n of model.notices)if(n.to===model.seller)n.read=true;
        move('notices');
      }));
    }
    const body=node('div');dialog.replaceChildren(bar,roles,body);
    if(role==='admin'&&['home','admin'].includes(view)){const power=node('div');body.append(power);mountComputerPower(power,{isAdmin:()=>role==='admin',demo:true})}
    if(view==='notices'){
      body.append(node('h2','Mis avisos'),action('Volver a la bandeja',()=>move('inbox')));
      const mine=model.notices.filter(n=>n.to===model.seller);
      if(!mine.length)body.append(node('p','Aún no tienes avisos.'));
      for(const n of mine){
        const item=node('article');item.className='decision-box';item.append(node('h3','Comprador '+n.chat),node('p',n.text),
          action('Abrir ficha',()=>{model.active=n.chat;model.mobile='thread';move('inbox')}));body.append(item);
      }
      return;
    }
    if(view==='inbox'){
      const top=node('div');top.className='inbox-title';top.append(node('h1','Conversaciones'),action('Volver a Inicio',()=>move('home')));body.append(top);
      renderPracticeInbox(body,model,{role,change,record:event,reviewRequest});return;
    }
    const c=model.chats[model.active-1],pending=model.chats.flatMap(chat=>chat.pending.map(who=>({chat,who})));
    if(view==='home'){
      const boss=role==='admin',data={team:['Ana · Demo','Luis · Demo'],activity:events,requests:pending.length,
        candidate:!['available','pending','assigned'].includes(c.stage)?null:{label:c.label,mine:c.stage==='assigned'&&!boss,requested:c.stage==='pending'}};
      const task=homeAction(data,boss);
      body.append(action('Abrir bandeja de chats',()=>move('inbox')));
      const home=node('div');body.append(home);
      drawHome(home,{...data,...task},{team:()=>move('team'),primary:()=>{
        if(task.route==='claim'){change(c,'pending');paint()}
        else if(task.route==='open'){model.mobile='thread';move('inbox')}
        else move(task.route==='admin'?'admin':'team');
      }});
      if(pending.some(p=>p.who===model.seller)&&!boss)body.append(node('p','Cambia a Administrador para decidir sobre tus solicitudes.'));
      body.append(action('Reiniciar práctica',()=>{role='seller';model=createPracticeInbox();events=[];teamPosts=[];move('home')}));return;
    }
    body.append(action('Volver a Inicio',()=>move('home')));
    if(view==='admin'){
      body.append(node('h2','Solicitudes de chat'));
      if(!pending.length)body.append(node('p','Sin solicitudes pendientes.'));
      for(const {chat,who} of pending)body.append(reviewRequest(chat,who,paint));
    }else if(view==='team'){
      body.append(node('h2','Chat del equipo · Demo'));for(const text of teamPosts)body.append(node('p',text));
      const form=node('form'),input=node('input');input.required=true;input.maxLength=1000;input.setAttribute('aria-label','Mensaje de práctica');
      form.onsubmit=e=>{e.preventDefault();if(input.value.trim()){teamPosts.push(input.value.trim());event('Publicaste en el equipo de práctica');paint()}};
      form.append(input,node('button','Enviar en la demo'));body.append(form);
    }
  }
  dialog.onclose=()=>{dialog.classList.remove('with-inbox');dialog.replaceChildren();onClose?.()};paint();dialog.showModal();
}
