"""KELO Landing (/academy/trailer/): 8 sections render, reviews visible with EJEMPLO tags, no console errors,
no horizontal scroll, demo answers, the single CTA opens the honest checkout sheet, sticky bar on mobile,
and with showExamples=false no invented review is shown."""
import json, os
from playwright.sync_api import sync_playwright
BASE = os.environ.get('KELO_BASE', 'http://localhost:8872')
IDS = ['top', 'dolor', 'demo', 'como-funciona', 'resenas', 'oferta', 'preguntas', 'cierre']
with sync_playwright() as p:
    exe = os.environ.get('CHROME')
    b = p.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--no-sandbox'])
    for w, hgt in [(390, 844), (1440, 900)]:
        pg = b.new_page(viewport={'width': w, 'height': hgt})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(BASE + '/academy/trailer/')
        pg.wait_for_selector('.lx-hero')
        ids = pg.evaluate("[...document.querySelectorAll('main section[id]')].map(s => s.id)")
        assert ids == IDS, ids
        assert pg.evaluate('document.documentElement.scrollWidth') <= w, 'horizontal scroll'
        assert pg.locator('#resenas .lx-review:visible').count() >= 3
        assert pg.locator('#resenas .lx-tag').count() >= 3, 'EJEMPLO tags'
        assert pg.locator('.lx-hero .lx-rating').count() == 1 and pg.locator('.lx-pull').count() == 2
        # demo: tap a word, answer, build
        pg.locator('#demo .lx-word').first.click()
        assert pg.locator('#demo .lx-gloss-w').count() == 1
        # one CTA → honest sheet (no CHECKOUT_URL yet)
        pg.locator('[data-testid=offer-cta]').click()
        pg.wait_for_selector('[role=dialog]')
        pg.locator('[role=dialog] .lx-btn-primary').first.click()
        pg.wait_for_selector('text=El pago todavía no está activo.')
        pg.keyboard.press('Escape')
        if w < 900:
            pg.evaluate("document.getElementById('resenas').scrollIntoView()")
            pg.wait_for_timeout(500)
            assert 'show' in pg.locator('.lx-sticky').get_attribute('class')
        assert not errs, errs
        pg.close()
    # showExamples=false → invented reviews disappear entirely
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    def off(route):
        data = json.loads(route.fetch().text()); data['reviews']['showExamples'] = False
        route.fulfill(body=json.dumps(data), content_type='application/json')
    pg.route('**/products/english/product.json', off)
    pg.goto(BASE + '/academy/trailer/'); pg.wait_for_selector('.lx-hero')
    assert pg.locator('#resenas').count() == 0 and pg.locator('.lx-tag').count() == 0 and pg.locator('.lx-pull').count() == 0
    pg.close()
    b.close()
print('academy-landing-browser ok')
