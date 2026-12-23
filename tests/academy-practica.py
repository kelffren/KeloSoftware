"""Mobile practice against a local Academy, without using account balances."""
from playwright.sync_api import sync_playwright
import os,shutil
url='http://127.0.0.1:8872/academy/'
with sync_playwright() as pw:
 wk=os.getenv('WEBKIT')
 b=pw.webkit.launch() if wk else pw.chromium.launch(executable_path=shutil.which('chromium'))
 p=b.new_page(viewport={'width':320 if wk else 390,'height':745},has_touch=True,is_mobile=True,service_workers='block')
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(12000)
 p.add_init_script("localStorage.setItem('kelo.academy.llamada.v1',JSON.stringify({enabled:false}))")
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url.split('academy/')[0]) else r.abort())
 def tap(s):p.locator(s).first.tap()
 def snap(name):
  p.wait_for_timeout(390)
  assert p.evaluate("document.querySelector('#scroll').scrollWidth<=innerWidth+1")
  if os.getenv('SHOTS'):p.screenshot(path=os.getenv('SHOTS')+'/'+name+'.png')
 def state():return p.evaluate("JSON.parse(localStorage.getItem('kelo.academy.practica.v1'))")
 p.goto(url,wait_until='domcontentloaded')
 p.goto(url+'?view=practica',wait_until='domcontentloaded')
 p.wait_for_selector('.px-zones')
 assert p.locator('#me img').count()==0 or p.locator('#me img').first.bounding_box()['width']<=44
 p.goto(url,wait_until='domcontentloaded')
 tap('.px-open');p.wait_for_selector('.px-zones')
 snap('rondas')
 tap('.px-primary')
 for j in range(5):
  task=state()['queue'][0]
  rank,mode=map(int,task.split('-'))
  row=p.evaluate('rank=>KELO_WORDS.find(w=>w.rank===rank)',rank)
  snap('reto'+str(mode))
  assert p.locator('#content').get_attribute('data-studying')=='true'
  tap('.px-audio button')
  p.wait_for_function('path=>performance.getEntriesByType("resource").some(e=>e.name.endsWith(path))',arg=row['audio']['enPhrase'])
  if j==0:
   p.reload(wait_until='domcontentloaded');tap('.px-open');tap('.px-primary')
   assert task==state()['queue'][0]
  if mode<2:
   ans=row['phrase' if mode else 'phraseEs']
   choices=p.locator('.px-actions button')
   if j==0:
    next(b for b in choices.all() if b.inner_text()!=ans).tap()
    assert task in state()['review']
   next(b for b in choices.all() if b.inner_text()==ans).tap()
  elif mode==2:
   p.fill('.px input',row['word']);tap('.px form button')
  else:
   for word in row['phrase'].split():
    p.locator('.px-words').last.get_by_text(word,exact=True).filter(visible=True).and_(p.locator('button:enabled')).first.tap()
   tap('.px-actions .px-primary')
  tap('.px-pass button')
 assert len(state()['won'])==5 and len(state()['review'])==1
 snap('completa')
 tap('.px-primary');tap('.px-btn:has-text("Repasar errores")')
 assert len(state()['queue'])==1
 p.get_by_text('Mis cursos',exact=True).last.tap()
 p.wait_for_selector('.mc-page')
 assert p.locator('#content').get_attribute('data-studying') is None
 assert not errors,errors
 print('OK',wk or 'chromium')
 b.close()

with sync_playwright() as pw:
 b=pw.webkit.launch() if wk else pw.chromium.launch(executable_path=shutil.which('chromium'))
 p=b.new_page(viewport={'width':360,'height':730},has_touch=True,is_mobile=True,service_workers='block')
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url.split('academy/')[0]) else r.abort())
 p.add_init_script("localStorage.setItem('kelo-ganar-mas-v2',JSON.stringify({days:{1:{done:true}},xp:30}))")
 for path in ['?view=discover','?view=courses','?view=mycourses']:
  p.goto(url+path,wait_until='domcontentloaded')
  p.locator('#content').get_by_text('1 de 30 días').first.wait_for(timeout=10000)
  print('OK progreso',path)
 b.close()
