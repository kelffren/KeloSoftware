// Keep lightweight page placeholders in the scroll range. Only nearby pages own message nodes.
export function virtualThread(host) {
  let observer, scope, previous = [], pages = [];
  function bubble(message) {
    const node=document.createElement('div'), time=document.createElement('small');
    node.className='bubble '+message.direction;
    node.textContent=message.body;
    const ts=Number(message.ts);
    const d=new Date(ts>1e12?ts:ts*1000),hora=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
    time.textContent=d.toDateString()===new Date().toDateString()?hora:d.toLocaleDateString([],{day:'numeric',month:'short'})+' · '+hora;
    node.append(time);
    return node;
  }
  function mount(page) {
    if (page.el.childElementCount) return;
    page.el.style.height='auto';
    page.el.replaceChildren(...page.rows.map(bubble));
  }
  function release(page) {
    if (!page.el.childElementCount) return;
    const height=page.el.getBoundingClientRect().height;
    if (!height) return;
    page.el.style.height=height+'px';
    page.el.replaceChildren();
  }
  return (id,rows,empty) => {
    if (scope===id && rows.length && previous.length===rows.length && rows.every((r,i)=>r===previous[i])) return;
    const follow=scope!==id || host.scrollHeight-host.scrollTop-host.clientHeight<80;
    const top=host.scrollTop;
    observer?.disconnect();
    const oldPages=scope===id?pages:[];
    previous=rows;scope=id;pages=[];
    host.replaceChildren();
    if (!rows.length) {host.textContent=empty;return;}
    const byElement=new Map();
    if ('IntersectionObserver' in window) observer=new IntersectionObserver(entries=>{
      for (const entry of entries) {
        const page=byElement.get(entry.target);
        if (page && page.el.isConnected) (entry.isIntersecting?mount:release)(page);
      }
    },{root:host,rootMargin:'500px 0px'});
    const fragment=document.createDocumentFragment();
    for(let start=0;start<rows.length;start+=20) {
      const block=rows.slice(start,start+20), old=oldPages[pages.length];
      const reuse=old && old.rows.length===block.length && block.every((r,i)=>r===old.rows[i]);
      const page=reuse?old:{rows:block,el:document.createElement('div')};
      if (!reuse) {
        page.el.style.cssText='display:flex;flex:0 0 auto;flex-direction:column;gap:10px;height:'+block.length*68+'px';
      }
      pages.push(page);byElement.set(page.el,page);fragment.append(page.el);
      if (!observer || start+20>=rows.length) mount(page);
      observer?.observe(page.el);
    }
    host.append(fragment);
    host.scrollTop=follow?host.scrollHeight:top;
  };
}
