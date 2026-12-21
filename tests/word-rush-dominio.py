"""Prueba móvil con el sitio servido desde site/. Ejecutar con Playwright."""
import os
from playwright.sync_api import sync_playwright

url = os.getenv('KELO_BASE', 'http://127.0.0.1:8898') + '/word-rush/'
with sync_playwright() as pw:
    engine = os.getenv('ENGINE', 'chromium')
    browser = getattr(pw, engine).launch(**({'executable_path':os.getenv('CHROME','/usr/bin/chromium')} if engine == 'chromium' else {}))
    page = browser.new_page(viewport={'width':375, 'height':710}, has_touch=True, reduced_motion='reduce' if engine=='webkit' else 'no-preference')
    page.set_default_timeout(5500)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(url, wait_until='domcontentloaded')
    run = page.evaluate
    tap = page.tap
    assert run("""W.length===721 && W.every(w=>wrPrompt(w) && [true,false].every(f=>wrPieces(w[0],f).join('')===w[0]))""")
    assert run("wrPrompt(['be','','ser','','Because I can be there.'])")== 'Because I can _____ there.'
    run("startSession(W.find(w=>w[0]==='relationship'));ses.mtNext=50")
    page.wait_for_timeout(1600)
    def snap(name):
        if os.getenv('SHOTS'):
            page.screenshot(path=os.getenv('SHOTS')+'/'+name+'.png')
    snap('WordRush')
    tap('#hearSlow')
    tap('#example')
    tap('#go')
    def advance():
        page.wait_for_selector('.tapnext')
        page.wait_for_timeout(125)
        tap('.tapnext', force=True)
    def select(word):
        page.get_by_text(word, exact=True).and_(page.locator('.opt-word,.optbody')).first.tap()
    page.locator('.opt').filter(has_not_text='relationship').first.tap()
    advance()
    assert run("queue.at(-2).retry && queue.at(-1).type==='boss'")
    for idx,piece in enumerate(run("wrPieces(focus[0],false)")):
        if idx==2:
            page.wait_for_timeout(350)
            snap('Taller')
        page.locator('.wr-pad').get_by_text(piece, exact=True).tap()
    advance()
    page.locator('.opt').nth(0 if 'relación' in page.inner_text('.q') else 1).tap()
    advance()
    page.locator('.tile').first.tap()
    tap('#ans')
    assert not page.locator('.tile.used').count()
    for word in ['We','have','a','good','relationship']:
        page.locator('.tile').get_by_text(word, exact=True).first.tap()
    advance()
    select('RELATIONSHIP')
    advance()
    for _ in range(2):
        select('relationship')
        advance()
    tap('#go')
    select('relación')
    page.wait_for_selector('.opt-word')
    assert 'RELATIONSHIP' not in page.inner_text('.kicker')
    select('RELATIONSHIP')
    page.wait_for_selector('.wr-pad')
    assert not run('S.done.length')
    run('ses.answers=19')  # el último golpe válido gana incluso en el límite
    for letter in 'relationship':
        page.locator('.wr-pad').get_by_text(letter, exact=True).tap()
    page.wait_for_selector('#chest')
    assert run("S.done.includes('relationship') && S.reviews.relationship.due>Date.now()")
    run("S.reviews.relationship.due=1;save()")
    page.reload(wait_until='domcontentloaded')
    tap('.wr-review')
    assert run("focus[0]==='relationship'")
    assert run("wrSchedule(focus);S.reviews.relationship.level===1")
    assert not errors, errors
    print(engine, 'OK · 721 palabras, recuperación, deshacer, jefe, repaso')
    browser.close()
