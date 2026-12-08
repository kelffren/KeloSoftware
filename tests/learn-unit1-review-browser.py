# KELO English unit 1 review lessons (rapid pace) played through the real UI on a 390x844 phone. Each review
# lesson stars a batch of new engines (en-repaso-u1-visual: recall, word-puzzle, chart-read, slider,
# spot-difference, label-diagram, concept-map; en-repaso-u1-habla: pronounce, intonation, voice-answer, process-cards,
# budget-sim, lab-sim, problem-solve, interview-sim, free-chat; en-examen-u1: fact-check, incomplete-case, defend,
# teach-bot, transfer, cumulative, adaptive-exam, mastery-mission, pro-sim). Checks: every step answered, toast + auto-advance, no horizontal
# overflow, undo in the letter puzzle, progress saved, no page errors. Needs: python3 -m http.server 8872 -d site
# Optional: KELO_SHOTS=/path saves learn-type-<type>.png for each new engine (answered state) + a finish shot.
import json, os, re
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LESSONS = ROOT / 'site/academy/learn/lessons'
SHOTS = os.environ.get('KELO_SHOTS')
BASE = 'http://localhost:8872/academy/learn/'
REVIEWS = ['en-repaso-u1-visual', 'en-repaso-u1-habla', 'en-examen-u1']
AUTO = {'chart-read', 'spot-difference', 'word-puzzle'}  # submit on the last tap in rapid pace

def stage_texts(ex):
    t = ex['type']
    if t == 'fact-check': return [('✓ Correcto' if c['ok'] else '✗ Falso') for c in ex['claims']]
    if t == 'incomplete-case': return [ex['ask']['options'][ex['ask']['answer']], ex['decide']['options'][ex['decide']['answer']]]
    if t == 'defend': return [ex['choices'][ex['answer']], ex['reasons'][ex['reason']]]
    if t == 'teach-bot': return [x for l in ex['lines'] for x in (['✓ Bien dicho'] if l['ok'] else ['✗ Está mal', l['fix']['options'][l['fix']['answer']]])]
    if t == 'cumulative': return [i['options'][i['answer']] for i in ex['items']]
    return None

def answer(page, ex, shot):
    t = ex['type']
    texts = stage_texts(ex)
    if t == 'adaptive-exam':
        for k in range(ex['length']):
            prompt = page.locator('.kl-stage-prompt').inner_text()
            q = next(q for q in ex['pool'] if q['prompt'] == prompt)
            if k == ex['length'] - 1: shot()
            page.locator('.kl-stage-opt', has_text=re.compile('^' + re.escape(q['options'][q['answer']]) + '$')).click()
        assert page.locator('.kl-stage-label').count() == 0
        return
    if texts:
        for k, txt in enumerate(texts):
            if k == len(texts) - 1: shot()
            page.locator('.kl-stage-opt', has_text=re.compile('^' + re.escape(txt) + '$')).click()
        return
    if t == 'recall':
        page.get_by_role('textbox', name='Tu respuesta').fill(ex['answers'][0])
    elif t == 'word-puzzle':
        tile = lambda ch: page.locator('.kl-bank .kl-letter:not(.used)', has_text=re.compile('^' + re.escape(ch) + '$')).first
        tile(ex['answer'][0].lower()).click(); page.locator('.kl-puzzle-line .kl-letter-slot').first.click()  # undo
        assert page.locator('.kl-puzzle-line .kl-letter-slot').count() == 0, 'tap a placed letter to remove it'
        for ch in ex['answer'][:-1].lower(): tile(ch).click()
        shot(); tile(ex['answer'][-1].lower()).click(); return
    elif t == 'chart-read':
        shot(); page.get_by_role('radio', name=ex['options'][ex['answer']]).click(); return
    elif t == 'slider':
        page.locator('.kl-slider').fill(str(ex['answer']))
        assert page.locator('.kl-slider-value').inner_text().startswith(('%g' % ex['answer']))
    elif t == 'spot-difference':
        diffs = [i for i, (a, b) in enumerate(zip(ex['left'], ex['right'])) if a != b]
        for i in diffs[:-1]: page.locator('.kl-spot-grid.active .kl-spot-cell').nth(i).click()
        shot(); page.locator('.kl-spot-grid.active .kl-spot-cell').nth(diffs[-1]).click(); return
    elif t == 'label-diagram':
        for i, z in enumerate(ex['zones']):
            page.locator('.kl-bank .kl-tile', has_text=re.compile('^' + re.escape(z['label']) + '$')).click()
            page.get_by_role('button', name='Zona %d' % (i + 1)).click()
    elif t == 'concept-map':
        for i, b in enumerate(ex['branches']):
            page.locator('.kl-bank .kl-tile', has_text=b['answer']).click(); page.locator('.kl-cmap-branch').nth(i).click()
    elif t in ('problem-solve', 'process-cards', 'intonation'):
        picks = [s['options'][s['answer']] for s in ex['stages']] if t == 'problem-solve' else ex['steps'] if t == 'process-cards' else [('↗ Sube' if i['tone'] == 'up' else '↘ Baja') for i in ex['items']]
        for k, txt in enumerate(picks):
            if k == len(picks) - 1: shot()
            page.locator('.kl-stage-opt', has_text=re.compile('^' + re.escape(txt) + '$')).click()
        return
    elif t == 'pronounce':
        shot(); page.get_by_role('radio', name=ex['options'][ex['answer']]).click(); return
    elif t == 'voice-answer':
        page.get_by_role('textbox', name='Tu respuesta').fill(ex['model'])
    elif t == 'budget-sim':
        for i, it in enumerate(ex['items']):
            if it.get('need'): page.locator('.kl-budget-item').nth(i).click()
    elif t == 'lab-sim':
        for i, v in enumerate(ex['answer']):
            page.get_by_role('group', name=ex['slots'][i]['label']).get_by_role('button', name=ex['slots'][i]['options'][v], exact=True).click()
        assert page.locator('.kl-lab-out').inner_text() == ' '.join(s['options'][v] for s, v in zip(ex['slots'], ex['answer']))
    elif t == 'transfer':
        for w in re.sub(r'[.,!?]', '', ex['answer']).split(): page.locator('.kl-bank .kl-tile:not(.used)', has_text=re.compile('^' + re.escape(w) + '$')).first.click()
    elif t in ('mastery-mission', 'pro-sim'):
        for turn in ex['turns']: page.get_by_role('button', name=next(r['text'] for r in turn['replies'] if r['quality'] == 'best'), exact=True).click()
        page.get_by_text('Conversación terminada').wait_for()
    elif t == 'interview-sim':
        for turn in ex['turns']: page.get_by_role('button', name=next(r['text'] for r in turn['replies'] if r['quality'] == 'best'), exact=True).click()
        page.get_by_text('Conversación terminada').wait_for()
    elif t == 'free-chat':
        for turn in ex['turns']:
            page.get_by_role('textbox', name='Tu mensaje').fill(turn['model']); page.get_by_role('button', name='Enviar').click()
        page.get_by_text('Conversación terminada').wait_for()
    shot()
    page.get_by_role('button', name='Comprobar').click()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    page = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    errors = []; page.on('pageerror', lambda e: errors.append(str(e)))
    total, types = 0, set()
    for lid in REVIEWS:
        lesson = json.loads((LESSONS / (lid + '.json')).read_text())
        page.goto(BASE + '#' + lid); page.locator('.kl-card-main').wait_for()
        assert page.locator('.kl-shell.kl-rapid').count() == 1
        steps = 0
        while page.locator('.kl-finish').count() == 0:
            ex_id = page.locator('.kl-card-main').get_attribute('data-ex')
            ex = next(e for e in lesson['exercises'] if e['id'] == ex_id); steps += 1
            assert steps <= len(lesson['exercises'])
            if ex['type'] == 'label-diagram': page.wait_for_function("() => [...document.querySelectorAll('.kl-hotspot img')].every(i => i.complete && i.naturalWidth)")
            w = page.evaluate("document.documentElement.scrollWidth - innerWidth"); assert w <= 1, 'overflow %s at %s' % (w, ex_id)
            def shot(ex=ex):
                if SHOTS and ex['type'] not in types: page.wait_for_timeout(450); page.screenshot(path=os.path.join(SHOTS, 'learn-type-%s.png' % ex['type']))
            answer(page, ex, shot); types.add(ex['type'])
            page.locator('.kl-sheet.kl-toast').wait_for(timeout=4000)
            page.wait_for_function("id => !document.querySelector('.kl-card-main[data-ex=\"' + id + '\"]') || document.querySelector('.kl-finish')", arg=ex_id, timeout=3000)
        assert steps == len(lesson['exercises']); total += steps
        if SHOTS: page.wait_for_timeout(650); page.screenshot(path=os.path.join(SHOTS, lid + '-finish.png'))
    st = page.evaluate("JSON.parse(localStorage.getItem('kelo-academy-guest-v1'))")
    for lid in REVIEWS: assert lid in st['learn']['lessons'], lid
    assert not errors, errors
    b.close()
    print('PASS KELO English unit 1 review at 390x844: %d micro-steps, %d engines (%s), all auto-advanced, progress saved' % (total, len(types), ', '.join(sorted(types))))
