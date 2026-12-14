
# Revisión automática de maquetación: scroll horizontal, elementos fuera de pantalla, recortados o solapados.
import asyncio, sys, os, json, time
from playwright.async_api import async_playwright
BASE=sys.argv[1].rstrip('/')+'/'; PAGES=json.load(open(sys.argv[2])); OUT=sys.argv[3]
WIDTHS=[int(x) for x in (sys.argv[4] if len(sys.argv)>4 else '360,390,768,1280').split(',')]
JS=r'''()=>{
 const vw=document.documentElement.clientWidth, out={hscroll:Math.max(0,document.documentElement.scrollWidth-vw), offscreen:[], clipped:[], overlap:[]};
 const sel=e=>{let s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;else if(e.classList.length)s+='.'+[...e.classList].slice(0,2).join('.');const t=(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,30);return s+(t?' «'+t+'»':'')};
 const vis=e=>{const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none'||+cs.opacity===0)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
 const scrollParent=e=>{for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const cs=getComputedStyle(p);if(/(auto|scroll|hidden|clip)/.test(cs.overflowX))return p}return null};
 const all=[...document.body.querySelectorAll('*')].filter(e=>!['SCRIPT','STYLE','svg','path','g','circle','rect','line','polyline','polygon','defs','use','BR','OPTION'].includes(e.tagName));
 for(const e of all){ if(!vis(e)) continue; const r=e.getBoundingClientRect(); const cs=getComputedStyle(e);
   if(cs.position==='fixed'&&(r.right<=0||r.left>=vw)) continue;
   if((r.right>vw+2||r.left<-2)&&!scrollParent(e)&&e.children.length===0&&(e.innerText||'').trim()) out.offscreen.push(sel(e)+' ['+Math.round(r.left)+'..'+Math.round(r.right)+']');
   if(e.children.length===0&&(e.innerText||'').trim().length>2&&/(hidden|clip)/.test(cs.overflow)&&cs.textOverflow!=='ellipsis'&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+4)&&!/^-?webkit-box/.test(cs.display)) out.clipped.push(sel(e));
 }
 const ctl=[...document.querySelectorAll('button,a[href],input,select,textarea,[role=button]')].filter(vis).map(e=>[e,e.getBoundingClientRect()]).filter(([e,r])=>r.bottom>0&&r.top<innerHeight*3);
 for(let i=0;i<ctl.length&&out.overlap.length<15;i++)for(let j=i+1;j<ctl.length;j++){const[a,ra]=ctl[i],[b,rb]=ctl[j];if(a.contains(b)||b.contains(a))continue;const ix=Math.min(ra.right,rb.right)-Math.max(ra.left,rb.left),iy=Math.min(ra.bottom,rb.bottom)-Math.max(ra.top,rb.top);if(ix>4&&iy>4&&ix*iy>0.25*Math.min(ra.width*ra.height,rb.width*rb.height)){out.overlap.push(sel(a)+' ⟷ '+sel(b));}}
 out.offscreen=out.offscreen.slice(0,12); out.clipped=out.clipped.slice(0,12); return out}'''
async def main():
    res=[]
    async with async_playwright() as pw:
        br=await pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
        for w in WIDTHS:
            mob=w<700
            ctx=await br.new_context(viewport={'width':w,'height':800 if not mob else 780},is_mobile=mob,has_touch=mob,service_workers='block',permissions=['camera','microphone'])
            sem=asyncio.Semaphore(4)
            async def one(pth):
                async with sem:
                    p=await ctx.new_page()
                    try:
                        await p.goto(BASE+pth+('&' if '?' in pth else '?')+'cb=%d'%time.time(),wait_until='load',timeout=30000); await p.wait_for_timeout(1800)
                        r=await p.evaluate(JS)
                    except Exception as e: r={'error':str(e)[:150]}
                    await p.close(); r.update(path=pth,width=w); return r
            res+=await asyncio.gather(*[one(x) for x in PAGES]); await ctx.close()
        await br.close()
    os.makedirs(OUT,exist_ok=True); json.dump(res,open(OUT+'/layout.json','w'),ensure_ascii=False,indent=1)
asyncio.run(main())
