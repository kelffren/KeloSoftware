"""Playwright sobre site/. El alta se intercepta para no crear personajes reales."""
import os
import shutil
from playwright.sync_api import sync_playwright

base = os.getenv('SITE_URL', 'http://localhost:8872/')
with sync_playwright() as pw:
    for width, height, engine in [(320, 640, pw.webkit), (390, 750, pw.chromium)]:
        browser = engine.launch(executable_path=shutil.which('chromium') if width == 390 else None)
        page = browser.new_page(viewport=dict(width=width, height=height), has_touch=True, is_mobile=True)
        page.set_default_timeout(11000)
        names = []
        def reject(route):
            names.append(route.request.post_data_json['name'])
            route.fulfill(status=503, json={'error': 'Prueba sin alta'})

        page.route('https://**/*', lambda route: route.abort())
        page.route('**/rpg-api/config', lambda route: route.fulfill(json={'persistent': True}))
        page.route('**/rpg-api/profile', reject)
        page.goto(base+'rpg/', wait_until='domcontentloaded')
        page.locator('#heroName').fill('Ada')
        page.locator('[data-info=clanes]').tap()
        assert 'clanes' in page.locator('.maker-tip').inner_text()
        page.locator('[data-action=create]').tap()
        page.locator('[data-action=create]:enabled').wait_for()
        assert names == ['Ada'] and page.locator('#heroName').input_value() == 'Ada'
        for mode in ['berserker', 'parejas']:
            page.goto(base+'academy/time-rush/', wait_until='domcontentloaded')
            page.locator('#portadaBatalla').tap()
            page.locator('[data-act='+mode+']').first.tap()
            page.locator('.bk-card').first.wait_for()
            page.wait_for_timeout(2000)
            assert page.locator('.bk-card').first.bounding_box()['height'] >= 32
            print(width, mode, page.locator('.bk-stance-btn.is-on').evaluate('e=>getComputedStyle(e).backgroundColor'),flush=True)
            page.screenshot(path=f'/tmp/dg{width}{mode[0]}.png')
        browser.close()
