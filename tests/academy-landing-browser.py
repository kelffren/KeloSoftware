"""KELO Landing (/academy/trailer/): 8 sections render in order, scroll progress bar fills, $15 → $35 transformation
with its example label and the founder block, the demo plays end to end (4 exercise types, XP, aha, ending with
22 lessons + $1), two loads give different exercise sets, «Otra lección» swaps the set without reloading,
reviews keep EJEMPLO tags, the single CTA opens the honest checkout sheet, sticky bar on mobile (hidden over the
demo), no console errors, no horizontal scroll, and with showExamples=false no invented review is shown."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE = os.environ.get('KELO_BASE', 'http://localhost:8872')
IDS = ['top', 'demo', 'transformacion', 'como-funciona', 'resenas', 'oferta', 'preguntas', 'cierre']
POOL = {x['id']: x for x in json.loads((Path(__file__).parent.parent / 'site/academy/products/english/product.json').read_text())['demo']['pool']}
NO_MIC = 'delete window.webkitSpeechRecognition; delete window.SpeechRecognition;'  # headless has no microphone
ST = '#demo .lx-demo-stage '

def demo_set(pg):
    return pg.locator('[data-testid=demo]').get_attribute('data-set')

def solve(pg):
    """Answers the current exercise like a visitor (correctly), returns its type."""
    l = POOL[pg.locator(ST).get_attribute('data-lesson')]; t = l['type']
    if t == 'choose':
        pg.locator(ST + '.lx-option').nth((l['answer'] + 1) % len(l['options'])).click()  # one wrong first: red, disabled
        assert 'bad' in pg.locator(ST + '.lx-option').nth((l['answer'] + 1) % len(l['options'])).get_attribute('class')
        pg.locator(ST + '.lx-option').nth(l['answer']).click()
    elif t == 'listen':
        for i in range(pg.locator(ST + '.lx-option').count()):
            o = pg.locator(ST + '.lx-option').nth(i)
            if o.is_enabled():
                o.click()
                if 'ok' in o.get_attribute('class').split(): break
    elif t == 'build':
        words = l['answer'] if isinstance(l['answer'], list) else l['answer'].rstrip('.?!').split(' ')
        for w in words:
            pg.evaluate("w => [...document.querySelectorAll('#demo .lx-bank .lx-tile')].find(e => !e.disabled && e.textContent === w).click()", w)
    elif t == 'match':
        for en, es in l['pairs']:
            pg.locator(ST + '.lx-match[data-side=en]', has_text=en).first.click()
            pg.locator(ST + '.lx-match[data-side=es]', has_text=es).first.click()
    elif t == 'speak':
        pg.locator(ST + '.lx-mic').click()
    pg.wait_for_selector(ST + '.lx-aha-box:not([hidden])', timeout=4000)
    return t

with sync_playwright() as p:
    exe = os.environ.get('CHROME')
    b = p.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--no-sandbox'])
    for w, hgt in [(390, 844), (1440, 900)]:
        ctx = b.new_context(viewport={'width': w, 'height': hgt}); ctx.add_init_script(NO_MIC)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(BASE + '/academy/trailer/')
        pg.wait_for_selector('.lx-hero')
        ids = pg.evaluate("[...document.querySelectorAll('main section[id]')].map(s => s.id)")
        assert ids == IDS, ids
        assert pg.evaluate('document.documentElement.scrollWidth') <= w, 'horizontal scroll'
        # scroll progress bar: empty at the top, fills as you scroll
        scale = lambda: pg.evaluate("+(document.querySelector('[data-testid=scroll-progress] span').style.transform.match(/[\\d.]+/)||[0])[0]")
        pg.wait_for_timeout(100); assert scale() < 0.02, scale()
        pg.evaluate('scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2)'); pg.wait_for_timeout(200)
        assert 0.4 < scale() < 0.6, scale()
        pg.evaluate('scrollTo(0, 0)')
        # transformation: $15 vs $35 as an example, founder block
        tf = pg.locator('#transformacion').inner_text()
        assert '$15' in tf and '$35' in tf and 'no garantiza' in tf and 'EJEMPLO' in tf.upper(), tf[:300]
        assert pg.locator('[data-testid=founder]').count() == 1
        assert '867' not in pg.locator('main').inner_text()
        # reviews
        assert pg.locator('#resenas .lx-review:visible').count() >= 3
        assert pg.locator('#resenas .lx-tag').count() >= 3, 'EJEMPLO tags'
        assert pg.locator('.lx-hero .lx-rating').count() == 1 and pg.locator('.lx-pull').count() == 2
        # demo: 4 exercises of 4 different types, XP grows, ending with 22 lessons and the $1 step
        first = demo_set(pg)
        assert len(first.split(',')) == 4
        pg.locator('.lx-hero .lx-text-link').click(); pg.wait_for_timeout(600)
        types = []
        for k in range(4):
            types.append(solve(pg))
            assert pg.locator('#demo .lx-xp').inner_text().endswith('XP')
            pg.locator('#demo .lx-next').click()
            if w < 900 and k == 1: assert 'show' not in pg.locator('.lx-sticky').get_attribute('class'), 'sticky over demo'
        assert len(set(types)) == 4 and types[0] in ('listen', 'choose'), types
        assert pg.locator('#demo .lx-learned li').count() == 4
        assert 'mañana en el trabajo' in pg.locator('#demo').inner_text()
        assert '22 lecciones' in pg.locator('#demo').inner_text() and pg.locator('#demo .lx-locked').count() == 1
        pg.locator('[data-testid=demo-buy]').click(); pg.wait_for_selector('[role=dialog]'); pg.keyboard.press('Escape')
        # «Otra lección»: fresh set, no reload
        pg.locator('[data-testid=demo-again]').click()
        second = demo_set(pg)
        assert second != first and pg.locator(ST).get_attribute('data-type') in ('listen', 'choose')
        # a new page load gives a different set again
        pg.reload(); pg.wait_for_selector('.lx-hero')
        assert sorted(demo_set(pg).split(',')) != sorted(second.split(',')), 'two loads, same set'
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
        ctx.close()
    # two separate first visits (no stored history) still rotate: 6 fresh browsers, at least 3 different sets
    seen = set()
    for _ in range(6):
        c = b.new_context(viewport={'width': 390, 'height': 844}); q = c.new_page()
        q.goto(BASE + '/academy/trailer/'); q.wait_for_selector('[data-testid=demo]'); seen.add(demo_set(q)); c.close()
    assert len(seen) >= 3, seen
    # showExamples=false → invented reviews disappear entirely
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    def off(route):
        data = json.loads(route.fetch().text()); data['reviews']['showExamples'] = False
        route.fulfill(body=json.dumps(data), content_type='application/json')
    pg.route('**/products/english/product.json', off)
    pg.goto(BASE + '/academy/trailer/'); pg.wait_for_selector('.lx-hero')
    assert pg.locator('#resenas').count() == 0 and pg.locator('.lx-tag:not(.lx-tf-tag)').count() == 0 and pg.locator('.lx-pull').count() == 0
    pg.close()
    b.close()
print('academy-landing-browser ok')
