# Walks /academy/trailer/ at 390px (iPhone 13), one screenshot per section + copy.json with the visible text of each section.
# Usage: python3 scripts/landing-walk.py <base-url> <out-dir>
import sys,json
from playwright.sync_api import sync_playwright
base,out=sys.argv[1],sys.argv[2]
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  ctx=b.new_context(**p.devices['iPhone 13'],locale='es-US');pg=ctx.new_page()
  pg.goto(base+'/academy/trailer/?variant=a');pg.wait_for_selector('.lx-hero');pg.wait_for_timeout(800)
  ids=pg.evaluate("[...document.querySelectorAll('main section[id]')].map(s=>s.id)")
  copy={}
  for i,s in enumerate(ids):
    pg.evaluate(f"document.getElementById('{s}').scrollIntoView()");pg.wait_for_timeout(900)
    pg.screenshot(path=f'{out}/m-{i+1:02d}-{s}.png')
    copy[s]=pg.evaluate(f"document.getElementById('{s}').innerText")
  json.dump(copy,open(out+'/copy.json','w'),ensure_ascii=False,indent=1)
  # full-page for the record
  pg.evaluate('scrollTo(0,0)');pg.screenshot(path=out+'/m-full.png',full_page=True)
  pg.set_viewport_size({'width':390,'height':664});pg.evaluate('scrollTo(0,0)');pg.wait_for_timeout(300);pg.screenshot(path=out+'/m-fold-664.png')
  b.close()
