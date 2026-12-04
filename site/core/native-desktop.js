// User-configured HTTPS handoff; MeshCentral remains the authorization boundary.
const KEY='kelo.native-desktop.v1';
export function nativeDesktopURL(value,device=''){
  const url=new URL(String(value).trim());
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw new Error('Introduce la dirección HTTPS del servidor, sin ruta ni credenciales.');
  const name=String(device).trim();
  if(name.length>128||/[\x00-\x1f\x7f]/.test(name))throw new Error('Nombre de equipo no válido.');
  if(name){url.searchParams.set('gotodevicename',name);url.searchParams.set('viewmode','11');}
  return url.href;
}
export function mountNativeDesktop(parent,{isAdmin,practicing}){
  if(!isAdmin()||practicing)return;
  const details=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent='Agente nativo · MeshCentral';details.append(summary);
  const note=document.createElement('p');note.textContent='El agente nativo no necesita Chrome abierto en la PC. Primero vincula tu servidor privado; su portal autentica y autoriza cada sesión. KELO no guarda sus credenciales.';
  const setup=document.createElement('a');setup.href='https://docs.meshcentral.com/install/windows/';setup.target='_blank';setup.rel='noopener noreferrer';setup.textContent='Preparar servidor privado Windows (guía oficial)';
  const direct=document.createElement('a');direct.href=new URL('../native-desktop/KELO-Crear-Servidor.cmd',import.meta.url).href;direct.download='KELO-Crear-Servidor.cmd';direct.textContent='Descargar instalador del servidor Windows';direct.className='primary';direct.style.cssText='display:flex;align-items:center;justify-content:center;min-height:52px;margin-top:8px;border-radius:12px;text-align:center;text-decoration:none;font-weight:700';
  const instructions=document.createElement('p');instructions.textContent='Si ya tienes el servidor: descarga el paquete, extrae y abre KELO-Instalar.cmd. Detecta el agente, corrige la conexión local y comprueba que esté conectado. Acepta el permiso de Windows si lo solicita. Para una instalación nueva, crea primero el servidor y descarga su agente desde Agregar Agente.';
  const installer=document.createElement('a');installer.href=new URL('../native-desktop/KELO-Instalador-Local.zip',import.meta.url).href;installer.download='KELO-Instalador-Local.zip';installer.textContent='Descargar · Instalar o reparar agente Windows';installer.className='primary';installer.style.cssText=direct.style.cssText;
  const download=document.createElement('a');download.href=new URL('../native-desktop/KELO-Native-Server.zip',import.meta.url).href;download.download='KELO-Native-Server.zip';download.textContent='Descargar lanzador de servidor local Windows (ZIP)';
  const enroll=document.createElement('p');enroll.textContent='El instalador MeshAgent se obtiene en Añadir agente, dentro de tu servidor autenticado. No uses el EXE de Acceso Remote para este modo.';
  const form=document.createElement('form');
  const address=document.createElement('input');address.type='url';address.placeholder='https://servidor-privado.example';address.setAttribute('aria-label','Servidor privado HTTPS');address.required=true;
  const name=document.createElement('input');name.placeholder='Nombre de mi computadora (opcional)';name.setAttribute('aria-label','Nombre del equipo');name.maxLength=128;
  const save=document.createElement('button');save.type='submit';save.textContent='Guardar conexión';
  const clear=document.createElement('button');clear.type='button';clear.textContent='Desvincular acceso directo';
  const launch=document.createElement('button');launch.type='button';launch.textContent='Controlar PC sin navegador abierto';launch.className='primary';launch.style.cssText='width:100%;margin-top:8px;min-height:52px';
  const status=document.createElement('p');status.setAttribute('role','status');
  let configured=null;
  try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved){nativeDesktopURL(saved.address,saved.name);configured=saved;address.value=saved.address;name.value=saved.name||'';}}catch{}
  launch.disabled=!configured;details.open=!configured;
  form.addEventListener('submit',event=>{event.preventDefault();if(!isAdmin()||practicing)return;try{nativeDesktopURL(address.value,name.value);configured={address:address.value.trim(),name:name.value.trim()};localStorage.setItem(KEY,JSON.stringify(configured));launch.disabled=false;status.textContent='Dirección guardada. La conexión y permisos se verifican en MeshCentral.';details.open=false;}catch(e){status.textContent=e.message;}});
  clear.onclick=()=>{if(!isAdmin()||practicing)return;try{localStorage.removeItem(KEY);}catch{}configured=null;address.value='';name.value='';launch.disabled=true;status.textContent='Acceso directo eliminado. Revoca los permisos también en MeshCentral.';};
  launch.onclick=()=>{if(!isAdmin()||practicing||!configured)return;try{location.assign(nativeDesktopURL(configured.address,configured.name));}catch(e){status.textContent=e.message;}};
  form.append(address,name,save,clear);details.append(note,direct,download,document.createElement('br'),setup,enroll,form);parent.append(installer,instructions,launch,details,status);
}
