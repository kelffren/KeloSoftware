"""Recorrido curso → curso de KELO Academy (escritorio y móvil). Uso: python3 tests/academy-flow-browser.py BASE_URL OUT_DIR
Imprime VERIFICADO / NO VERIFICADO por paso y guarda capturas. Requiere playwright y Chrome."""
import asyncio, sys, time, json, os
from playwright.async_api import async_playwright
BASE = sys.argv[1].rstrip('/') + '/'; OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
res = {}
def ok(k, v, note=''):
    res[k] = ('VERIFICADO' if v else 'NO VERIFICADO') + (' · ' + note if note else ''); print(res[k], '—', k)
def cb(): return 'cb=%d' % int(time.time() * 1000)
async def hs(p): return await p.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1")
async def run(w, h, tag):
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await br.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 500, has_touch=w < 500, device_scale_factor=2 if w < 500 else 1)
        p = await ctx.new_page(); errs = []
        p.on('pageerror', lambda e: errs.append(str(e)[:140]))
        await p.goto(BASE + 'academy/index.html?view=discover&' + cb()); await p.wait_for_timeout(1800)
        await p.evaluate("localStorage.setItem('kelo-word-rush',JSON.stringify({done:[1,2,3,4,5,6,7,8,9,10,11,12]}));localStorage.setItem('kelo.academy.flow.v1',JSON.stringify({last:'wordrush',seen:{wordrush:1}}))")
        await p.reload(); await p.wait_for_timeout(1800)
        txt = await p.evaluate("document.body.innerText")
        ok(tag + ' inicio: «Tu ruta» con «Sigue aquí · 12 de 721 palabras» y siguiente curso', 'Tu ruta' in txt and 'Sigue aquí · 12 de 721 palabras' in txt and 'Siguiente ·' in txt)
        await p.screenshot(path=f'{OUT}/{tag}-01-inicio-tu-ruta.png')
        await p.evaluate("window.__keep=1")
        await p.locator('.hm-sec').first.locator('.hm-row').first.click(); await p.wait_for_timeout(1500)
        ok(tag + ' curso→curso dentro de la app (Word Rush) sin recargar la página', await p.evaluate("window.__keep===1&&new URL(location.href).searchParams.get('view')==='wordrush'"))
        await p.screenshot(path=f'{OUT}/{tag}-02-wordrush-dentro.png')
        await p.goto(BASE + 'academy/index.html?view=courses&' + cb()); await p.wait_for_timeout(1500)
        txt = await p.evaluate("document.body.innerText")
        ok(tag + ' Cursos: Ciudadanía y KELO Call figuran DISPONIBLE, no «muy pronto»', txt.count('DISPONIBLE') >= 2 and 'Ciudadanía' in txt and 'MUY PRONTO' in txt and txt.index('Ciudadanía') < txt.index('Nuevos cursos'))
        await p.screenshot(path=f'{OUT}/{tag}-03-cursos.png')
        for name, path, cid in (('KELO Call', 'academy/conversation/?from=academy', 'call'), ('Ciudadanía', 'academy/ciudadania/', 'ciudadania'), ('Biblioteca', 'academy/biblioteca/', 'biblioteca'), ('Cinematic English', 'academy/cinematic-english/', 'cinematic')):
            await p.goto(BASE + path + ('&' if '?' in path else '?') + cb()); await p.wait_for_timeout(1500)
            bar = await p.evaluate("document.querySelector('.ks-bar')?.innerText.replace(/\\n+/g,' | ')")
            ok(f'{tag} {name}: barra ‹ Academia · {name} · Cursos', bool(bar) and '‹ Academia' in bar and name in bar and 'Cursos' in bar, bar or '')
            ok(f'{tag} {name}: sin scroll horizontal', await hs(p))
            if cid in ('call', 'biblioteca'):
                sel = '#back' if cid == 'call' else 'nav .back'
                dup = await p.evaluate('(s)=>{const e=document.querySelector(s);return e?getComputedStyle(e).display:"none"}', sel)
                ok(f'{tag} {name}: sin botón «volver» duplicado', dup == 'none')
            await p.screenshot(path=f'{OUT}/{tag}-04-{cid}.png')
        # call → panel Cursos → siguiente → aterriza en otro curso
        await p.goto(BASE + 'academy/conversation/?from=academy&' + cb()); await p.wait_for_timeout(1200)
        await p.click('.ks-sw>summary'); await p.wait_for_timeout(300)
        nxt = await p.evaluate("document.querySelector('.ks-item.is-next strong').innerText")
        await p.screenshot(path=f'{OUT}/{tag}-05-call-cursos-abierto.png')
        ok(f'{tag} panel Cursos marca un «Siguiente» ({nxt})', len(nxt)>0)
        in_panel = await p.evaluate("(()=>{const r=document.querySelector('.ks-panel').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})()")
        ok(f'{tag} panel Cursos dentro de la pantalla', in_panel)
        await p.click('.ks-item.is-next'); await p.wait_for_timeout(2200)
        ok(f'{tag} del panel al siguiente curso ({p.url.split("KeloSoftware")[-1][:50]})', 'conversation' not in p.url)
        await p.screenshot(path=f'{OUT}/{tag}-06-aterriza-siguiente.png')
        # ‹ Academia vuelve al inicio y la ruta recuerda KELO Call
        await p.goto(BASE + 'academy/conversation/?from=academy&' + cb()); await p.wait_for_timeout(1200)
        await p.click('.ks-back'); await p.wait_for_timeout(2000)
        txt = await p.evaluate("document.body.innerText")
        ok(f'{tag} ‹ Academia vuelve al inicio y «Tu ruta» recuerda KELO Call', 'Tu ruta' in txt and 'Sigue aquí' in txt and 'KELO Call' in txt)
        # entrar a la clase (carga perezosa del curso)
        await p.goto(BASE + 'academy/index.html?view=discover&' + cb()); await p.wait_for_timeout(1500)
        await p.evaluate("localStorage.removeItem('kelo-ganar-mas-v1')"); await p.reload(); await p.wait_for_timeout(1500)
        await p.locator('.hm-cta').first.click(); await p.wait_for_timeout(2200)
        body = await p.evaluate("document.querySelector('#content').innerText.length")
        ok(f'{tag} Entrar a clase carga la portada del curso (módulos cargados al entrar)', body > 200)
        await p.screenshot(path=f'{OUT}/{tag}-07-entrar-a-clase.png')
        ok(f'{tag} sin errores de JavaScript en todo el recorrido', not errs, '; '.join(errs[:2]))
        await br.close()
async def main():
    await run(390, 844, 'movil390'); await run(1280, 800, 'escritorio1280')
    bad = [k for k, v in res.items() if v.startswith('NO')]
    print('\nNO VERIFICADO:', len(bad), 'de', len(res)); json.dump(res, open(OUT + '/flow-results.json', 'w'), ensure_ascii=False, indent=1)
asyncio.run(main())
