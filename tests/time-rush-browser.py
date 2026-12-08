"""KELO Time Rush (/academy/time-rush/) on an iPhone viewport: starts on a tap, 45 s clock counts down without pausing,
a correct answer scores and raises the combo, a wrong answer shows the correction and the SAME item returns after exactly
one different question (Memory Loop), the boss appears after 12 answers, «Terminar» exits at any time, progress persists,
no console errors, no horizontal scroll. The clock is accelerated through the page's own performance.now (test only)."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get('KELO_BASE', 'http://localhost:8872')
URL = BASE + '/academy/time-rush/'

def correct(pg):
    return int(pg.locator('#answers').get_attribute('data-answer'))

with sync_playwright() as p:
    exe = os.environ.get('CHROME')
    b = p.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    ctx = b.new_context(**p.devices['iPhone 13'])
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(URL); pg.wait_for_selector('body[data-ready="1"]')
    assert 'palabras y frases' in pg.locator('#progress').inner_text()
    pg.locator('[data-testid=start]').tap()
    pg.wait_for_selector('#answers button')
    t0 = float(pg.locator('#time').inner_text()); pg.wait_for_timeout(700); t1 = float(pg.locator('#time').inner_text())
    assert 43.5 < t1 < t0 <= 45.0, (t0, t1)
    # 1) correct answer → points, combo
    pg.locator('#answers button').nth(correct(pg)).tap(); pg.wait_for_timeout(350)
    assert int(pg.locator('#score').inner_text()) >= 100
    # 2) wrong answer → correction visible, clock keeps running, item returns after exactly one other question
    failed = pg.locator('#prompt').get_attribute('data-item')
    wrong = (correct(pg) + 1) % 4
    before = float(pg.locator('#time').inner_text())
    pg.locator('#answers button').nth(wrong).tap(); pg.wait_for_timeout(200)
    assert ' = ' in pg.locator('#feedback').inner_text()
    assert pg.locator('#answers button.ok').count() == 1 and pg.locator('#answers button.bad').count() == 1
    pg.wait_for_timeout(1500)
    assert float(pg.locator('#time').inner_text()) < before - 1.4, 'clock paused during correction'
    middle = pg.locator('#prompt').get_attribute('data-item'); assert middle != failed, 'repeated immediately'
    pg.locator('#answers button').nth(correct(pg)).tap(); pg.wait_for_timeout(400)
    assert pg.locator('#prompt').get_attribute('data-item') == failed, 'Memory Loop: failed item did not return after one question'
    assert 'RECUPERA' in pg.locator('#mode').inner_text()
    pg.locator('#answers button').nth(correct(pg)).tap(); pg.wait_for_timeout(350)
    assert 'RECUPERADA' in pg.locator('#feedback').inner_text() or not pg.locator('#shield').is_hidden()
    # 3) play on: boss after 12 answers, combo multiplier rises
    for _ in range(10):
        pg.locator('#answers button').nth(correct(pg)).tap(); pg.wait_for_timeout(300)
    assert not pg.locator('#boss').is_hidden(), 'boss'
    assert pg.locator('#multi').inner_text() != '×1'
    assert pg.evaluate('document.documentElement.scrollWidth') <= 390
    # 4) free exit
    pg.locator('[data-testid=stop]').tap(); pg.wait_for_selector('[data-testid=end]:not([hidden])')
    assert 'aciertos' in pg.locator('#stats').inner_text()
    # 5) persistence: reload keeps memory and record
    pg.reload(); pg.wait_for_selector('body[data-ready="1"]')
    assert 'vistas 0' not in pg.locator('#progress').inner_text()
    assert int(pg.locator('#best').inner_text()) > 0
    # 6) the clock ends the session by itself at 45 s (fast-forward performance.now)
    pg.evaluate("(() => { const real = performance.now.bind(performance); let skew = 0; performance.now = () => real() + skew; window.__skip = ms => skew += ms; })()")
    pg.locator('[data-testid=start]').tap(); pg.wait_for_selector('#answers button')
    pg.evaluate('window.__skip(46000)'); pg.wait_for_selector('[data-testid=end]:not([hidden])', timeout=3000)
    assert not errs, errs
    b.close()
print('time-rush-browser ok')
