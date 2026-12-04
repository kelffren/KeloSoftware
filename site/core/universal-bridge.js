// Real telemetry only; unavailable is not a simulated reading.
export function mountUniversalBridge(parent,{remote,practicing}){
  const section=document.createElement('section');section.style.cssText='margin-top:16px;border:1px solid #d6dedb;padding:12px;border-radius:12px';
  const h=document.createElement('h3');h.textContent='KELO Universal Bridge';section.append(h);
  const p=document.createElement('p');
  const report=remote?.bridge?.available&&remote?.online?remote.bridge.report:null;
  if(practicing){p.textContent='Modo práctica: no se consulta tu computadora.';section.append(p);}
  else if(report&&report.version===1){
    p.textContent='Diagnóstico autorizado · '+new Date(report.at).toLocaleTimeString();section.append(p);
    const dl=document.createElement('dl');
    for(const [label,value] of [
      ['Procesadores lógicos',String(report.cpuCount)],
      ['RAM libre / total',(report.ramFreeMiB/1024).toFixed(1)+' / '+(report.ramTotalMiB/1024).toFixed(1)+' GiB'],
      ['Disco del sistema libre / total',(report.diskFreeMiB/1024).toFixed(1)+' / '+(report.diskTotalMiB/1024).toFixed(1)+' GiB'],
      ['Tiempo encendida',(report.uptimeSeconds/3600).toFixed(1)+' h']
    ]){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;dl.append(dt,dd);}
    section.append(dl);
  }else{p.textContent='Diagnóstico no disponible. Activa el permiso de diagnóstico en el agente de la PC.';section.append(p);}
  const links=document.createElement('div');links.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
  for(const [label,path] of [['Escritorio','remote/'],['Archivos','transfer/'],['IA local en navegador','ai/']]){
    const a=document.createElement('a');a.textContent=label;a.href=new URL(path,location.href).href;if(practicing){a.removeAttribute('href');a.setAttribute('aria-disabled','true');}links.append(a);
  }
  section.append(links);
  const note=document.createElement('small');note.textContent='Las funciones de IA, escritorio y archivos conservan sus propios permisos. Este panel no ejecuta instrucciones de terminal.';section.append(note);parent.append(section);
}
