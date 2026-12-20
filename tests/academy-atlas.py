"""Prueba móvil de Academy. Servir site/ y definir ACADEMY_URL si cambia el puerto."""
import os
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

url = os.getenv("ACADEMY_URL", "http://localhost:8872/academy/")
with sync_playwright() as pw:
    for width, engine in [(320, pw.webkit), (390, pw.chromium)]:
        browser = engine.launch(executable_path=shutil.which("chromium") if width == 390 else None)
        page = browser.new_page(viewport=dict(width=width, height=740), has_touch=True, is_mobile=True)
        page.set_default_timeout(9000)
        page.add_init_script('localStorage.setItem("kelo.academy.llamada.v1",JSON.stringify({enabled:false}))')
        page.goto(url + "?view=courses", wait_until="domcontentloaded")
        page.locator(".at-outline").wait_for()
        for tab, selector in [("mine", ".at-profile"), ("mycourses", ".mc-page"),
                              ("discover", ".hm1"), ("juegos", ".jg-page"), ("courses", ".at-route")]:
            button = page.locator(f'[data-knw-item="{tab}"]')
            button.tap()
            page.locator(selector).wait_for()
            assert button.get_attribute("aria-selected") == "true"
            assert page.locator("#scroll").evaluate("s=>s.scrollWidth<=s.clientWidth"), tab
        # Deslizar sobre otra pestaña no debe disparar también su pulsación.
        dock = page.locator("#nav").bounding_box()
        y = dock["y"] + 30
        for dx, target in [(-width*.4, "discover"), (width*.4, "mine"), (0, "courses")]:
            page.mouse.move(width/2, y)
            page.mouse.down()
            page.mouse.move(width/2 + dx, y, steps=6)
            page.mouse.up()
            page.locator(f'[data-knw-item="{target}"][aria-selected=true]').wait_for()
        page.locator(".at-outline > summary").tap()
        assert page.locator(".at-outline details").count() == 7
        assert page.locator(".at-outline li :is(button,a)").count() == 22
        links = page.locator(".at-outline a").evaluate_all("links => links.map(a=>a.href)")
        for link in links:
            target = urlsplit(link)
            if target.fragment:
                assert page.request.get(url+"learn/lessons/"+target.fragment+".json").ok, link
            else:
                assert page.request.get(link).ok, link
        search = page.locator(".at-search input")
        search.fill("oido")
        assert page.locator(".at-outline details:visible").count() == 1
        search.fill("preguntar")
        page.locator(".at-outline details:visible summary").tap()
        page.locator(".at-outline li button").first.tap()
        page.locator(".back-btn").first.wait_for()
        print(width, "OK", flush=True)
        browser.close()
