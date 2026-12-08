# «Inglés para Ganar Más» (t66u) on a 390x844 phone: ONE course card in Explorar (the three old cards are gone), the
# sales cover with the owner's exact text revealed line by line (and all at once with reduced motion), the $1 button
# starting the course without any checkout, one progress bar computed from progress saved BEFORE this feature (nothing
# migrated), the 30-day plan, and existing lessons (Academy, KELO Learn, cinematic episode, video) still opening.
# Needs: python3 -m http.server 8872 -d site. Optional: KELO_SHOTS=/path for screenshots.
import json, os, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = os.environ.get('KELO_SHOTS')
BASE = 'http://localhost:8872/academy/'
KEY = 'kelo-academy-guest-v1'
MODEL = json.loads(subprocess.check_output(['node', '-e', "import('./site/academy/ganar-mas-model.mjs').then(m=>console.log(JSON.stringify({cover:m.COVER,tracked:m.pathItems().filter(i=>i.tracked!==false).length,modules:m.MODULES.length})))"], cwd=ROOT))
COVER = MODEL['cover']
OLD = {'version': 1, 'lessons': {'english-sales/greeting': {'mastered': True, 'attempts': 1}}, 'notes': {}, 'bookmarks': {}, 'last': 'english-sales/greeting',
       'activityDays': [], 'practice': {}, 'reflections': {}, 'phrases': {}, 'episodes': {'t1e01': {'passed': True, 'bestGrade': 'A', 'xpAwarded': 30}},
       'learn': {'lessons': {'en-cap-01': {'mastered': True, 'best': 1, 'bestXp': 120, 'attempts': 1}, 'en-cap-02': {'mastered': False, 'best': 0.5, 'bestXp': 40, 'attempts': 1}}}}

def shot(page, name):
    if SHOTS: Path(SHOTS).mkdir(parents=True, exist_ok=True); page.screenshot(path=f'{SHOTS}/{name}.png')

def no_overflow(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'horizontal overflow'

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    errors = []
    # 1) new learner: one card, cover line by line, $1 starts the course
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page(); page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE); page.get_by_text('Explora cursos', exact=True).wait_for()
    card = page.get_by_role('region', name='Inglés para Ganar Más')
    card.wait_for()
    for gone in ['Entrenamiento interactivo', 'Inglés cinematográfico', 'Continúa aprendiendo']:
        assert page.get_by_role('region', name=gone).count() == 0, gone
    assert page.get_by_text('Serie interactiva', exact=True).count() == 0
    assert card.get_by_role('button').count() == 1 and card.get_by_role('button', name='Empezar').is_visible()
    assert card.get_by_role('progressbar').get_attribute('aria-valuenow') == '0'
    no_overflow(page); shot(page, 'ganar-mas-explore-card')
    card.get_by_role('button', name='Empezar').click()
    cover = page.get_by_role('region', name='Presentación de Inglés para Ganar Más'); cover.wait_for()
    for t in [COVER['eyebrow'], COVER['title'], COVER['tagline'], COVER['promise'], COVER['closing']]:
        assert cover.get_by_text(t, exact=True).is_visible(), t
    assert cover.get_by_role('button', name=COVER['cta']).is_visible()
    lines = cover.locator('.gm-line')
    assert lines.count() == len(COVER['story']) and lines.all_inner_texts() == COVER['story']
    page.wait_for_function("document.querySelectorAll('.gm-line.on').length>=2")
    on = page.locator('.gm-line.on').count(); assert on < len(COVER['story']), 'lines must appear one by one'
    shot(page, 'ganar-mas-cover-start')
    page.wait_for_function("document.querySelectorAll('.gm-line.on').length>=4"); shot(page, 'ganar-mas-cover-lines')
    cover.get_by_role('button', name='Ver todo').click()
    assert page.locator('.gm-line.on').count() == len(COVER['story'])
    no_overflow(page)
    page.evaluate("document.querySelector('.gm-story').scrollIntoView()"); page.wait_for_timeout(800); shot(page, 'ganar-mas-cover-story')
    url = page.url
    cover.get_by_role('button', name=COVER['cta']).click()
    page.get_by_role('heading', name='Inglés para Ganar Más', level=1).wait_for()
    assert page.url == url, 'no checkout: the $1 button only starts the course'
    meta = json.loads(page.evaluate("localStorage.getItem('kelo-ganar-mas-v1')")); assert meta['introSeen'] and meta['startedAt']
    assert page.get_by_role('progressbar', name='Progreso del curso').get_attribute('aria-valuenow') == '0'
    assert page.locator('.gm-module').count() == MODEL['modules']
    page.get_by_text('Ver los 30 días').click(); assert page.locator('.gm-day').count() == 30
    assert page.locator('.gm-day.today').inner_text().startswith('Día 1')
    no_overflow(page); shot(page, 'ganar-mas-course-new')
    # second visit: card opens the course directly (cover only the first time; still reachable from the course)
    page.goto(BASE); page.get_by_role('region', name='Inglés para Ganar Más').get_by_role('button').click()
    page.get_by_role('button', name='Ver presentación').wait_for()
    ctx.close()
    # 2) reduced motion: all lines at once
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    page = ctx.new_page(); page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE); page.get_by_role('region', name='Inglés para Ganar Más').get_by_role('button', name='Empezar').click()
    page.locator('.gm-cover').wait_for()
    assert page.locator('.gm-line.on').count() == len(COVER['story'])
    assert page.locator('.gm-line').last.evaluate('e=>getComputedStyle(e).opacity') == '1'
    ctx.close()
    # 3) progress saved before this feature: kept as is, counted in the one bar, lessons still open
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.add_init_script(f"if(!sessionStorage.getItem('seeded')){{localStorage.setItem('{KEY}',{json.dumps(json.dumps(OLD))});localStorage.setItem('kelo-ganar-mas-v1',JSON.stringify({{introSeen:true,startedAt:Date.now()-3*86400000}}));sessionStorage.setItem('seeded','1')}}")
    page = ctx.new_page(); page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE)
    card = page.get_by_role('region', name='Inglés para Ganar Más'); card.wait_for()
    expected = round(3 * 100 / MODEL['tracked'])
    assert card.get_by_role('progressbar').get_attribute('aria-valuenow') == str(expected)
    assert card.get_by_role('button', name='Continuar').is_visible()
    card.get_by_text('Siguiente: Precio y entrega', exact=False).wait_for()
    shot(page, 'ganar-mas-explore-progress')
    card.get_by_role('button', name='Continuar').click()
    page.get_by_text('3 de %d lecciones dominadas' % MODEL['tracked'], exact=False).wait_for()
    page.get_by_text('Ver los 30 días').click()
    assert page.locator('.gm-day.today').inner_text().startswith('Día 4')
    shot(page, 'ganar-mas-course-progress')
    saved = json.loads(page.evaluate(f"localStorage.getItem('{KEY}')"))
    assert saved['learn']['lessons'] == OLD['learn']['lessons'] and saved['lessons'] == OLD['lessons'] and saved['episodes'] == OLD['episodes'], 'saved progress must not change'
    # Academy lesson
    page.get_by_role('button', name='Saludar y preguntar', exact=False).click()
    page.get_by_role('heading', name='Saludar y preguntar', level=1).wait_for()
    # KELO Learn lesson (Continuar points at the first lesson not mastered, in course order)
    page.goto(BASE + '?view=ganar-mas')
    page.get_by_role('button', name='Continuar · Precio y entrega').wait_for()
    page.get_by_role('button', name='¿De dónde eres?', exact=False).click()
    page.wait_for_url('**/learn/#en-cap-02'); page.locator('.kl-card-main').wait_for()
    # cinematic episode + videos
    for name, sel in [('Episodio 1 · El cliente que entra', 'cinematic-english/'), ('Episodio 2 en video', 'video/episodio-02/')]:
        page.goto(BASE + '?view=ganar-mas'); page.get_by_role('button', name=name, exact=False).click()
        page.wait_for_url('**/' + sel); page.wait_for_load_state('load')
    ctx.close(); b.close()
    assert not errors, errors
print('PASS Inglés para Ganar Más 390x844: one course card (3 old cards gone), cover with the owner\'s text line by line + reduced motion, $1 starts the course without checkout, one progress bar from old progress (%d%%, nothing migrated), 30-day plan, Academy/Learn/episode/video lessons still open' % round(3*100/MODEL['tracked']))
