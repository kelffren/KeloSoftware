"""Prueba de Inicio y Ruta en móvil con un sitio local servido desde site/."""
import os
from shutil import which
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

url = os.getenv("URL", "http://127.0.0.1:8840/academy/?view=ganar-mas")
with sync_playwright() as pw:
    webkit = bool(os.getenv("WEBKIT"))
    browser = pw.webkit.launch() if webkit else pw.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page(viewport={"width": 320 if webkit else 390, "height": 630},
                            is_mobile=True, has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(10000)
    page.route("**/*", lambda r: r.continue_() if urlsplit(r.request.url).netloc == urlsplit(url).netloc else r.abort())
    page.add_init_script("""localStorage.setItem('kelo.academy.llamada.v1','{"enabled":false}')""")
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_selector(".path-course")
    page.evaluate("""localStorage.setItem('kelo-ganar-mas-resume-v1','{"day":1,"step":2}')""")
    page.reload(wait_until="domcontentloaded")
    page.locator(".gme-tab").nth(1).tap()
    page.locator(".gme-week-tab").last.tap()
    assert page.locator(".gme-tl-row").count() == 9
    # El botón con aria-disabled explica el bloqueo al tocarlo.
    page.locator(".gme-tl-row").first.tap(force=True)
    assert "21" in page.locator(".gme-map [role=status]").inner_text()
    page.locator(".path-today").tap()
    page.get_by_text("Piezas · Paso 3 de 10", exact=True).first.wait_for()
    for day in [1, 8, 15, 22, 29, 30, 31]:
        page.evaluate("""day => {
          localStorage.removeItem('kelo-ganar-mas-resume-v1');
          const days=Object.fromEntries(Array.from({length:day-1},(_,i)=>[i+1,{done:true}]));
          localStorage.setItem('kelo-ganar-mas-v2',JSON.stringify({days}));
        }""", day)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector(".gme-hero")
        assert page.locator("#scroll").evaluate("s=>s.scrollWidth<=s.clientWidth")
        if day <= 30:
            start = page.locator(".gme-episode .gme-start").bounding_box()
            assert start["y"] + start["height"] < page.locator(".gme-tabbar").bounding_box()["y"]
            page.locator(".gme-phrase .path-reveal").tap()
            assert page.locator(".gme-phrase-es").is_visible()
        else:
            assert "Curso completado" in page.locator(".gme-hero").text_content()
        page.locator(".gme-tab").nth(1).tap()
        assert page.locator(".path-meter").evaluate("t=>t.value") == day-1
        assert page.locator(".gme-week-tab.on").inner_text() == f"Semana {min(4,(day+6)//7)}"
        print("OK", day, flush=True)
    browser.close()
