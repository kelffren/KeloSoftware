"""KELO Time Rush (/academy/time-rush/) on an iPhone viewport: starts on a tap, 45 s clock counts down without pausing,
a correct answer scores and raises the combo, a wrong answer shows the correction and the SAME item returns after exactly
one different question (Memory Loop), the boss appears after 12 answers, «Terminar» exits at any time, progress persists,
no console errors, no horizontal scroll. The clock is accelerated through the page's own performance.now (test only).
Modo Dark (experimental, fichas ficticias): one-button switch (remembered, and ?modo=dark|etico), same learning core
(correction + Memory Loop), slot spin per answer with near-miss, chest opened with coins, simulated leaderboard,
«una más» (tap and automatic countdown, cancellable), Ético-vs-Dark comparison table with per-mode metrics."""
import json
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
    # ───────── Modo Dark ─────────
    pg.goto(URL); pg.wait_for_selector('body[data-ready="1"]')
    assert pg.evaluate("document.body.dataset.mode") == 'etico'
    assert pg.locator('[data-testid=dark-intro]').is_hidden()
    pg.locator('[data-testid=mode-toggle]').tap()
    assert pg.evaluate("document.body.dataset.mode") == 'dark' and 'DARK' in pg.locator('[data-testid=mode-toggle]').inner_text()
    assert pg.locator('[data-testid=dark-intro]').is_visible()
    assert pg.evaluate("localStorage.getItem('kelo.timerush.mode')") == 'dark'
    pg.reload(); pg.wait_for_selector('body[data-ready="1"]')
    assert pg.evaluate("document.body.dataset.mode") == 'dark', 'mode not remembered'
    pg.goto(URL + '?modo=etico'); pg.wait_for_selector('body[data-ready="1"]'); assert pg.evaluate("document.body.dataset.mode") == 'etico'
    pg.goto(URL + '?modo=dark&semilla=7'); pg.wait_for_selector('body[data-ready="1"]'); assert pg.evaluate("document.body.dataset.mode") == 'dark'
    coins0 = int(pg.locator('#dkCoins').inner_text().replace('.', ''))
    pg.locator('[data-testid=chest]').tap()
    assert 'Cofre' in pg.locator('[data-testid=chest-out]').inner_text()
    assert int(pg.locator('#dkCoins').inner_text().replace('.', '')) != coins0
    pg.locator('[data-testid=start]').tap(); pg.wait_for_selector('#answers button')
    assert pg.locator('[data-testid=slot]').is_visible()
    # same learning core: correction + Memory Loop
    failed = pg.locator('#prompt').get_attribute('data-item')
    pg.locator('#answers button').nth((correct(pg) + 1) % 4).tap(); pg.wait_for_timeout(200)
    assert ' = ' in pg.locator('#feedback').inner_text()
    pg.wait_for_timeout(1500)
    pg.locator('#answers button').nth(correct(pg)).tap(); pg.wait_for_timeout(400)
    assert pg.locator('#prompt').get_attribute('data-item') == failed, 'Memory Loop differs in Dark'
    nears, kinds = 0, set()
    for _ in range(14):
        pg.locator('#answers button').nth(correct(pg)).tap()
        nears += pg.locator('[data-testid=slot]').get_attribute('data-near') == '1'
        kinds.add(pg.locator('[data-testid=slot]').get_attribute('data-kind')); pg.wait_for_timeout(320)
    assert nears >= 1, 'no near-miss in 14 spins'
    assert kinds & {'win', 'jackpot'}, kinds
    assert pg.evaluate('document.documentElement.scrollWidth') <= 390
    pg.wait_for_timeout(800)
    pg.screenshot(path=os.environ.get('SHOT_DIR', '/tmp') + '/dark-test-game.png')
    pg.locator('[data-testid=stop]').tap(); pg.wait_for_selector('[data-testid=end]:not([hidden])')
    assert pg.locator('[data-testid=again]').is_hidden() and pg.locator('[data-testid=one-more]').is_visible()
    assert 'SIMULADO' in pg.locator('.dk-h').inner_text() and 'Tú' in pg.locator('[data-testid=board]').inner_text()
    cmp = pg.locator('[data-testid=compare]').inner_text(); assert 'ÉTICO' in cmp and 'DARK' in cmp and 'Una más' in cmp
    pg.locator('[data-testid=one-more]').tap(); pg.wait_for_selector('#answers button')
    assert 'RONDA EXTRA' in pg.locator('[data-testid=dark-msg]').inner_text()
    pg.locator('[data-testid=stop]').tap(); pg.wait_for_selector('[data-testid=end]:not([hidden])')
    pg.wait_for_timeout(5600)  # automatic «una más» countdown
    assert pg.evaluate("document.getElementById('app').dataset.state") == 'play', 'auto una más did not start'
    pg.locator('[data-testid=stop]').tap(); pg.wait_for_selector('[data-testid=end]:not([hidden])')
    pg.locator('[data-testid=no-more]').tap(); pg.wait_for_timeout(5600)
    assert pg.evaluate("document.getElementById('app').dataset.state") == 'end', '«No, gracias» did not cancel'
    m = json.loads(pg.evaluate("localStorage.getItem('kelo.timerush.metrics.v1')"))
    assert m['dark']['sessions'] == 3 and m['dark']['oneMore'] == 2 and m['dark']['auto'] == 1, m
    assert m['etico']['sessions'] >= 2 and m['dark']['answers'] >= 16, m
    pg.locator('[data-testid=mode-toggle]').tap()
    assert pg.evaluate("document.body.dataset.mode") == 'etico' and pg.locator('[data-testid=dark-intro]').is_hidden() and pg.locator('#intro').is_visible()
    assert not errs, errs
    b.close()
print('time-rush-browser ok')
