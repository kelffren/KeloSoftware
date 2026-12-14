
import asyncio, sys, os, json, time, re
from urllib.parse import urljoin, urlparse
from playwright.async_api import async_playwright
BASE=sys.argv[1].rstrip('/')+'/'; PAGES=json.load(open(sys.argv[2])); OUT=sys.argv[3]; SHOTS=sys.argv[4] if len(sys.argv)>4 else ''
os.makedirs(OUT,exist_ok=True)
ARGS=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']
CHECK=r'''()=>{const de=document.documentElement;const ov=de.scrollWidth-window.innerWidth;
const btn=[...document.querySelectorAll('button,[role=button],a[href]')].filter(b=>b.offsetParent!==null&&!(b.innerText||'').trim()&&!b.getAttribute('aria-label')&&!b.getAttribute('title')&&!b.querySelector('img[alt]:not([alt=""])')).length;
const img=[...document.querySelectorAll('img')].filter(i=>!i.hasAttribute('alt')).length;
const inputs=[...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(i=>i.offsetParent!==null&&!i.labels?.length&&!i.getAttribute('aria-label')&&!i.getAttribute('placeholder')&&!i.getAttribute('title')).length;
const small=[...document.querySelectorAll('button,a[href]')].filter(b=>{if(b.offsetParent===null)return false;const r=b.getBoundingClientRect();return r.width>0&&(r.width<28||r.height<28)}).length;
const links=[...new Set([...document.querySelectorAll('a[href]')].map(a=>a.href).filter(h=>h.startsWith(location.origin)&&!h.includes('#')))].slice(0,80);
return {title:document.title, overflow:ov, unlabeledButtons:btn, imgNoAlt:img, unlabeledInputs:inputs, smallTargets:small, links, h1:document.querySelectorAll('h1').length, lang:de.lang, bodyText:(document.body.innerText||'').length}}'''
async def visit(ctx, path, tag):
    p=await ctx.new_page(); errs=[]; bad=[]
    p.on('pageerror', lambda e: errs.append('pageerror: '+str(e)[:200]))
    p.on('console', lambda m: errs.append('console: '+m.text[:200]) if m.type=='error' else None)
    def onresp(r):
        if r.status>=400 and 'kelffren.github.io' in r.url: bad.append(f'{r.status} {r.url[:140]}')
    p.on('response', onresp)
    p.on('requestfailed', lambda r: bad.append('FAILED '+r.url[:140]+' '+(r.failure or '')) if 'kelffren.github.io' in r.url else None)
    url=BASE+path+('&' if '?' in path else '?')+'cb=%d'%time.time()
    st=None
    try:
        resp=await p.goto(url, wait_until='load', timeout=30000); st=resp.status if resp else None
        await p.wait_for_timeout(2500)
        info=await p.evaluate(CHECK)
    except Exception as e:
        info={'error':str(e)[:200]}
    if SHOTS:
        try: await p.screenshot(path=f"{SHOTS}/{tag}-{re.sub(r'[^a-z0-9]+','_',path.lower()).strip('_') or 'home'}.png")
        except: pass
    await p.close()
    return {'path':path,'status':st,'errors':errs[:15],'bad':bad[:15],**info}
async def main():
    res={}
    async with async_playwright() as pw:
        br=await pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=ARGS)
        for tag,vp,mob in [('desk',{'width':1366,'height':820},False),('mob',{'width':390,'height':844},True)]:
            ctx=await br.new_context(viewport=vp,is_mobile=mob,has_touch=mob,permissions=['camera','microphone'],service_workers='block')
            out=[]
            sem=asyncio.Semaphore(4)
            async def one(pth):
                async with sem: return await visit(ctx,pth,tag)
            out=await asyncio.gather(*[one(x) for x in PAGES])
            res[tag]=out; await ctx.close()
        await br.close()
    json.dump(res,open(OUT+'/crawl.json','w'),ensure_ascii=False,indent=1)
asyncio.run(main())
