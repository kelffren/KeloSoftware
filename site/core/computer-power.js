import {node} from './community-home.js';

export function mountComputerPower(root,{isAdmin=()=>false,demo=false,readState,sendCommand,redeemPairing}={}) {
  let practicing=demo,awake=false,stopped=false,confirming=false;
  let remote=null,busy=false,message='',epoch=0,pairingOpen=false;
  async function refresh(){
    if(!isAdmin()||practicing||busy||pairingOpen||!readState)return;
    const current=epoch;
    try{const value=await readState();if(current!==epoch||!isAdmin()||pairingOpen)return;remote=value;message=''}
    catch{if(current!==epoch||pairingOpen)return;remote=null;message='No se pudo consultar la conexión. Vuelve a actualizar.'}
    paint();
  }
  async function command(action){
    if(!isAdmin()||practicing||busy||!sendCommand||!remote?.online)return;
    const current=epoch;busy=true;confirming=false;message='Enviando orden…';paint();
    try{const result=await sendCommand({id:crypto.randomUUID(),action,confirmed:action==='shutdown'});if(current!==epoch)return;remote={...remote,lastCommand:result};message='Orden enviada. Esperando respuesta del equipo.'}
    catch(error){if(current!==epoch)return;message=error.message||'No se pudo confirmar la orden. Actualiza antes de repetirla.'}
    finally{if(current===epoch){busy=false;paint()}}
  }
  function paint() {
    pairingOpen=false;
    root.replaceChildren();
    root.hidden=!isAdmin();
    if(root.hidden)return;
    const card=node('section');card.className='computer-power';
    card.setAttribute('aria-label','Control de mi computadora');
    const header=node('div');header.className='computer-power-header';
    const title=node('div');
    title.append(node('small','ADMINISTRACIÓN / EQUIPO'),node('h2','Mi computadora'));
    const badge=node('span',practicing?'DEMO · Sin acciones reales':remote?.online?'Conectada':remote?.configured?'Sin conexión':'Pendiente de conexión');
    badge.className='computer-power-badge';header.append(title,badge);
    const state=node('p',practicing?(awake?'Encendida · Simulación':stopped?'Apagada · Simulación':'En suspensión · Simulación'):remote?.online?'Tu computadora está encendida y conectada.':remote?.lastSeen?'Última conexión: '+new Date(remote.lastSeen).toLocaleString():'Estado del equipo: sin verificar');
    state.className='computer-power-state';state.setAttribute('role','status');
    const description=node('p',practicing?'Prueba los botones. Esta demo no enciende ni apaga tu computadora.':remote?.configured?'Puedes apagarla cuando esté conectada. El encendido está pendiente de configurar en tu red.':'Conecta tu computadora para controlarla desde este panel.');
    const controls=node('div');controls.className='computer-power-actions';
    function button(label,run,className='') {
      const el=node('button',label);el.type='button';el.className=className;
      el.onclick=()=>{if(!isAdmin())return paint();run()};return el;
    }
    const wake=button('Encender',()=>{if(!practicing)return;awake=true;confirming=false;paint()},'primary');
    const shutdown=button('Apagar',()=>{if(practicing?!awake:!remote?.online)return;confirming=true;paint();root.querySelector('[data-cancel-power]')?.focus()},'computer-power-off');
    wake.disabled=!practicing||awake||confirming;
    shutdown.disabled=(practicing?!awake:!remote?.online)||confirming||busy||(!practicing&&remote?.lastCommand&&Date.now()-remote.lastCommand.createdAt<30000);
    controls.append(wake,shutdown);
    card.append(header,state,description,controls);
    const remoteEntry=button('KELO Remote',()=>{
      const panel=node('section');
      panel.setAttribute('role','region');
      panel.setAttribute('aria-label','Vincular computadora');
      panel.append(node('h3','KELO Remote'));
      const close=button('Cerrar',()=>{paint();root.querySelector('[data-remote-entry]')?.focus()});
      if(practicing){
        panel.append(node('p','DEMO: aquí puedes practicar. No se conecta ningún equipo real.'),close);
      }else if(!redeemPairing||!remote?.configured){
        panel.append(node('p','Primero configura el agente Windows y actualiza la conexión.'),close);
      }else{
        panel.append(node('p','Genera un código temporal en tu computadora con computer-pair.ps1. Caduca en dos minutos. No lo compartas.'));
        const form=node('form');
        const label=node('label','Código de vinculación');
        const input=node('input');
        input.type='password';input.required=true;input.autocomplete='off';input.spellcheck=false;input.maxLength=97;
        input.placeholder='Código temporal de tu PC';label.append(input);
        const submit=node('button','Vincular computadora');submit.type='submit';
        const notice=node('p');notice.setAttribute('role','status');
        form.append(label,submit,notice);
        form.onsubmit=async event=>{
          event.preventDefault();
          if(!isAdmin()||practicing||submit.disabled||!panel.isConnected)return;
          const match=/^([a-f0-9]{32})\.([a-f0-9]{64})$/i.exec(input.value.trim());
          if(!match){notice.textContent='El formato del código no es válido.';return}
          input.value='';submit.disabled=true;
          notice.textContent='Verificando código…';
          const current=epoch;
          try{
            const result=await redeemPairing({id:match[1].toLowerCase(),secret:match[2].toLowerCase()});
            if(current!==epoch||!isAdmin()||!panel.isConnected)return;
            if(result?.verified!==true||typeof result.deviceId!=='string')throw Error('No se pudo verificar el equipo.');
            notice.textContent='Código verificado. La pantalla remota aún no está disponible.';
          }catch{
            if(current===epoch&&panel.isConnected){notice.textContent='No se pudo verificar el código. Genera otro en la PC.';submit.disabled=false}
          }
        };
        panel.append(form,close);
      }
      pairingOpen=true;
      card.append(panel);remoteEntry.disabled=true;close.focus();
    });
    remoteEntry.dataset.remoteEntry='';
    controls.append(remoteEntry);

    if(!practicing){
      if(readState)controls.append(button('Actualizar conexión',refresh));
      if(sendCommand){const check=button('Probar conexión',()=>command('check'));check.disabled=!remote?.online||busy||confirming;controls.append(check)}
      const last=remote?.lastCommand;
      const statuses={pending:'Orden pendiente de recepción.',delivered:'Orden entregada. Esperando confirmación; no la repitas.',accepted:last?.action==='check'?'Conexión comprobada: el equipo respondió.':'Windows aceptó la orden de apagado. Las aplicaciones con trabajo sin guardar pueden impedirlo.',failed:'El equipo no pudo ejecutar la orden.',expired:'La orden caducó sin ejecutarse.'};
      const notice=node('p',message||statuses[last?.status]||'');notice.setAttribute('role','status');card.append(notice);
    }
    if(confirming) {
      const confirmation=node('div');confirmation.className='computer-power-confirm';
      confirmation.setAttribute('role','group');confirmation.setAttribute('aria-label',practicing?'Confirmar apagado de práctica':'Confirmar apagado real');
      confirmation.append(node('strong',practicing?'¿Apagar la computadora de prueba?':'¿Apagar tu computadora ahora?'),node('p',practicing?'En el uso real, guarda tu trabajo antes de apagar. Aquí solo cambia la simulación.':'Guarda tu trabajo. Se cerrará esta sesión de Windows. Aún no podrás encenderla desde esta aplicación: necesitarás su botón físico.'));
      const cancel=button('Cancelar',()=>{confirming=false;paint();root.querySelector('.computer-power-off')?.focus()});
      cancel.dataset.cancelPower='';
      confirmation.append(cancel,button(practicing?'Confirmar apagado de prueba':'Sí, apagar mi computadora',()=>{if(!practicing)return command('shutdown');awake=false;stopped=true;confirming=false;paint();root.querySelector('.primary')?.focus()},'computer-power-off'));
      card.append(confirmation);
    }
    const help=node('details'),summary=node('summary','Cómo funciona la conexión');
    help.append(summary,node('p','Para apagar: conectar un servicio autorizado en tu computadora. Para encender: un dispositivo encendido dentro de tu red debe enviar la señal de activación.'));
    help.append(node('p','La primera prueba será desde suspensión. Encender desde un apagado completo depende de la compatibilidad del equipo y aún no está comprobado.'));
    card.append(help);
    if(!demo)card.append(button(practicing?'Salir de la demo':'Probar botones en demo',()=>{epoch++;busy=false;message='';practicing=!practicing;awake=false;stopped=false;confirming=false;paint();if(!practicing)refresh();root.querySelector('button:not(:disabled)')?.focus()},'computer-power-demo'));
    root.append(card);
  }
  paint();
  if(readState)setInterval(()=>{if(!document.hidden&&root.getClientRects().length&&!confirming)refresh()},10000);
  return {reset(){epoch++;remote=null;busy=false;message='';practicing=demo;awake=false;stopped=false;confirming=false;paint();refresh()}};
}
