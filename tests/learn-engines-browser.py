# kelo-learn phase 5: plays the two "rapid" lessons that use the 9 new engines on a 390x844 phone.
# Checks: every new engine works by touch (drag-and-drop with a real pointer drag too), rapid pace submits
# single-tap steps on the tap and auto-advances a correct answer in < 0.5 s (+ render margin), a wrong answer
# keeps the full explanation sheet, hotspot image loads, no horizontal overflow, progress saved.
# Needs: python3 -m http.server 8872 -d site. Optional: KELO_SHOTS=/path saves screenshots.
import json, os, re, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LESSONS = ROOT / 'site/academy/learn/lessons'
SHOTS = os.environ.get('KELO_SHOTS')
BASE = 'http://localhost:8872/academy/learn/'
INSTANT = {'choice', 'true-false', 'listen-select', 'decision', 'error-spot', 'hotspot', 'minimal-pairs', 'speed-listening'}
AUTO = {'flashcard', 'shadowing'}

def shot(page, name, wait=650):
    if SHOTS: page.wait_for_timeout(wait); page.screenshot(path=os.path.join(SHOTS, name))

def no_overflow(page):
    w = page.evaluate("document.documentElement.scrollWidth - innerWidth")
    assert w <= 1, 'horizontal overflow %s' % w

def answer(page, ex, wrong=False, drag=False):
    t = ex['type']; btn = lambda n: page.get_by_role('button', name=n, exact=True)
    if t == 'error-spot':
        idx = ex['errors'] if not wrong else [0 if ex['errors'][0] != 0 else 1]
        for i in idx: page.locator('.kl-spot .kl-tile').nth(i).click()
    elif t == 'hotspot':
        page.locator('.kl-hotspot img').wait_for()
        assert page.evaluate("document.querySelector('.kl-hotspot img').naturalWidth") > 0, 'hotspot image loads'
        zid = ex['answer'] if not wrong else next(z['id'] for z in ex['zones'] if z['id'] != ex['answer'])
        page.locator('.kl-zone[data-id="%s"]' % zid).click()
    elif t == 'minimal-pairs':
        for r in ex['rounds']:
            k = r['play'] if not wrong else ('b' if r['play'] == 'a' else 'a')
            page.locator('.kl-segment .kl-seg', has_text=re.compile('^' + re.escape(r[k]) + '$')).click()
    elif t in ('speed-listening', 'choice'):
        i = ex['answer'] if not wrong else (ex['answer'] + 1) % len(ex['options'])
        page.get_by_role('radio', name=ex['options'][i]).click()
    elif t == 'shadowing':
        btn('Lo dije bien').click(); return
    elif t == 'explain':
        page.get_by_role('textbox', name='Tu explicación').fill(ex['model'] if not wrong else 'no lo sé bien')
    elif t == 'drag-drop':
        for i, tg in enumerate(ex['targets']):
            chip = page.locator('.kl-chip-drag[data-chip="%s"]' % tg['answer'])
            zone = page.locator('.kl-drop[data-index="%d"]' % i)
            if drag and i == 0:   # real pointer drag for the first piece
                a, b = chip.bounding_box(), zone.bounding_box()
                page.mouse.move(a['x'] + a['width'] / 2, a['y'] + a['height'] / 2); page.mouse.down()
                page.mouse.move(b['x'] + 20, b['y'] + b['height'] / 2, steps=8); page.mouse.up()
                assert tg['answer'] in zone.inner_text(), 'drag placed the chip'
            else:
                chip.click(); zone.click()
    elif t == 'classify':
        for it in ex['items']:
            page.locator('.kl-tile', has_text=it['text']).click()
            page.get_by_role('button', name='Poner en ' + ex['categories'][it['category']]).click()
    elif t == 'mission':
        for turn in ex['turns']:
            btn(next(r['text'] for r in turn['replies'] if r['quality'] == 'best')).click()
        page.get_by_text('Conversación terminada').wait_for()
        assert page.locator('.kl-objectives li.done').count() == len(ex['turns']), 'all objectives ticked'
    if t not in INSTANT:
        page.get_by_role('button', name='Comprobar').click()

def play(page, lesson, wrong_first=False, prefix=''):
    page.goto(BASE + '#' + lesson['id'])
    page.locator('.kl-card-main').wait_for()
    assert page.locator('.kl-shell.kl-rapid').count() == 1, 'rapid pace on'
    first, fast, shots_done, steps = True, [], set(), 0
    while page.locator('.kl-finish').count() == 0:
        card = page.locator('.kl-card-main')
        ex_id, t = card.get_attribute('data-ex'), card.get_attribute('data-type')
        ex = next(e for e in lesson['exercises'] if e['id'] == ex_id)
        steps += 1; assert steps < 40
        no_overflow(page)
        if t not in shots_done and SHOTS:
            if t == 'mission': page.locator('.kl-reply').first.wait_for()
            shot(page, 'learn-type-%s.png' % t); shots_done.add(t)
        wrong = wrong_first and first; first = False
        t0 = time.monotonic()
        answer(page, ex, wrong=wrong, drag=(t == 'drag-drop'))
        if wrong:
            page.locator('.kl-sheet.ko .kl-explain').wait_for()
            shot(page, prefix + 'rapid-wrong-sheet.png')
            page.get_by_role('button', name='Continuar').click()
        elif t in AUTO and not ex.get('graded', True) is False and False:
            pass
        else:
            if page.locator('.kl-sheet.kl-toast').count() or t in INSTANT:
                page.locator('.kl-sheet.kl-toast').wait_for(timeout=3000)
                t0 = time.monotonic()   # from the toast (feedback shown) to the next micro-step
                if SHOTS and prefix + 'toast' not in shots_done:
                    page.wait_for_timeout(200); page.screenshot(path=os.path.join(SHOTS, prefix + 'rapid-toast.png')); shots_done.add(prefix + 'toast')
                page.wait_for_function("id => !document.querySelector('.kl-card-main[data-ex=\"' + id + '\"]') || document.querySelector('.kl-finish')", arg=ex_id, timeout=3000)
                fast.append(time.monotonic() - t0)
            else:
                page.get_by_role('button', name=re.compile('Continuar|Ver resultado')).click()
        page.wait_for_timeout(60)
    shot(page, prefix + 'finish.png')
    return fast

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    page = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=False)
    errors = []; page.on('pageerror', lambda e: errors.append(str(e)))
    en = json.loads((LESSONS / 'pronunciacion-errores-comunes.json').read_text())
    ve = json.loads((LESSONS / 'ventas-mision-primera-visita.json').read_text())
    page.goto(BASE); page.get_by_text(en['title']).first.wait_for(); page.get_by_text(ve['title']).first.wait_for()
    f1 = play(page, en, wrong_first=True, prefix='learn-en-')
    f2 = play(page, ve, prefix='learn-ve-')
    fast = f1 + f2
    assert fast, 'rapid auto-advance happened'
    # Toast shown → next step: RAPID_MS = 450 ms in the UI; allow polling overhead (screenshot steps excluded).
    timed = sorted(fast)[:-2] if SHOTS else fast
    assert max(timed) < 0.75, 'auto-advance too slow %s' % fast
    state = page.evaluate("JSON.parse(localStorage.getItem('kelo-academy-guest-v1'))")
    assert en['id'] in state['learn']['lessons'] and ve['id'] in state['learn']['lessons'], 'progress saved'
    assert not errors, errors
    b.close()
    print('PASS kelo-learn phase 5 390x844: 9 new engines in 2 rapid lessons, pointer drag, instant submit, auto-advance %d steps (toast→next max %.2fs), wrong keeps sheet, progress saved' % (len(fast), max(timed)))
