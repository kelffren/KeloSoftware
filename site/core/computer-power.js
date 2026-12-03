import {node} from './community-home.js';

// Interface only. No power command or credentials are sent by this module.
export function mountComputerPower(root,{isAdmin=()=>false,demo=false}={}) {
  let practicing=demo,awake=false,stopped=false,confirming=false;
  function paint() {
    root.replaceChildren();
    root.hidden=!isAdmin();
    if(root.hidden)return;
    const card=node('section');card.className='computer-power';
    card.setAttribute('aria-label','Control de mi computadora');
    const header=node('div');header.className='computer-power-header';
    const title=node('div');
    title.append(node('small','ADMINISTRACIÓN / EQUIPO'),node('h2','Mi computadora'));
    const badge=node('span',practicing?'DEMO · Sin acciones reales':'Pendiente de conexión');
    badge.className='computer-power-badge';header.append(title,badge);
    const state=node('p',practicing?(awake?'Encendida · Simulación':stopped?'Apagada · Simulación':'En suspensión · Simulación'):'Estado del equipo: sin verificar');
    state.className='computer-power-state';state.setAttribute('role','status');
    const description=node('p',practicing?'Prueba los botones. Esta demo no enciende ni apaga tu computadora.':'Conecta tu computadora para controlarla desde este panel.');
    const controls=node('div');controls.className='computer-power-actions';
    function button(label,run,className='') {
      const el=node('button',label);el.type='button';el.className=className;
      el.onclick=()=>{if(!isAdmin())return paint();run()};return el;
    }
    const wake=button('Encender',()=>{if(!practicing)return;awake=true;confirming=false;paint()},'primary');
    const shutdown=button('Apagar',()=>{if(!practicing||!awake)return;confirming=true;paint();root.querySelector('[data-cancel-power]')?.focus()},'computer-power-off');
    wake.disabled=!practicing||awake||confirming;
    shutdown.disabled=!practicing||!awake||confirming;
    controls.append(wake,shutdown);
    card.append(header,state,description,controls);
    if(confirming) {
      const confirmation=node('div');confirmation.className='computer-power-confirm';
      confirmation.setAttribute('role','group');confirmation.setAttribute('aria-label','Confirmar apagado de práctica');
      confirmation.append(node('strong','¿Apagar la computadora de prueba?'),node('p','En el uso real, guarda tu trabajo antes de apagar. Aquí solo cambia la simulación.'));
      const cancel=button('Cancelar',()=>{confirming=false;paint();root.querySelector('.computer-power-off')?.focus()});
      cancel.dataset.cancelPower='';
      confirmation.append(cancel,button('Confirmar apagado de prueba',()=>{awake=false;stopped=true;confirming=false;paint();root.querySelector('.primary')?.focus()},'computer-power-off'));
      card.append(confirmation);
    }
    const help=node('details'),summary=node('summary','Qué falta para conectarla');
    help.append(summary,node('p','Para apagar: conectar un servicio autorizado en tu computadora. Para encender: un dispositivo encendido dentro de tu red debe enviar la señal de activación.'));
    help.append(node('p','La primera prueba será desde suspensión. Encender desde un apagado completo depende de la compatibilidad del equipo y aún no está comprobado.'));
    card.append(help);
    if(!demo)card.append(button(practicing?'Salir de la demo':'Probar botones en demo',()=>{practicing=!practicing;awake=false;stopped=false;confirming=false;paint();root.querySelector('button:not(:disabled)')?.focus()},'computer-power-demo'));
    root.append(card);
  }
  paint();
  return {reset(){practicing=demo;awake=false;stopped=false;confirming=false;paint()}};
}
