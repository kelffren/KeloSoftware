"""Con site/ servido por HTTP, ejecutar con Python y Playwright."""
import os
import shutil
from playwright.sync_api import sync_playwright

url = os.getenv("JUEGOS_URL", "http://localhost:8872/academy/?view=juegos")
with sync_playwright() as pw:
    for width, engine in [(390, pw.chromium), (320, pw.webkit)]:
        browser = engine.launch(executable_path=shutil.which("chromium") if width == 390 else None)
        page = browser.new_page(viewport=dict(width=width, height=795), has_touch=True, is_mobile=True)
        page.set_default_timeout(8000)
        page.add_init_script("""
            localStorage.setItem("kelo.academy.llamada.v1", JSON.stringify({enabled:false}));
            localStorage.setItem("kelo-word-rush", JSON.stringify({done:[1,2,3]}));
        """)
        page.goto(url, wait_until="domcontentloaded")
        page.locator(".jg-page").wait_for()
        assert page.locator("#scroll").evaluate("s => s.scrollWidth <= s.clientWidth")
        assert page.locator(".jg-progress-num").all_text_contents() == ["3 de 721"] * 2
        page.locator(".hm-menu-btn").tap()
        page.locator("#menu").wait_for()
        page.locator(".hm-menu-btn").tap()
        for label, count in [("Competir", 2), ("Practicar", 5), ("Todos", 7)]:
            page.locator(".jg-filters").get_by_text(label, exact=True).tap()
            assert page.locator(".jg-card:visible").count() == count
        for selector, target in [
            ("[data-modo=rush]", "iframe[src*='time-rush/']"),
            ("[data-modo=berserker]", "iframe[src*='time-rush/']"),
            ("[data-modo=coliseo]", "iframe[src*='time-rush/']"),
            ("[data-game=word] button", "iframe[src*='word-rush/']"),
            ("[data-game=lingo] button", "#scroll.knw-fill"),
            ("[data-game=rpg] button", "**/rpg/"),
            ("[data-game=arbol] button", "**/arbol-palabras/"),
            ("[data-game=lecciones] button", "#kelo-game .route"),
        ]:
            page.goto(url, wait_until="domcontentloaded")
            page.locator(selector).tap()
            if target.startswith("**"):
                page.wait_for_url(target, wait_until="domcontentloaded")
            else:
                page.locator(target).first.wait_for()
            print(width, selector, "OK", flush=True)
        browser.close()
