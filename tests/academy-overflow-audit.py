
"""Auditoría de orden y limpieza de KELO Academy: scroll horizontal, elementos fuera de pantalla, controles que se pisan,
texto tapado y texto recortado, a 360/390/768/1280 px. Uso: python3 tests/academy-overflow-audit.py BASE_URL OUT_DIR  (SHOTS=1 guarda capturas).
Sale con los fallos por página; el solapamiento de la rueda 3D de pestañas (.knw-item) es de diseño y se ignora."""
import asyncio, sys, json, os, time
from playwright.async_api import async_playwright
BASE = sys.argv[1].rstrip('/') + '/'; OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
SHOTS = os.environ.get('SHOTS') == '1'
PAGES = json.load(open(os.environ.get('PAGES', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'academy-overflow-pages.json'))))
VPS = [(360, 740), (390, 844), (768, 1024), (1280, 800)]
JS = r"""
() => {
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  const out = {vw, docScrollW: document.documentElement.scrollWidth, bodyScrollW: document.body.scrollWidth, over: [], overlap: [], clipped: []};
  const scr = document.querySelector('#scroll'); if (scr) out.scrollW = [scr.scrollWidth, scr.clientWidth];
  const vis = e => { if(e.closest('details:not([open])') && e.tagName!=='SUMMARY' && !e.closest('summary')) return false; const s = getComputedStyle(e); if (s.display==='none'||s.visibility==='hidden'||+s.opacity===0) return false; const r=e.getBoundingClientRect(); return r.width>1&&r.height>1; };
  const desc = e => (e.tagName.toLowerCase() + (e.id?'#'+e.id:'') + (e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'')) + ((e.textContent||'').trim().slice(0,24)? ' "'+(e.textContent||'').trim().replace(/\s+/g,' ').slice(0,24)+'"':'');
  // is e inside an intentionally scrollable/clipping ancestor (overflow-x auto/scroll/hidden/clip) that itself fits?
  const clippedByAncestor = e => { let p=e.parentElement; while(p && p!==document.body){ const s=getComputedStyle(p); if(/(auto|scroll|hidden|clip)/.test(s.overflowX)){ const pr=p.getBoundingClientRect(); if(pr.left>=-1 && pr.right<=vw+1) return true; } if (s.position==='fixed' && false) return true; p=p.parentElement;} return false; };
  const all = [...document.body.querySelectorAll('*')].filter(e=>!['SCRIPT','STYLE','BR','LINK','META','PATH','CIRCLE','LINE','RECT','POLYLINE','POLYGON','G','DEFS','USE','TITLE'].includes(e.tagName.toUpperCase()) && !e.closest('svg') || e.tagName.toLowerCase()==='svg');
  for (const e of all) {
    if (!vis(e) || e.closest('[hidden],[aria-hidden=true],.sr-only')) continue;
    const r = e.getBoundingClientRect();
    if ((r.right > vw + 1 || r.left < -1) && !clippedByAncestor(e)) out.over.push([desc(e), Math.round(r.left), Math.round(r.right)]);
    // text clipped inside own box
    const s = getComputedStyle(e);
    if (e.children.length===0 && (e.textContent||'').trim() && e.scrollWidth > e.clientWidth + 2 && !/ellipsis/.test(s.textOverflow) && /(hidden|clip)/.test(s.overflowX) && e.clientWidth>0) out.clipped.push([desc(e), e.scrollWidth, e.clientWidth]);
  }
  const clipRect = e => { let r=e.getBoundingClientRect(); let L=r.left,T=r.top,R=r.right,B=r.bottom; let p=e.parentElement; while(p){ const s=getComputedStyle(p); if(s.overflowX!=='visible'||s.overflowY!=='visible'){ const q=p.getBoundingClientRect(); L=Math.max(L,q.left);T=Math.max(T,q.top);R=Math.min(R,q.right);B=Math.min(B,q.bottom);} p=p.parentElement;} L=Math.max(L,0);T=Math.max(T,0);R=Math.min(R,vw);B=Math.min(B,vh); return (R-L>1&&B-T>1)?{left:L,top:T,right:R,bottom:B}:null; };
  const ints = [...document.querySelectorAll('button,a[href],input,select,textarea,[role=button],[role=tab]')].filter(e=>vis(e)&&!e.closest('[hidden],[aria-hidden=true],.sr-only,svg')&&!e.disabled&&getComputedStyle(e).pointerEvents!=='none');
  const rects = ints.map(e=>[e,clipRect(e)]).filter(x=>x[1]);
  for (let i=0;i<rects.length;i++) for (let j=i+1;j<rects.length;j++) {
    const [a,ra]=rects[i],[b,rb]=rects[j];
    if (a.contains(b)||b.contains(a)) continue;
    if (a.classList.contains('knw-item')&&b.classList.contains('knw-item')) continue; // rueda 3D de pestañas: solapamiento de diseño
    const w=Math.min(ra.right,rb.right)-Math.max(ra.left,rb.left), h=Math.min(ra.bottom,rb.bottom)-Math.max(ra.top,rb.top);
    if (w>4 && h>4) out.overlap.push([desc(a),desc(b),Math.round(w),Math.round(h)]);
  }
  out.occ=[];
  const leaves=[...document.body.querySelectorAll('h1,h2,h3,h4,p,span,strong,b,label,li,button,a,div,small,em')].filter(e=>vis(e)&&!e.closest('[hidden],[aria-hidden=true],.sr-only,svg,.knw-item,.knw-wheel')&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>1));
  for(const e of leaves){ const c=clipRect(e); if(!c) continue; const w=c.right-c.left,h=c.bottom-c.top; if(w<6||h<6) continue;
    const pts=[[.5,.5],[.15,.5],[.85,.5]]; let bad=0;
    for(const [fx,fy] of pts){ const t=document.elementFromPoint(c.left+w*fx,c.top+h*fy); if(t&&t!==e&&!e.contains(t)&&!t.contains(e)) bad++; }
    if(bad>=2) out.occ.push([desc(e),desc(document.elementFromPoint(c.left+w/2,c.top+h/2))]);
  }
  out.nOcc=out.occ.length; out.occ=out.occ.slice(0,6);
  out.nOver=out.over.length; out.nOverlap=out.overlap.length; out.nClipped=out.clipped.length;
  out.over=out.over.slice(0,6); out.overlap=out.overlap.slice(0,6); out.clipped=out.clipped.slice(0,6);
  out.fontFamilies=[...new Set([...document.querySelectorAll('h1,h2,h3,p,button')].slice(0,80).map(e=>getComputedStyle(e).fontFamily.split(',')[0].trim()))].slice(0,5);
  out.bg=getComputedStyle(document.body).backgroundColor;
  return out;
}
"""
async def main():
    results = []
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        for (w, h) in VPS:
            ctx = await br.new_context(viewport={'width': w, 'height': h}, is_mobile=(w < 500), has_touch=(w < 500), device_scale_factor=1)
            for pg in PAGES:
                p = await ctx.new_page(); errs = []; bytes_ = [0]; reqs=[0]
                p.on('pageerror', lambda e: errs.append(str(e)[:120]))
                async def onresp(r, bytes_=bytes_, reqs=reqs):
                    try:
                        b = await r.body(); bytes_[0] += len(b); reqs[0]+=1
                    except Exception: pass
                p.on('response', lambda r: asyncio.ensure_future(onresp(r)))
                url = BASE + pg['path'] + ('&' if '?' in pg['path'] else '?') + 'cb=%d' % int(time.time())
                t0 = time.time()
                try:
                    await p.goto(url, wait_until='load', timeout=45000)
                    await p.wait_for_timeout(int(pg.get('wait', 2200)))
                    for act in pg.get('actions', []):
                        try: await p.click(act, timeout=2500); await p.wait_for_timeout(700)
                        except Exception as e: pass
                    r = await p.evaluate(JS)
                    r['ms'] = int((time.time()-t0)*1000)
                except Exception as e:
                    r = {'error': str(e)[:150]}
                await p.wait_for_timeout(300)
                r.update({'name': pg['name'], 'vp': w, 'kb': round(bytes_[0]/1024), 'reqs': reqs[0], 'errs': errs[:3]})
                if SHOTS: await p.screenshot(path=f"{OUT}/{pg['name']}-{w}.png")
                results.append(r); await p.close()
            await ctx.close()
        await br.close()
    json.dump(results, open(OUT + '/audit.json', 'w'), indent=1)
    bad = 0
    for r in results:
        if 'error' in r: print('ERR', r['name'], r['vp'], r['error']); bad += 1; continue
        hs = r['docScrollW'] > r['vw'] + 1
        flag = hs or r['nOver'] or r['nOverlap'] or r['nClipped'] or r['nOcc']
        bad += bool(flag)
        print(('FAIL' if flag else 'ok  '), r['name'].ljust(22), r['vp'], 'hscroll' if hs else '', 'over=%d overlap=%d clip=%d textcovered=%d' % (r['nOver'], r['nOverlap'], r['nClipped'], r['nOcc']), '%dKB/%dreq' % (r['kb'], r['reqs']))
    print('pages x viewports failing:', bad, '/', len(results))
asyncio.run(main())
