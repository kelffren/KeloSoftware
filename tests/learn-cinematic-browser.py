# KELO Learn × Cinematic English on a 390x844 phone: the 14 scenes of episode 1 played as a rapid lesson
# (cinematic-scene), the countdown, wrong answer = story consequence, and the ONE XP counter: a progress saved
# BEFORE this feature (Academy lesson + cinematic episode) is kept, and Academy ("Mi aprendizaje") and the trainer
# show the same total. Needs: python3 -m http.server 8872 -d site. Optional: KELO_SHOTS=/path for screenshots.
import json, os, re
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = os.environ.get('KELO_SHOTS')
BASE = 'http://localhost:8872/academy/'
lesson = json.loads((ROOT / 'site/academy/learn/lessons/en-cine-ep01.json').read_text())
KEY = 'kelo-academy-guest-v1'
OLD = {'version': 1, 'lessons': {'ventas-practicas/diagnostico': {'mastered': True}}, 'notes': {}, 'bookmarks': {}, 'last': None, 'activityDays': [], 'practice': {}, 'reflections': {}, 'phrases': {},
       'episodes': {'t1e01': {'passed': True, 'xpAwarded': 10, 'bestGrade': 'A'}}}  # shape saved by PR #125 before the trainer existed

def shot(page, name):
    if SHOTS: page.wait_for_timeout(500); page.screenshot(path=os.path.join(SHOTS, name))

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    page = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    errors = []; page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE + 'learn/'); page.evaluate("([k, v]) => localStorage.setItem(k, v)", [KEY, json.dumps(OLD)]); page.reload()
    page.locator('.kl-summary').wait_for()
    first = page.locator('.kl-summary .kl-stat').first.inner_text()
    assert first.startswith('20 XP'), 'old progress kept: ' + first  # 10 Academy lesson + 10 episode, 0 trainer
    page.locator('.kl-lesson').first.wait_for()
    assert page.locator('.kl-lesson', has_text='Episodio 1').count() >= 1, 'episode lesson listed'
    page.goto(BASE + 'learn/#' + lesson['id']); page.locator('.kl-card-main').wait_for()
    assert page.locator('.kl-shell.kl-rapid').count() == 1
    steps = 0; wrong_done = False
    while page.locator('.kl-finish').count() == 0:
        ex_id = page.locator('.kl-card-main').get_attribute('data-ex'); ex = next(e for e in lesson['exercises'] if e['id'] == ex_id); steps += 1
        assert steps <= len(lesson['exercises']) + 1
        assert page.evaluate("document.documentElement.scrollWidth - innerWidth") <= 1, 'overflow at ' + ex_id
        if ex.get('seconds'): assert page.locator('.kl-timer').count() == 1, 'countdown'
        if ex_id == 'e01': assert 'bronx' in page.locator('.kl-cine-place').inner_text().lower(), page.locator('.kl-card-main').inner_text()
        if ex.get('dialogue') and not SHOTS is None and steps == 3: shot(page, 'learn-type-cinematic-scene.png')
        if steps == 2 and not wrong_done:  # one deliberate mistake: the story consequence must show
            w = (ex['answer'] + 1) % len(ex['options']); page.get_by_role('radio', name=ex['options'][w]).click()
            page.locator('.kl-sheet').wait_for(); assert ex['consequences'][w] in page.locator('.kl-sheet').inner_text(), 'consequence shown'
            shot(page, 'learn-cinematic-wrong-consequence.png'); wrong_done = True
            page.get_by_role('button', name=re.compile('Continuar|Entendido|Siguiente', re.I)).first.click(); continue
        page.get_by_role('radio', name=ex['options'][ex['answer']]).click()
        page.locator('.kl-sheet.kl-toast').wait_for(timeout=4000)
        page.wait_for_function("id => !document.querySelector('.kl-card-main[data-ex=\"' + id + '\"]') || document.querySelector('.kl-finish')", arg=ex_id, timeout=3000)
    shot(page, 'learn-cinematic-finish.png')
    st = page.evaluate("JSON.parse(localStorage.getItem('%s'))" % KEY)
    assert 'en-cine-ep01' in st['learn']['lessons'] and st['episodes']['t1e01']['xpAwarded'] == 10 and st['lessons'], 'nothing lost'
    best = st['learn']['lessons']['en-cine-ep01']['bestXp']; assert best > 0
    page.goto(BASE + 'learn/'); page.locator('.kl-summary').wait_for()
    trainer = page.locator('.kl-summary .kl-stat').first.inner_text(); assert trainer.startswith('%d XP' % (20 + best)), trainer
    page.goto(BASE); page.get_by_role('button', name='Mi aprendizaje').click()
    page.get_by_text('un solo contador').wait_for(); text = page.locator('.level-card').inner_text()
    assert ('%d XP' % (20 + best)) in text and ('%d XP de Entrenamiento' % best) in text, text
    shot(page, 'academy-xp-unified.png')
    assert not errors, errors
    b.close()
    print('PASS KELO Learn × Cinematic English at 390x844: %d scenes with countdown, consequence on a mistake, old progress kept, one XP counter (%d XP) in Academy and trainer' % (steps, 20 + best))
