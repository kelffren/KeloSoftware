"""Recorre todas las rutas y comprueba la persistencia del pasaporte en Chromium."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
out=Path('/tmp/avshots');out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for url in os.environ.get('LINGO_URL','http://localhost:8088/lingo/').split(','):
  p=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(2500)
  p.goto(url)
  def click(action,attr=''):
   p.locator('[data-action="'+action+'"]'+attr).first.evaluate('b=>b.click()')
  def shot(name):
   p.wait_for_timeout(350)
   assert p.evaluate("Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)")
   p.screenshot(path=out/(name+'.png'))
  def state():
   return p.evaluate("JSON.parse(localStorage.getItem('kelolingo-v3'))")
  click('ob-skip');shot('01-inicio')
  click('go','[data-view="city"]');shot('02-pasaporte')
  for i in range(7):
   for route in ([0,1] if i<6 else [0]):
    click('city-start',f'[data-id="{i}"]')
    if i==0 and route==0:shot('03-bodega')
    if i==3:shot('04-cocina')
    for j in range(6 if i==6 else 4):
     if j==1 and i==3:p.reload()
     n=route if j==1 and i<6 else 0
     click('city-answer',f'[data-choice="{n}"]')
     if i==3 and j==2:shot('05-cocina-'+str(route))
    assert p.locator('.city-won').count(),p.locator('body').inner_text()
    if i==3:print('Cocina',route,p.locator('.city-won p').first.inner_text(),flush=True)
    if i==6:shot('06-final')
    click('go','[data-view="city"]')
  p.reload()
  shot('07-pasaporte-final')
  assert len(state()['passport'])==7 and state()['xp']==360 and sum(state()['passport'].values())==21
  assert not errors,errors
  print('PASS',url,state()['passport'],flush=True)
  p.close()
