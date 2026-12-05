# KeloLingo browser flow + layout. Needs: python3 -m http.server 8872 --directory site
from playwright.sync_api import sync_playwright
import os
B = 'http://localhost:8872'
CLIP = """() => { const w = document.documentElement.clientWidth; const bad = [];
  if (document.documentElement.scrollWidth > w + 1) bad.push('page scrollWidth ' + document.documentElement.scrollWidth);
  for (const n of document.querySelectorAll('.kl-app *')) { if (n.closest('.ku-confetti,dialog:not([open])')) continue; const r = n.getBoundingClientRect();
    if (r.width && (r.right > w + 1 || r.left < -1)) { const sc = n.closest('.kl-main,.kl-lesson-body'); if (!sc || sc.scrollWidth > sc.clientWidth + 1) bad.push((n.className && n.className.baseVal === undefined ? n.className : n.tagName) + ' ' + Math.round(r.left) + '-' + Math.round(r.right)); } }
  return bad.slice(0, 5); }"""
CORRECT = "async () => { const { COURSES } = await import('/lingo/content.mjs'); return COURSES.find(c => c.id === 'english').units[0].lessons.map(l => l.challenges.map(ch => ch.options.findIndex(o => o.correct))); }"
exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=exe, args=['--no-sandbox']) if exe else p.chromium.launch()
    errors = []
    for (w, h) in [(390, 844), (300, 420)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}); pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(B + '/lingo/'); pg.wait_for_selector('[data-course]')
        assert not pg.evaluate(CLIP), ('courses', w, pg.evaluate(CLIP))
        pg.locator('[data-course=english]').click(); pg.wait_for_selector('.ku-node')
        assert not pg.evaluate(CLIP), ('learn', w, pg.evaluate(CLIP))
        answers = pg.evaluate(CORRECT)
        # lesson 1: one wrong answer (lose a heart), then complete
        pg.locator('.ku-node-btn:not([disabled])').first.click(); pg.wait_for_selector('.kl-challenge')
        assert not pg.evaluate(CLIP), ('lesson', w, pg.evaluate(CLIP))
        pg.locator('.ku-option').nth((answers[0][0] + 1) % 3).click(); pg.get_by_role('button', name='Comprobar').click()
        pg.wait_for_selector('.kl-lesson-foot.is-wrong')
        assert pg.locator('.kl-lesson-head .ku-hearts').get_attribute('aria-label') == '4 de 5 vidas'
        pg.get_by_role('button', name='Reintentar').click()
        for i, ok in enumerate(answers[0]):
            pg.keyboard.press(str(ok + 1)); pg.keyboard.press('Enter'); pg.wait_for_selector('.kl-lesson-foot.is-correct')
            pg.get_by_role('button', name='Continuar').click()
        pg.wait_for_selector('.kl-finish'); assert 'Completaste' in pg.locator('.kl-finish h1').inner_text()
        assert not pg.evaluate(CLIP), ('finish', w, pg.evaluate(CLIP))
        pg.get_by_role('button', name='Continuar').click(); pg.wait_for_selector('.ku-node-current')
        assert pg.locator('.ku-node-done').count() == 1
        # lesson 2: drain hearts until the hearts modal shows, then refill in the shop with XP
        pg.locator('.ku-node-current .ku-node-btn').click(); pg.wait_for_selector('.kl-challenge')
        wrong = (answers[1][0] + 1) % 3
        for _ in range(4):
            pg.locator('.ku-option').nth(wrong).click(); pg.get_by_role('button', name='Comprobar').click(); pg.wait_for_selector('.kl-lesson-foot.is-wrong'); pg.get_by_role('button', name='Reintentar').click()
        assert pg.locator('.kl-lesson-head .ku-hearts').get_attribute('aria-label') == '0 de 5 vidas'
        pg.locator('.ku-option').nth(wrong).click(); pg.get_by_role('button', name='Comprobar').click()
        pg.wait_for_selector('dialog.kl-modal[open]'); assert 'sin vidas' in pg.locator('dialog.kl-modal').inner_text()
        pg.get_by_role('button', name='Ir a la tienda').click(); pg.wait_for_selector('.kl-shop-item')
        assert not pg.evaluate(CLIP), ('shop', w, pg.evaluate(CLIP))
        xp_before = int(pg.locator('.kl-top .ku-xp b').inner_text())
        pg.get_by_role('button', name='Recargar vidas por 10 XP').click()
        assert pg.locator('.kl-top .ku-hearts').get_attribute('aria-label') == '5 de 5 vidas'
        assert int(pg.locator('.kl-top .ku-xp b').inner_text()) == xp_before - 10
        for view in ['quests', 'leaderboard', 'author']:
            pg.get_by_role('button', name={'quests': 'Misiones', 'leaderboard': 'Ranking', 'author': 'Crear'}[view]).click(); pg.wait_for_timeout(150)
            assert not pg.evaluate(CLIP), (view, w, pg.evaluate(CLIP))
            if view == 'leaderboard': assert pg.locator('.ku-rank-row').count() == 1, 'leaderboard shows only the real local learner'
        # progress survives a reload
        pg.reload(); pg.wait_for_selector('.kl-top'); assert int(pg.locator('.kl-top .ku-xp b').inner_text()) == xp_before - 10
        ctx.close()
    # Academy tab mounts the same module
    pg = b.new_page(viewport={'width': 390, 'height': 844}); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(B + '/academy/'); pg.get_by_role('button', name='KeloLingo').first.click(); pg.wait_for_selector('.kl-embed.kl-app [data-course], .kl-embed.kl-app .ku-node')
    assert not errors, errors
    b.close()
print('PASS KeloLingo 390x844 + 300x420: courses, path, lesson (wrong answer costs a heart, keyboard 1-3/Enter, finish), hearts modal at 0, shop refill with XP, quests/ranking/crear without clipping, reload persistence, Academy tab')
