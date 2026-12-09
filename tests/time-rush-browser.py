"""KELO Time Rush (/academy/time-rush/) on an iPhone viewport: starts on a tap, 45 s clock counts down without pausing,
a correct answer scores and raises the combo, a wrong answer shows the correction and the SAME item returns after exactly
one different question (Memory Loop), the boss appears after 12 answers, «Terminar» exits at any time, progress persists,
no console errors, no horizontal scroll. The clock is accelerated through the page's own performance.now (test only).
Modo Dark (experimental, fichas ficticias): one-button switch (remembered, and ?modo=dark|etico), same learning core
(correction + Memory Loop), slot spin per answer with near-miss, chest opened with coins, simulated leaderboard,
«una más» (tap and automatic countdown, cancellable), Ético-vs-Dark comparison table with per-mode metrics.
v3 (t82u): lives, daily wheel, tabs, boosters, skins, resume, in-page reminder, smart pause, frenzy + double or nothing, ticker."""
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
    assert pg.evaluate('document.documentElement.scrollHeight') <= pg.evaluate('innerHeight') + 2, 'dark intro («Jugar» tab) overflows the iPhone screen'
    pg.locator('[data-testid=tab-chests]').tap(); assert 'garantizada' in pg.locator('[data-testid=odds]').inner_text()
    pg.locator('[data-testid=chest]').tap(); pg.wait_for_timeout(300)
    assert pg.locator('[data-testid=chest-out]').get_attribute('class').endswith('reveal'), 'slow reveal (n.º 30)'
    pg.wait_for_timeout(1200)
    assert 'Cofre' in pg.locator('[data-testid=chest-out]').inner_text()
    assert int(pg.locator('#dkCoins').inner_text().replace('.', '')) != coins0
    pg.locator('[data-testid=sheet-close-chests]').tap()
    pg.locator('[data-testid=start]').tap(); pg.wait_for_selector('#answers button')
    assert pg.locator('[data-testid=slot]').is_visible()
    # v2 (t81u): visible chest bar, 3 session goals, live rank, everything fits one iPhone screen
    assert 'ranuras' in pg.locator('[data-testid=chest-bar]').inner_text() and pg.locator('[data-testid=lines] i').count() == 5
    assert pg.locator('[data-testid=goals] b').count() == 4 and 'Puesto' in pg.locator('[data-testid=rank]').inner_text(), pg.locator('[data-testid=rank]').inner_text()
    assert '☆' in pg.locator('[data-testid=stars-live]').inner_text()
    assert pg.evaluate('document.documentElement.scrollHeight') <= pg.evaluate('innerHeight') + 2, 'dark game overflows the iPhone screen'
    # 1) welcome prize: the FIRST correct answer pays +150 within ~1 s
    c0 = int(pg.locator('#dkCoinsG').inner_text().replace('.', ''))
    pg.locator('#answers button').nth(correct(pg)).tap(); pg.wait_for_timeout(1300)
    assert 'REGALO DE BIENVENIDA' in pg.locator('[data-testid=dark-msg]').inner_text(), pg.locator('[data-testid=dark-msg]').inner_text()
    assert int(pg.locator('#dkCoinsG').inner_text().replace('.', '')) >= c0 + 140
    assert pg.locator('[data-testid=slot]').get_attribute('data-tier') == 'mega'
    assert int(pg.locator('#dkChestL').inner_text().split('/')[0].split()[-1]) >= 80 or 'listo' in pg.locator('#dkChestL').inner_text()
    pg.wait_for_timeout(500)
    # same learning core: correction + Memory Loop
    failed = pg.locator('#prompt').get_attribute('data-item')
    pg.locator('#answers button').nth((correct(pg) + 1) % 4).tap(); pg.wait_for_timeout(200)
    assert ' = ' in pg.locator('#feedback').inner_text()
    pg.wait_for_timeout(1500)
    pg.locator('#answers button').nth(correct(pg)).tap(); pg.wait_for_timeout(400)
    assert pg.locator('#prompt').get_attribute('data-item') == failed, 'Memory Loop differs in Dark'
    nears, kinds, tiers = 0, set(), set()
    for _ in range(40):
        if pg.locator('[data-testid=end]').is_visible(): break
        pg.locator('#answers button').nth(correct(pg)).tap()
        nears += pg.locator('[data-testid=slot]').get_attribute('data-near') == '1'
        kinds.add(pg.locator('[data-testid=slot]').get_attribute('data-kind')); tiers.add(pg.locator('[data-testid=slot]').get_attribute('data-tier')); pg.wait_for_timeout(320)
        if nears and len(tiers) >= 3: break
    assert nears >= 1, 'no near-miss in 40 spins'
    assert kinds & {'win', 'jackpot'}, kinds
    assert len(tiers) >= 3, ('celebration tiers should vary', tiers)
    assert any('✓' in b.inner_text() for b in pg.locator('[data-testid=goals] b').all()), 'no session goal completed after ~40 answers'
    kinds_t = set()
    for _ in range(14):
        kinds_t.add(pg.locator('[data-testid=rank]').get_attribute('data-kind')); pg.wait_for_timeout(500)
    assert len(kinds_t) >= 3, ('ticker rotates rank/ghost/rival/league/zone/challenge', kinds_t)
    assert pg.evaluate('document.documentElement.scrollHeight') <= pg.evaluate('innerHeight') + 2, ('dark game overflows after playing', pg.evaluate("[...document.querySelectorAll('#game *, body > *')].filter(e => e.getBoundingClientRect().bottom > innerHeight + 2).map(e => (e.id || e.className) + ':' + Math.round(e.getBoundingClientRect().bottom)).slice(0, 12)"))
    assert pg.evaluate('document.documentElement.scrollWidth') <= 390
    pg.wait_for_timeout(800)
    pg.screenshot(path=os.environ.get('SHOT_DIR', '/tmp') + '/dark-test-game.png')
    pg.locator('[data-testid=stop]').tap(); pg.wait_for_selector('[data-testid=end]:not([hidden])')
    assert pg.locator('[data-testid=again]').is_hidden() and pg.locator('[data-testid=one-more]').is_visible()
    assert 'cofre' in pg.locator('[data-testid=end-goal]').inner_text().lower() and 'Hoy' in pg.locator('[data-testid=hat]').inner_text()
    assert 'CADENA' in pg.locator('[data-testid=one-more]').inner_text()
    if pg.locator('[data-testid=ready-chest-e]').is_visible():
        pg.locator('[data-testid=ready-chest-e]').tap(); pg.wait_for_timeout(200); assert 'Cofre' in pg.locator('#dkChestOutE').inner_text()
    assert 'SIMULADO' in pg.locator('.dk-h').inner_text() and 'Tú' in pg.locator('[data-testid=board]').inner_text()
    assert '★' in pg.locator('[data-testid=stars]').inner_text() or '☆' in pg.locator('[data-testid=stars]').inner_text()
    assert pg.locator('[data-testid=rival]').inner_text() and 'fantasma' in pg.locator('[data-testid=ghost]').inner_text()
    assert '❤' in pg.locator('[data-testid=lives-e]').inner_text() or '🖤' in pg.locator('[data-testid=lives-e]').inner_text()
    you = pg.locator('[data-testid=board] li.you').count() + pg.locator('[data-testid=board] li.tight').count(); assert you >= 1
    pg.locator('[data-testid=share]').tap(); pg.wait_for_timeout(150); assert '✓' in pg.locator('[data-testid=share]').inner_text()
    assert '🟩' in pg.locator('[data-testid=share]').get_attribute('data-text')
    cmp = pg.locator('[data-testid=compare]').inner_text(); assert 'ÉTICO' in cmp and 'DARK' in cmp and 'Una más' in cmp
    pg.locator('[data-testid=one-more]').tap(); pg.wait_for_selector('#answers button')
    assert 'CADENA ×1' in pg.locator('[data-testid=dark-msg]').inner_text() or 'HAT-TRICK' in pg.locator('[data-testid=dark-msg]').inner_text()
    pg.locator('[data-testid=stop]').tap(); pg.wait_for_selector('[data-testid=end]:not([hidden])')
    pg.wait_for_timeout(5600)  # automatic «una más» countdown
    assert pg.evaluate("document.getElementById('app').dataset.state") == 'play', 'auto una más did not start'
    pg.locator('[data-testid=stop]').tap(); pg.wait_for_selector('[data-testid=end]:not([hidden])')
    pg.locator('[data-testid=no-more]').tap(); pg.wait_for_timeout(5600)
    assert pg.evaluate("document.getElementById('app').dataset.state") == 'end', '«No, gracias» did not cancel'
    m = json.loads(pg.evaluate("localStorage.getItem('kelo.timerush.metrics.v1')"))
    assert m['dark']['sessions'] == 3 and m['dark']['oneMore'] == 2 and m['dark']['auto'] == 1, m  # (read before the golden-round check below)
    assert m['etico']['sessions'] >= 2 and m['dark']['answers'] >= 8 and m['dark']['visits'] >= 1 and m['dark']['visitMs'] > 0, m
    cmp = pg.locator('[data-testid=compare]').inner_text(); assert 'Rondas por visita' in cmp and 'Duración media de visita' in cmp and 'Memoria demostrada' in cmp
    pg.locator('[data-testid=mode-toggle]').tap()
    assert pg.evaluate("document.body.dataset.mode") == 'etico' and pg.locator('[data-testid=dark-intro]').is_hidden() and pg.locator('#intro').is_visible(), (pg.evaluate("document.body.dataset.mode"), pg.locator('[data-testid=dark-intro]').is_hidden(), pg.locator('#intro').is_visible(), errs)
    # golden final round (last 5 s) via the test clock, only in Dark; Ético never shows dark UI
    pg.goto(URL + '?modo=dark&semilla=3'); pg.wait_for_selector('body[data-ready="1"]')
    pg.evaluate("(() => { const real = performance.now.bind(performance); let skew = 0; performance.now = () => real() + skew; window.__skip = ms => skew += ms; })()")
    pg.locator('[data-testid=start]').tap(); pg.wait_for_selector('#answers button')
    for _ in range(3):
        pg.locator('#answers button').nth(correct(pg)).tap(); pg.wait_for_timeout(400)
    pg.evaluate('window.__skip(35500)'); pg.wait_for_function("document.body.classList.contains('dk-frenzy')", timeout=3000); pg.wait_for_timeout(120)
    assert 'FRENES' in pg.locator('[data-testid=flash]').inner_text(), pg.locator('[data-testid=flash]').inner_text()
    assert pg.locator('[data-testid=double]').is_visible(), 'double or nothing in the last 10 s'
    d, r = pg.locator('[data-testid=double]').bounding_box(), pg.locator('.tr-reels').bounding_box()
    assert d['y'] + d['height'] <= r['y'] or d['y'] >= r['y'] + r['height'], 'double or nothing does not overlap ES/EN/OÍDO (t83u)'
    assert pg.evaluate('document.documentElement.scrollHeight') <= pg.evaluate('innerHeight') + 2, 'frenzy game fits (t83u)'
    pg.locator('[data-testid=double]').tap(); pg.wait_for_timeout(150)
    assert 'DOBLE' in pg.locator('[data-testid=dark-msg]').inner_text() or 'NADA' in pg.locator('[data-testid=dark-msg]').inner_text()
    pg.evaluate('window.__skip(5000)'); pg.wait_for_function("document.body.classList.contains('dk-final')", timeout=3000)
    assert 'DORADA' in pg.locator('[data-testid=dark-msg]').inner_text()
    pg.evaluate('window.__skip(6000)'); pg.wait_for_selector('[data-testid=end]:not([hidden])', timeout=3000)
    assert not pg.evaluate("document.body.classList.contains('dk-final')") and not pg.evaluate("document.body.classList.contains('dk-frenzy')")
    # ───────── Modo Dark v3 (t82u): the other 39 functions ─────────
    seed = "(() => { const d = JSON.parse(localStorage.getItem('kelo.timerush.dark.v1') || '{}'); Object.assign(d, %s); localStorage.setItem('kelo.timerush.dark.v1', JSON.stringify(d)); })()"
    today = "Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5)"
    # n.º 34 lives: no life → the round does not start; refill with fichas
    pg.evaluate(seed % "{ lives: 0, lifeAt: Date.now(), coins: 20000 }")
    pg.goto(URL + '?modo=dark&semilla=11'); pg.wait_for_selector('body[data-ready="1"]')
    assert '🖤🖤🖤🖤🖤' in pg.locator('[data-testid=lives]').inner_text()
    pg.locator('[data-testid=start]').tap(); pg.wait_for_timeout(300); assert pg.evaluate("document.getElementById('app').dataset.state") == 'intro', 'started without lives'
    pg.locator('[data-testid=refill]').tap(); assert '❤️❤️❤️❤️❤️' in pg.locator('[data-testid=lives]').inner_text()
    # n.º 31 daily wheel (once a day)
    pg.locator('[data-testid=wheel-btn]').tap(); pg.locator('[data-testid=wheel-go]').tap(); pg.wait_for_timeout(2900)
    assert 'fichas' in pg.locator('[data-testid=wheel-out]').inner_text(); pg.locator('[data-testid=wheel-close]').tap()
    assert pg.locator('[data-testid=wheel-btn]').is_disabled()
    # progress tab (path, pass, league, garden) and shop (n.º 48)
    pg.locator('[data-testid=tab-prog]').tap(); pg.wait_for_timeout(200)
    for k, w in [('path', 'Camino'), ('pass', 'Pase'), ('league', 'Liga'), ('garden', 'Jard')]: assert w in pg.locator(f'[data-testid={k}]').inner_text(), k
    pg.locator('[data-testid=sheet-close-prog]').tap(); pg.wait_for_timeout(200)
    pg.locator('[data-testid=tab-shop]').tap(); pg.locator('[data-testid=skin-espacio]').tap(); assert '✓' in pg.locator('[data-testid=skin-espacio]').inner_text()
    pg.locator('[data-testid=sheet-close-shop]').tap(); pg.wait_for_timeout(200)
    assert pg.locator('#dkScrim').is_hidden() and pg.locator('.dk-sheet:not([hidden])').count() == 0, 'sheets close (t83u)'
    # n.º 27 booster: shield bought before the round
    pg.locator('[data-testid=booster-shield]').tap(); c0 = int(pg.locator('#dkCoins').inner_text().replace('.', ''))
    pg.locator('[data-testid=start]').tap(); pg.wait_for_selector('#answers button')
    assert not pg.locator('#shield').is_hidden(), 'booster shield'
    classic = set()
    for _ in range(8):
        pg.locator('#answers button').nth(correct(pg)).tap(); pg.wait_for_timeout(700)
        classic |= {s for s in ['🍒', '🍋', '🔔', '⭐', '💎'] if s in pg.locator('[data-testid=slot]').inner_text()}
    assert not classic, ('space skin on the reels', classic)
    # n.º 17: leave early → «ronda a medias» resumes with ×2
    pg.locator('[data-testid=stop]').tap(); pg.wait_for_selector('[data-testid=end]:not([hidden])'); pg.locator('[data-testid=no-more]').tap()
    pg.evaluate(seed % "{ roundsTotal: 9, streak: 4, lastDay: %s - 1, remindDay: null }" % today)
    pg.goto(URL + '?modo=dark&semilla=12'); pg.wait_for_selector('body[data-ready="1"]')
    assert 'racha de 4' in pg.locator('[data-testid=remind]').inner_text(), 'in-page streak reminder (n.º 35)'
    assert pg.locator('[data-testid=resume]').is_visible(); pg.locator('[data-testid=resume]').tap(); pg.wait_for_selector('#answers button'); pg.wait_for_timeout(200)
    assert 'RETOMADA' in pg.locator('[data-testid=flash]').inner_text(), pg.locator('[data-testid=flash]').inner_text()
    pg.locator('[data-testid=stop]').tap(); pg.wait_for_selector('[data-testid=end]:not([hidden])')
    assert pg.locator('[data-testid=pause]').is_visible(), 'smart pause every 10 rounds (n.º 49)'
    pg.locator('[data-testid=pause]').tap(); assert 'Buen cierre' in pg.locator('[data-testid=news]').inner_text()
    pg.wait_for_timeout(5600); assert pg.evaluate("document.getElementById('app').dataset.state") == 'end', 'pause must cancel the automatic «una más»'
    assert pg.evaluate('document.documentElement.scrollWidth') <= 390
    pg.goto(URL + '?modo=etico'); pg.wait_for_selector('body[data-ready="1"]'); pg.locator('[data-testid=start]').tap(); pg.wait_for_selector('#answers button')
    assert pg.locator('[data-testid=chest-bar]').is_hidden() and pg.locator('[data-testid=goals]').is_hidden() and pg.locator('[data-testid=rank]').is_hidden()
    pg.locator('[data-testid=stop]').tap()
    assert not errs, errs
    b.close()
print('time-rush-browser ok')
