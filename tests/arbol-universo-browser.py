"""Ejecutar con site/ servido localmente y Playwright."""
import os
from playwright.sync_api import sync_playwright

base = os.getenv('KELO_TEST_URL','http://127.0.0.1:8898')
with sync_playwright() as pw:
    for engine, width, height in [(pw.chromium,320,600),(pw.webkit,390,775)]:
        options = {'executable_path':os.getenv('CHROMIUM','/usr/bin/chromium')} if engine == pw.chromium else {}
        browser = engine.launch(**options)
        page = browser.new_page(viewport=dict(width=width,height=height),has_touch=True,reduced_motion='reduce')
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base) else route.abort())
        page.goto(base+'/arbol-palabras/')
        page.tap('#cosmos')
        assert page.locator('.galaxia').count()==6
        assert '721' in page.inner_text('#u-total')
        assert page.evaluate("""[...document.querySelectorAll('.galaxia')].every(b=>{
            const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&b.scrollWidth<=b.clientWidth+1})""")
        page.locator('.galaxia').first.tap()
        page.wait_for_function("sfxCache.sinapsis && sfxCache.sinapsis.currentTime > 0")
        first = page.inner_text('.astro strong >> nth=0')
        page.tap('#u-pagina button:last-child')
        assert first!=page.inner_text('.astro strong >> nth=0')
        page.tap('#u-atras')
        page.fill('#universo input','relationship')
        page.locator('.astro').first.tap()
        assert page.inner_text('#f-palabra').lower()=='relationship'
        assert not page.is_visible('#universo')
        page.tap('#entrenar')
        assert page.is_visible('#hoja-reto')
        page.evaluate("localStorage.setItem(SONIDO_CLAVE,'no')")
        page.reload()
        page.dispatch_event('#mapa','wheel',{'deltaY':3200})
        assert page.is_visible('#universo')
        page.locator('.galaxia').first.tap()
        assert page.evaluate("!sonidoOn && !sfxCache.sinapsis && !sfxCache.cosmos")
        page.tap('#u-salir')
        assert not page.is_visible('#universo')
        # Ampliación sólo en la respuesta de prueba. No modifica el mazo del usuario.
        page.route('**/words-data.js',lambda route:route.fulfill(content_type='text/javascript',body="""
          window.KELO_WORDS=Array.from({length:3000},(_,i)=>({
            word:'test'+i,rank:i+1,zone:'Zona '+i%6,meaning:'ejemplo',phonetic:'test'
          }));"""))
        page.reload()
        page.tap('#cosmos')
        assert '3000' in page.inner_text('#u-total')
        page.fill('#universo input','test2999')
        page.tap('.astro')
        assert page.inner_text('#f-palabra').lower()=='test2999'
        assert not errors,errors
        print(engine.name,'OK',width,'721 + 3000')
        browser.close()
