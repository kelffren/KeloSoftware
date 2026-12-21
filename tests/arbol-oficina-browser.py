"""Con site/ servido en el puerto 8894, ejecutar con Python y Playwright."""
import os
from playwright.sync_api import sync_playwright

url = os.getenv("KELO_TEST_URL", "http://127.0.0.1:8894") + "/arbol-palabras/"
with sync_playwright() as pw:
    for browser, options, width, height in [
        (pw.chromium, {"executable_path": os.getenv("CHROMIUM", "/usr/bin/chromium")}, 320, 600),
        (pw.webkit, {}, 390, 740),
    ]:
        app = browser.launch(**options)
        page = app.new_page(viewport={"width": width, "height": height},
                            has_touch=True, reduced_motion="reduce")
        page.set_default_timeout(4000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(url.split('/arbol-palabras')[0]) else route.abort())
        page.goto(url)
        assert page.locator("#f-palabra").inner_text().lower() == "be"
        page.tap("#premios")
        assert page.locator("#vitrina .ganado").count() == 0
        page.tap("#volver")
        other = page.locator('#ramas button[aria-pressed=false]').first
        word = other.inner_text()
        other.tap()
        assert page.inner_text("#f-palabra") == word
        page.tap("#buscar")
        page.fill("#buscar-input", "help")
        page.locator(".bres").filter(has_text="HELP").first.tap()
        assert page.inner_text("#f-palabra") == "help"
        page.tap("#entrenar")
        answers = page.locator("#reto-opciones button")
        answers.filter(has_not_text="ayuda / ayudar").first.tap()
        assert page.locator("#reto-opciones .mal").count() == 1
        answers.filter(has_text="ayuda / ayudar").tap()
        assert page.is_visible("#reto-siguiente")
        page.tap("#reto-siguiente")
        assert page.inner_text("#reto-titulo") != "help"
        page.tap("#reto-cerrar")
        page.tap("#premios")
        assert page.locator("#vitrina .ganado").count() == 1
        page.tap("#vitrina .ganado")
        assert "Descubre" in page.inner_text("#meta")
        page.evaluate("""localStorage.setItem('kelo-arbol-v1',JSON.stringify({
            v:2, vista:1, m:{help:{pts:1400,t:2}, on:{pts:20,t:2}},ultima:'help'
        }))""")
        page.reload()
        page.wait_for_timeout(1650)
        assert not page.is_visible("#ceremonia")
        page.tap("#premios")
        assert page.locator("#vitrina .ganado").count() == 2
        assert page.is_visible("#ceremonia")
        assert "help" in page.inner_text("#lista")
        page.tap("#cerca")
        page.tap("#lista button")
        assert page.inner_text("#f-palabra") == "on"
        assert not page.is_visible("#oficina")
        assert not errors, errors
        print(browser.name, width, "OK")
        app.close()
