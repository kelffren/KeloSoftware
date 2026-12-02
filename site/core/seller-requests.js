import {base} from './seller-config.js';
import {request} from './api-client.js';
import {subscribeRequests} from './request-events.js';
export function mountRequests(panel,{ensure,headers,reload,active}) {
  const section = document.createElement('section');
  section.innerHTML = '<h2>Solicitudes de vendedores</h2><button type="button">Copiar enlace de registro</button><p role="status"></p><strong></strong><div></div><h3>Historial de solicitudes procesadas</h3><div></div>';
  panel.append(section);
  const [pending,history] = section.querySelectorAll('div');
  const notice = section.querySelector('p');
  const counter = section.querySelector('strong');
  const link = new URL('./registro/',location.href).href;
  section.querySelector('button').onclick = async () => {
    try { await navigator.clipboard.writeText(link); notice.textContent = 'Enlace copiado'; }
    catch { notice.textContent = link; }
  };
  let busy = false, lastToken, unsubscribe;
  async function refresh() {
    if (busy || !active() || document.hidden) return;
    busy = true;
    try {
      await ensure();
      const token = headers().Authorization.slice(7);
      if(token !== lastToken){unsubscribe?.();lastToken=token;unsubscribe=subscribeRequests(token,refresh)}
      const rows = [];
      for (let offset=0; ;offset+=100) {
        const page = await request(base+'/rest/v1/kelo_seller_requests?select=user_id,email,status,created_at&order=created_at.desc,user_id&limit=100&offset='+offset,{headers:headers(),cache:'no-store'});
        rows.push(...page);
        if (page.length < 100) break;
      }
      if (!active()) return;
      pending.replaceChildren(); history.replaceChildren();
      counter.textContent = 'Pendientes · '+rows.filter(r=>r.status==='pending').length;
      for (const r of rows) {
        const row = document.createElement('p');
        const states = {pending:'Pendiente',approved:'Aprobada',rejected:'Rechazada'};
        row.textContent = [r.email,new Date(r.created_at).toLocaleString(),states[r.status]].join(' · ')+' ';
        (r.status==='pending' ? pending : history).append(row);
        if (r.status!=='pending') continue;
        for (const [decision,label] of [['approved','Aprobar'],['rejected','Rechazar']]) {
          const b = document.createElement('button'); b.type='button'; b.textContent=label; row.append(b);
          b.onclick = async () => {
            for (const button of row.querySelectorAll('button')) button.disabled=true;
            try {
              await ensure();
              await request(base+'/rest/v1/rpc/kelo_decide_seller',{method:'POST',headers:headers(),body:JSON.stringify({candidate:r.user_id,decision})});
              notice.textContent = 'Solicitud '+states[decision].toLowerCase();
              await reload();
            } catch(e) { notice.textContent=e.message; }
            finally { await refresh(); }
          };
        }
      }
    } catch(e) { notice.textContent=e.message; } finally { busy=false; }
  }
  setInterval(()=>{if(section.getClientRects().length) refresh()},15000);
  return {refresh,reset(){unsubscribe?.();lastToken=null;pending.replaceChildren();history.replaceChildren();notice.textContent='';counter.textContent=''}};

}
