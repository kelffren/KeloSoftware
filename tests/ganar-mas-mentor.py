"""Prueba del mentor en el paso 5 con el sitio servido en KELO_TEST_URL."""
import os
from playwright.sync_api import sync_playwright

base = os.getenv('KELO_TEST_URL','http://127.0.0.1:8872')
with sync_playwright() as pw:
    for browser in [pw.chromium,pw.webkit]:
        opts = {'executable_path':os.getenv('CHROMIUM','/usr/bin/chromium')} if browser==pw.chromium else {}
        b = browser.launch(**opts)
        page = b.new_page(viewport={'width':375,'height':720},has_touch=True,reduced_motion='reduce')
        page.set_default_timeout(5500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
        page.goto(base+'/academy/?view=ganar-mas',wait_until='domcontentloaded')
        page.wait_for_selector('.gme-episode')
        page.evaluate("""async () => {
          const {mountDayPlayer}=await import('./ganar-mas-player.mjs?v=practica7-mentor1');
          localStorage.setItem('kelo-ganar-mas-resume-v1',JSON.stringify({day:1,step:4,part:0}));
          const box=document.querySelector('#scroll');
          box.replaceChildren();
          mountDayPlayer(box,{day:1,storage:localStorage,onExit(){}});
        }""")
        page.get_by_text('Seguir donde ibas',exact=False).first.tap()
        for i,(key,answer) in enumerate([('how','¡Hola! ¿Cómo puedo ayudarle hoy?'),('Could you','¿Podría decirme su presupuesto?'),('let me','Déjeme mostrarle.')]):
            bubble=page.locator('.gm-mentor-bubble')
            if not bubble.is_visible():
                page.tap('.gm-guide summary')
            line=bubble.inner_text()
            assert key.lower() in line.lower() and answer not in line and 'sin reloj' not in line.lower(),line
            if i==2:
                page.tap('.gm-narrator-repeat')
                assert bubble.inner_text()==line
                page.wait_for_timeout(2600)
                if os.getenv('KELO_SHOTS'):
                    page.screenshot(path=os.environ['KELO_SHOTS']+'/Mentor-'+browser.name+'.png')
                page.locator('.gm30-option').filter(has_not_text=answer).first.tap()
                assert 'Esa opción corresponde' in bubble.inner_text()
            page.locator('.gm30-option').filter(has_text=answer).first.tap()
            assert answer in bubble.inner_text()
            if i<2:
                page.tap('.gm30-feedback .gm30-cta')
        assert not errors,errors
        print(browser.name,'OK')
        b.close()
