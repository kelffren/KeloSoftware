# KELO landing audit (CRO heuristics): load weight/LCP/CLS on emulated slow 4G + 4x CPU, above-the-fold at 390x844 and 390x664, tap targets, taps to the checkout sheet.
# Usage: python3 scripts/landing-audit.py <base-url> <out-dir>   (needs playwright + Chrome; edit executable_path if needed)
import json,sys,time
from playwright.sync_api import sync_playwright
base=sys.argv[1]; out=sys.argv[2]; res={}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  ctx=b.new_context(**p.devices['iPhone 13'],locale='es-US')
  pg=ctx.new_page()
  cdp=ctx.new_cdp_session(pg)
  cdp.send('Network.enable');cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':150,'downloadThroughput':1.6*1024*1024/8,'uploadThroughput':750*1024/8})  # ~Slow 4G
  cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
  sizes={}
  pg.on('response',lambda r: sizes.__setitem__(r.url,len(r.body()) if r.ok else 0) if False else None)
  reqs=[];rid={}
  cdp.on('Network.responseReceived',lambda e: rid.__setitem__(e['requestId'],(e['response']['url'],e.get('type'))))
  cdp.on('Network.loadingFinished',lambda e: reqs.append((rid.get(e['requestId'],('?','?'))[0],int(e['encodedDataLength']),rid.get(e['requestId'],('?','?'))[1])))
  pg.add_init_script("""window.__lcp=0;window.__cls=0;
   new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
   new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:'layout-shift',buffered:true});""")
  t0=time.time();pg.goto(base+'/academy/trailer/?variant=a',wait_until='load');pg.wait_for_selector('.lx-hero');t_hero=time.time()-t0
  pg.wait_for_timeout(1500)
  res['load']={'hero_visible_s':round(t_hero,2),'lcp_ms':round(pg.evaluate('window.__lcp')),'cls':round(pg.evaluate('window.__cls'),3)}
  tot=sum(s for _,s,_ in reqs); 
  by={}
  for u,s,t in reqs: by[t]=by.get(t,0)+s
  res['weight']={'requests':len(reqs),'bytes_kb':round(tot/1024),'by_type_kb':{k:round(v/1024) for k,v in by.items()}}
  # weight after a full scroll (lazy images/demo audio not included)
  H=pg.evaluate('document.body.scrollHeight')
  for y in range(0,H,500): pg.evaluate(f'scrollTo(0,{y})');pg.wait_for_timeout(120)
  pg.wait_for_timeout(800);pg.evaluate('scrollTo(0,0)')
  res['weight_full_scroll_kb']=round(sum(s for _,s,_ in reqs)/1024);res['page_height_px']=H
  # above the fold at 390x844 and at a realistic in-app browser viewport 390x664 (Safari/IG chrome)
  def fold(h):
    pg.set_viewport_size({'width':390,'height':h});pg.wait_for_timeout(200);pg.evaluate('scrollTo(0,0)')
    return pg.evaluate("""()=>{const r=s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return {top:Math.round(b.top),bottom:Math.round(b.bottom),h:Math.round(b.height)}};
      return {h1:r('.lx-h1'),cta:r('[data-testid=hero-cta]'),lede:r('.lx-lede'),rating:r('.lx-rating'),fine:r('.lx-hero .lx-fine'),vh:innerHeight}}""")
  res['fold_844']=fold(844);res['fold_664']=fold(664)
  pg.set_viewport_size({'width':390,'height':844})
  # tap targets
  res['small_targets']=pg.evaluate("""()=>[...document.querySelectorAll('a,button,input,[role=button]')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&(b.height<44||b.width<44)&&!e.closest('[hidden]')}).map(e=>({t:(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,30),w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height),c:e.className.toString().slice(0,30)}))""")
  res['font_min']=pg.evaluate("Math.min(...[...document.querySelectorAll('main p, main li, main span, main button')].filter(e=>e.textContent.trim()&&e.offsetParent).map(e=>parseFloat(getComputedStyle(e).fontSize)))")
  # friction to checkout: taps and time
  ev0=pg.evaluate("JSON.parse(sessionStorage.getItem('kelo.landing.events')||'[]').length")
  pg.locator('[data-testid=hero-cta]').scroll_into_view_if_needed()
  t1=time.time();pg.tap('[data-testid=hero-cta]');pg.wait_for_selector('[role=dialog]');t_sheet=time.time()-t1
  res['checkout']={'sheet_open_s':round(t_sheet,2),'sheet_text':pg.inner_text('[role=dialog]')}
  pg.tap('[role=dialog] .lx-btn-primary');pg.wait_for_timeout(500)
  res['checkout']['after_continue']=pg.inner_text('[role=dialog]')
  pg.screenshot(path=out+'/checkout-step2.png')
  json.dump(res,open(out+'/audit.json','w'),ensure_ascii=False,indent=1)
  print(json.dumps(res,ensure_ascii=False,indent=1))
  b.close()
