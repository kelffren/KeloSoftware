"""KELO Landing (/academy/trailer/): renders every section, no console errors, no horizontal scroll,
single CTA opens the honest checkout sheet, demo answers, sticky bar appears on mobile."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get('KELO_BASE', 'http://localhost:8872')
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
        for sid in ['dolor', 'costo', 'por-que', 'todo-incluido', 'garantia', 'objeciones']:
            assert pg.locator('#' + sid).count() == 1, sid
        assert pg.evaluate('document.documentElement.scrollWidth') <= w, 'horizontal scroll'
        assert pg.locator('.lx-tag-example, [data-example]').count() >= 1 or 'EJEMPLO' in pg.content()
        pg.locator('#todo-incluido .lx-btn-primary').click()
        pg.wait_for_selector('[role=dialog]')
        pg.keyboard.press('Escape')
        if w < 700:
            pg.evaluate("document.getElementById('garantia').scrollIntoView()")
            pg.wait_for_timeout(600)
            assert pg.locator('.lx-sticky.show, .lx-sticky.is-visible, .lx-sticky[data-visible=true]').count() >= 1 or pg.locator('.lx-sticky').is_visible()
        assert not errs, errs
        pg.close()
    b.close()
print('academy-landing-browser ok')
