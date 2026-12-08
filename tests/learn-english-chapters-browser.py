# KELO English chapters 1–10 (rapid pace) played through the real UI on a 390x844 phone: every step answered,
# single-tap steps submit on the tap, correct answers auto-advance, talk-aloud turns, the simulation, the
# cliffhanger on the finish card, no horizontal overflow, progress saved. Needs: python3 -m http.server 8872 -d site
# Optional: KELO_SHOTS=/path saves screenshots of chapter 1 and of the new engines in chapter 6.
import json, os, re
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LESSONS = ROOT / 'site/academy/learn/lessons'
SHOTS = os.environ.get('KELO_SHOTS')
BASE = 'http://localhost:8872/academy/learn/'
INSTANT = {'timed-answer', 'listen-answer', 'picture-word', 'choice', 'listen-select', 'speed-listening', 'error-spot', 'minimal-pairs', 'hotspot', 'decision', 'true-false'}
def words(s): return [w for w in re.sub(r'[.,!?¿¡;:]+', ' ', s).split() if w]

def answer(page, ex):
    t = ex['type']; btn = lambda n: page.get_by_role('button', name=n, exact=True)
    if t in ('choice', 'listen-select', 'speed-listening', 'listen-answer', 'timed-answer'):
        page.get_by_role('radio', name=ex['options'][ex['answer']]).click()
    elif t == 'shadowing':
        btn('Lo dije bien').click(); return
    elif t == 'match':
        for l, r in ex['pairs']: btn(l).click(); btn(r).click()
    elif t == 'fill-blanks':
        for b in ex['blanks']: btn(next(w for w in ex['bank'] if w in b)).click()
    elif t == 'reconstruct':
        for w in words(ex['answer']): page.locator('.kl-bank .kl-tile', has_text=re.compile('^' + re.escape(w) + '$')).first.click()
    elif t == 'error-spot':
        for i in ex['errors']: page.locator('.kl-spot .kl-tile').nth(i).click()
    elif t == 'minimal-pairs':
        for r in ex['rounds']: page.locator('.kl-segment .kl-seg', has_text=re.compile('^' + re.escape(r[r['play']]) + '$')).click()
    elif t == 'classify':
        for it in ex['items']:
            page.locator('.kl-tile', has_text=re.compile('^' + re.escape(it['text']) + '$')).click()
            page.get_by_role('button', name='Poner en ' + ex['categories'][it['category']]).click()
    elif t == 'picture-word':
        page.locator('.kl-picture').nth(ex['answer']).click()
    elif t in ('translate', 'sentence-transform'):
        for w in words(ex['answer']): page.locator('.kl-bank .kl-tile:not(.used)', has_text=re.compile('^' + re.escape(w) + '$')).first.click()
    elif t == 'build-dialogue':
        for l in ex['lines']: page.locator('.kl-replies .kl-reply', has_text=l['who'] + ': ' + l['text']).click()
    elif t in ('chat-sim', 'mission', 'service-sim'):
        for turn in ex['turns']: btn(next(r['text'] for r in turn['replies'] if r['quality'] == 'best')).click()
        page.get_by_text('Conversación terminada').wait_for()
    elif t == 'call-sim':
        for turn in ex['turns']:
            page.locator('.kl-call-task', has_text=turn['task']).wait_for()
            page.get_by_role('textbox', name='Tu respuesta').fill(turn['model']); btn('Responder').click()
    if t not in INSTANT: page.get_by_role('button', name='Comprobar').click()

NEW = {'timed-answer', 'translate', 'build-dialogue', 'listen-answer', 'picture-word', 'sentence-transform', 'service-sim'}

def play(page, lesson, shots=False):
    page.goto(BASE + '#' + lesson['id']); page.locator('.kl-card-main').wait_for()
    assert page.locator('.kl-shell.kl-rapid').count() == 1
    steps, toasts, n = 0, 0, 0
    while page.locator('.kl-finish').count() == 0:
        card = page.locator('.kl-card-main'); ex_id = card.get_attribute('data-ex')
        ex = next(e for e in lesson['exercises'] if e['id'] == ex_id)
        steps += 1; assert steps <= len(lesson['exercises'])
        w = page.evaluate("document.documentElement.scrollWidth - innerWidth"); assert w <= 1, 'overflow %s at %s' % (w, ex_id)
        if shots and SHOTS:
            if ex['type'] in ('chat-sim', 'mission'): page.locator('.kl-reply').first.wait_for()
            if ex['type'] == 'call-sim': page.locator('.kl-call-task').first.wait_for()
            page.wait_for_timeout(650); n += 1
            page.screenshot(path=os.path.join(SHOTS, 'en-cap-01-%02d-%s.png' % (n, ex['type'])))
        if SHOTS and lesson['id'] == 'en-cap-10' and ex['type'] == 'mission' and steps:
            page.locator('.kl-reply').first.wait_for(); page.wait_for_timeout(500); page.screenshot(path=os.path.join(SHOTS, 'en-cap-10-boss.png'))
        if SHOTS and lesson['id'] == 'en-cap-06' and ex['type'] in NEW:
            if ex['type'] == 'service-sim': page.locator('.kl-reply').first.wait_for()
            page.wait_for_timeout(500 if ex['type'] != 'timed-answer' else 1200)
            page.screenshot(path=os.path.join(SHOTS, 'learn-type-%s.png' % ex['type']))
        answer(page, ex)
        page.locator('.kl-sheet.kl-toast').wait_for(timeout=4000); toasts += 1
        page.wait_for_function("id => !document.querySelector('.kl-card-main[data-ex=\"' + id + '\"]') || document.querySelector('.kl-finish')", arg=ex_id, timeout=3000)
    assert page.locator('.kl-next').inner_text() == lesson['chapter']['next']
    if lesson.get('certificate'):
        assert lesson['certificate']['title'] in page.locator('.kl-cert').inner_text(), 'certificate shown'
        if SHOTS: page.wait_for_timeout(650); page.screenshot(path=os.path.join(SHOTS, 'en-cap-10-certificate.png'))
    if shots and SHOTS: page.wait_for_timeout(650); page.screenshot(path=os.path.join(SHOTS, 'en-cap-01-finish.png'))
    return steps, toasts

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    page = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    errors = []; page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE); page.locator('.kl-lesson').first.wait_for()
    first = page.locator('.kl-lesson').nth(1 if page.locator('.kl-review').count() else 0).inner_text()
    assert 'CAPÍTULO 1' in first.upper(), first
    if SHOTS: page.wait_for_timeout(650); page.screenshot(path=os.path.join(SHOTS, 'en-chapters-home.png'))
    total = 0
    for n in range(1, 11):
        lesson = json.loads((LESSONS / ('en-cap-%02d.json' % n)).read_text())
        steps, toasts = play(page, lesson, shots=(n == 1))
        assert steps == toasts == len(lesson['exercises']); total += steps
    state = page.evaluate("JSON.parse(localStorage.getItem('kelo-academy-guest-v1'))")
    st = page.evaluate("JSON.parse(localStorage.getItem('kelo-academy-guest-v1'))")
    assert 'kelo-english-unidad-1' in st['learn']['certificates'], 'certificate saved'
    for n in range(1, 11): assert ('en-cap-%02d' % n) in state['learn']['lessons']
    assert not errors, errors
    b.close()
    print('PASS KELO English chapters 1–10 at 390x844: %d micro-steps, all auto-advanced, talk-aloud turns, simulations, cliffhangers, progress saved' % total)
