# kelo-learn: plays the two real lessons through the UI on a 390x844 phone, including a wrong answer (heart lost,
# retry at the end), checks feedback, audio clip loading, no horizontal overflow, saved progress and the
# Explorar entry card. Needs: python3 -m http.server 8872 -d site
# Optional: KELO_SHOTS=/path saves phone screenshots.
import json, os, re, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LESSONS = ROOT / 'site/academy/learn/lessons'
SHOTS = os.environ.get('KELO_SHOTS')
BASE = 'http://localhost:8872/academy/learn/'
def words(s): return [w for w in re.sub(r'[.,!?¿¡;:]+', ' ', s).split() if w]

def shot(page, name):
    if SHOTS: page.wait_for_timeout(650); page.screenshot(path=os.path.join(SHOTS, name))

def no_overflow(page):
    w = page.evaluate("document.documentElement.scrollWidth - innerWidth")
    assert w <= 1, 'horizontal overflow %s' % w

def answer(page, ex, wrong=False):
    t = ex['type']; btn = lambda n: page.get_by_role('button', name=n, exact=True)
    if t in ('choice', 'listen-select'):
        i = (ex['answer'] + 1) % len(ex['options']) if wrong else ex['answer']
        page.get_by_role('radio', name=ex['options'][i]).click()
    elif t == 'decision':
        i = next(k for k, c in enumerate(ex['choices']) if (c['quality'] != 'best') == wrong)
        page.get_by_role('radio', name=ex['choices'][i]['text']).click()
    elif t == 'true-false':
        page.get_by_role('radio', name='Verdadero' if ex['answer'] else 'Falso', exact=True).click()
        page.get_by_role('radio', name=ex['reasons'][ex['reason']]).click()
    elif t == 'fill-blanks':
        for b in ex['blanks']: btn(next(w for w in ex['bank'] if w in b)).click()
    elif t == 'reconstruct':
        for w in words(ex['answer']): page.locator('.kl-bank .kl-tile', has_text=re.compile('^' + re.escape(w) + '$')).first.click()
    elif t == 'order':
        for it in ex['items']: page.locator('.kl-bank .kl-tile', has_text=it).click()
    elif t == 'match':
        for l, r in ex['pairs']: btn(l).click(); btn(r).click()
    elif t == 'flashcard':
        page.locator('.kl-flash').click(); btn('Lo sé').click(); return
    elif t in ('chat-sim', 'service-sim', 'negotiation-sim'):
        for turn in ex['turns']:
            btn(next(r['text'] for r in turn['replies'] if r['quality'] == 'best')).click()
        page.get_by_text('Conversación terminada').wait_for()
    elif t == 'call-sim':
        for turn in ex['turns']:
            page.locator('.kl-call-task', has_text=turn['task']).wait_for()
            page.get_by_role('textbox', name='Tu respuesta').fill(turn['model'])
            btn('Responder').click()
    elif t == 'dictation':
        page.get_by_role('textbox', name='Escribe lo que oyes').fill(ex['say'])
    page.get_by_role('button', name='Comprobar').click()

def play(page, lesson, wrong_first=False, shots=None, expect=None, find=None):
    page.goto(BASE + '#' + lesson['id'])
    page.locator('.kl-card-main').wait_for()
    seen, first = 0, True
    while True:
        if page.locator('.kl-finish').count(): break
        cur = page.locator('.kl-card-main').get_attribute('data-ex')
        ex = find(cur) if find else next(e for e in lesson['exercises'] if cur == e['id'])
        if shots and first: shots('start')
        wrong = wrong_first and first
        answer(page, ex, wrong)
        sheet = page.locator('.kl-sheet')
        sheet.wait_for(state='visible')
        cls = sheet.get_attribute('class')
        assert ('ko' in cls) == wrong, (ex['id'], cls)
        if wrong: assert page.locator('.kl-hearts').inner_text().strip() == str(lesson.get('hearts', 5) - 1)
        if shots and ex['type'] == 'decision' and not wrong: shots('decision')
        if shots and first: shots('feedback-wrong' if wrong else 'feedback')
        no_overflow(page)
        page.get_by_role('button', name=re.compile('Continuar|Ver resultado')).click()
        first = False; seen += 1
        assert seen < 30
    assert seen == (expect or len(lesson['exercises'])) + (1 if wrong_first else 0), seen
    return page.locator('.kl-finish').inner_text()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('KELO_CHROME') or shutil.which('google-chrome') or shutil.which('chromium'), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    try:
        page = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        errors, bad = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('response', lambda r: bad.append(r.url) if r.status >= 400 and not r.url.endswith('favicon.ico') else None)
        page.goto(BASE)
        page.get_by_role('heading', name='Entrenamiento').wait_for()
        assert page.locator('.kl-lesson').count() == len(json.loads((LESSONS / 'index.json').read_text())['lessons'])
        assert 'Dictado' in page.locator('.kl-types').inner_text()
        no_overflow(page); shot(page, 'learn-home.png')
        taller = json.loads((LESSONS / 'taller-mecanico.json').read_text())
        ventas = json.loads((LESSONS / 'ventas-objecion-precio.json').read_text())
        text = play(page, taller, wrong_first=True, shots=lambda n: shot(page, 'learn-taller-' + n + '.png'))
        assert 'LECCIÓN DOMINADA' in text and '95 XP' in text and '4/5' in text, text
        shot(page, 'learn-taller-finish.png')
        page.wait_for_function("performance.getEntriesByType('resource').some(e => /kelo-visual\\/src\\/speech\\/[0-9a-f]{20}\\.mp3/.test(e.name))")
        stored = page.evaluate("JSON.parse(localStorage.getItem('kelo-academy-guest-v1')).learn.lessons['taller-mecanico']")
        assert stored['mastered'] and stored['bestXp'] == 95 and stored['attempts'] == 1, stored
        page.get_by_role('button', name='Terminar').click()
        page.get_by_role('heading', name='Entrenamiento').wait_for()
        assert '95 XP' in page.locator('.kl-summary').inner_text()
        assert 'Dominada' in page.locator('.kl-lesson', has_text='En el taller mecánico').first.inner_text()
        text = play(page, ventas, shots=lambda n: shot(page, 'learn-ventas-' + n + '.png'))
        assert 'LECCIÓN DOMINADA' in text and '100 XP' in text, text
        # phase 3: SM-2 memory saved per exercise; replay is adapted (only 5 of 10, author order)
        mem = page.evaluate("JSON.parse(localStorage.getItem('kelo-academy-guest-v1')).learn.memory")
        assert len(mem) == 20 and mem['taller-mecanico/no-arranca']['errors'] == 1 and mem['taller-mecanico/no-arranca']['lastQ'] == 3, len(mem)
        page.goto(BASE); page.get_by_role('heading', name='Entrenamiento').wait_for()
        assert 'Nivel: seguro' in page.locator('.kl-lesson', has_text='En el taller mecánico').first.inner_text()
        page.goto(BASE + '#ventas-objecion-precio'); page.locator('.kl-adaptive').wait_for()
        assert 'Sesión adaptada a ti: 5 de 10' in page.locator('.kl-adaptive').inner_text()
        shot(page, 'learn-adaptive.png')
        text = play(page, ventas, expect=5)
        assert 'LECCIÓN DOMINADA' in text, text
        # «tomorrow»: move every due date to the past → smart review with 8 real due exercises
        page.evaluate("""() => { const k = 'kelo-academy-guest-v1', s = JSON.parse(localStorage.getItem(k));
          for (const r of Object.values(s.learn.memory)) r.due = Date.now() - 1000; localStorage.setItem(k, JSON.stringify(s)); }""")
        page.goto(BASE); page.get_by_role('button', name=re.compile('Empezar repaso inteligente, 20 pendientes')).wait_for()
        shot(page, 'learn-review-home.png')
        allx = {l['id'] + '--' + e['id']: dict(e) for l in (taller, ventas) for e in l['exercises']}
        text = play(page, {'id': 'repaso-inteligente', 'exercises': []}, expect=8, find=lambda cur: allx[cur])
        assert 'Repaso inteligente' in page.locator('.kl-meta').inner_text()
        page.get_by_role('button', name='Terminar').click()
        page.get_by_role('button', name=re.compile('12 pendientes')).wait_for()
        page.goto('http://localhost:8872/academy/')
        page.get_by_text('Explora cursos', exact=True).wait_for()
        # since t66u the trainer is reached through the single «Inglés para Ganar Más» course card
        card = page.get_by_role('region', name='Inglés para Ganar Más')
        card.scroll_into_view_if_needed(); shot(page, 'learn-explore-card.png')
        card.get_by_role('button', name='Continuar').click()
        page.get_by_role('button', name='Comienza hoy por solo $1.').click()
        row = page.get_by_role('button', name='En el taller mecánico', exact=False)
        assert 'done' in row.get_attribute('class'), 'mastered trainer lesson counts in the course'
        row.click()
        page.wait_for_url(BASE + '#taller-mecanico')
        page.goto(BASE)
        page.get_by_role('heading', name='Entrenamiento').wait_for()
        # phase 4: simulators (WhatsApp, call with typed fallback, customer service, negotiation)
        for lid in ('hotel-llamada-whatsapp', 'ventas-cierre-whatsapp'):
            les = json.loads((LESSONS / (lid + '.json')).read_text())
            def sim_shots(n, lid=lid):
                if n == 'start': return
                shot(page, 'learn-sim-' + lid + '-' + n + '.png')
            def find(cur, les=les):
                ex = next(e for e in les['exercises'] if e['id'] == cur)
                if ex['type'] in ('chat-sim', 'call-sim', 'service-sim', 'negotiation-sim') and lid == 'hotel-llamada-whatsapp': page.wait_for_timeout(50)
                return ex
            page.goto(BASE + '#' + lid); page.locator('.kl-card-main').wait_for()
            text = play(page, les, find=find, shots=sim_shots)
            assert 'LECCIÓN DOMINADA' in text, text
        # one screenshot per simulator mid-conversation
        hotel = json.loads((LESSONS / 'hotel-llamada-whatsapp.json').read_text())
        page.evaluate("() => { const k = 'kelo-academy-guest-v1', s = JSON.parse(localStorage.getItem(k)); for (const key of Object.keys(s.learn.memory)) if (key.startsWith('hotel-')) delete s.learn.memory[key]; localStorage.setItem(k, JSON.stringify(s)); }")
        page.goto('about:blank'); page.goto(BASE + '#hotel-llamada-whatsapp'); page.locator('.kl-card-main').wait_for()
        for ex in hotel['exercises']:
            if ex['type'] in ('chat-sim', 'call-sim', 'service-sim', 'negotiation-sim'):
                answer(page, ex)
                shot(page, 'learn-sim-' + ex['type'] + '.png')
            else:
                answer(page, ex)
            page.locator('.kl-sheet').wait_for(state='visible')
            page.get_by_role('button', name=re.compile('Continuar|Ver resultado')).click()
        assert not errors, errors
        assert not bad, bad
        print('PASS kelo-learn 390x844: 2 lessons, 10 engines, wrong answer + retry, feedback, audio, progress, adaptive replay 5/10, smart review 8 due, Explorar card, 4 simulators in 2 lessons')
    finally:
        b.close()
