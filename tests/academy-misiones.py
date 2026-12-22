"""Smoke test móvil con Playwright. Servir site en 127.0.0.1:8872. No usa saldos reales."""
from playwright.sync_api import sync_playwright
import os

base='http://127.0.0.1:8872'
with sync_playwright() as pw:
    wk=os.getenv('WEBKIT')
    b=pw.webkit.launch() if wk else pw.chromium.launch(executable_path='/usr/bin/chromium')
    w=int(os.getenv('W','390'))
    p=b.new_page(viewport={'width':w,'height':665},has_touch=True,is_mobile=True,
                 service_workers='block',reduced_motion='reduce' if w==320 else 'no-preference')
    p.set_default_timeout(9000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("localStorage.setItem('kelo.academy.llamada.v1',JSON.stringify({enabled:false}))")
    def route(r):
        if 'rpc/kelo_study_time' in r.request.url:
            r.fulfill(json=dict(config=dict(daily=15,weekly=75),today=51,week=51,paid=0,reward=0,now='2026-12-22T04:00:00Z'),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'})
        elif r.request.url.startswith(base):r.continue_()
        else:r.abort()
    p.context.route('**/*',route)
    def snap(name):
        p.wait_for_timeout(350)
        assert p.evaluate("document.querySelector('#scroll').scrollWidth<=innerWidth")
        if os.getenv('SHOTS'):p.screenshot(path=os.environ['SHOTS']+'/'+name+'.png')
    def tap(s):p.locator(s).first.tap()
    def say(text):p.get_by_text(text,exact=True).first.tap()
    def playback(s):
        tap(s)
        p.wait_for_function("[...document.querySelectorAll('audio')].some(a=>a.src.includes('/misiones/')&&!a.paused&&a.currentTime>0.06)")
    p.goto(base+'/academy/',wait_until='domcontentloaded')
    tap('.km-entry')
    snap('Mision')
    playback('.km-controls button')
    tap('.km-help summary')
    playback('.km-help button')
    tap('.km-choice:not(:has-text("¿Es un regalo?"))')
    snap('Correccion')
    tap('.km-main')
    for answer in ['¿Es un regalo?','Could you wrap it, please?','wrap']:
        tap('.km-choice:has-text("'+answer+'")')
        tap('.km-main')
    snap('Orden')
    for word in ['Could','you','wrap','it,','please?']:
        say(word)
    tap('.km-main')
    tap('.km-main')
    tap('.km-choice:has-text("¿Venden papel de regalo?")')
    tap('.km-main')
    snap('Resultado')
    tap('.km header button')
    snap('Logros')
    assert '1 de 30 misiones' in p.locator('.km-summary').inner_text()
    tap('.km button:has-text("Repasar mis errores")')
    tap('.km-choice:has-text("¿Es un regalo?")')
    tap('.km-main')
    tap('.km header button')
    assert 'Repasar mis errores' not in p.locator('.km').inner_text()
    tap('.km header button')
    for tab in ['Juegos','Ruta','Mis cursos','Perfil']:
        p.get_by_text(tab,exact=True).last.tap()
        tap('.km-entry')
        assert p.locator('.km-row').count()==30
        tap('.km header button')
    p.evaluate("localStorage.setItem('kelo-ganar-mas-resume-v1',JSON.stringify({day:1,step:7,qi:0}))")
    p.goto(base+'/academy/?view=ganar-mas',wait_until='domcontentloaded')
    tap('.gme-resume')
    p.locator('.gm-gate').wait_for()
    snap('Decide')
    tap('.gm30-option:has-text("gift")')
    tap('.gm30-feedback .gm30-cta')
    tap('.gm-gate')
    p.wait_for_function("parseInt(document.querySelector('.gm30-time').textContent)<15")
    tap('.gm30-option:has-text("How can")')
    tap('.gm30-feedback .gm30-cta')
    snap('Replica')
    tap('.gm30-option:has-text("Let me show")')
    tap('.gm30-feedback .gm30-cta')
    snap('Examen')
    assert p.locator('.gm30-player').get_attribute('data-step')=='8'
    # Completar las 30 misiones desde cero y verificar la persistencia.
    p.evaluate("localStorage.removeItem('kelo.misiones.v1')")
    p.goto(base+'/academy/?view=discover',wait_until='domcontentloaded')
    tap('.km-entry')
    p.evaluate("""async()=>{
      const {exercises}=await import('/academy/misiones-datos.mjs');
      const click=sel=>document.querySelector(sel).click();
      for(let i=0;i<30;i++){
        for(const q of exercises(i)){
          if(q.words){
            for(const word of q.words)
              [...document.querySelectorAll('.km-bank button')].find(b=>b.textContent===word).click();
            click('.km-main');
          }else{
            [...document.querySelectorAll('.km-choice')].find(b=>b.lastChild.textContent===q.choices[0]).click();
          }
          if(!document.querySelector('.km-good'))throw Error(q.title);
          click('.km-main');
        }
        if(i!==29)click('.km-main');
      }
    }""")
    p.wait_for_timeout(1900)  # deja terminar los sonidos de la última victoria antes de recargar
    p.reload(wait_until='domcontentloaded')
    tap('.km-entry')
    tap('.km header button')
    assert '150 de 150 retos' in p.locator('.km-summary').inner_text()
    assert p.locator('.km-awards .won').count()==5
    snap('Completa')
    assert not errors,errors
    print(b.browser_type.name,'OK',w)
    b.close()
