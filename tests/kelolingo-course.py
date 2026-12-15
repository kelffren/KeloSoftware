"""Prueba móvil del recorrido completo. Sirve site/ en localhost:8088 y usa Playwright."""
import os
import shutil
from playwright.sync_api import sync_playwright

URL = os.getenv("LINGO_URL", "http://localhost:8088/lingo/")
# Las respuestas se deducen de los datos publicados. Cada toque utiliza el botón visible.
PLAY = r"""lesson => {
    const click = (key, match = () => true) => {
        const btn = [...document.querySelectorAll('[data-action="'+key+'"]:enabled')].find(match);
        if (!btn) throw Error('Falta ' + key + ' en ' + lesson.id + ': ' + document.body.innerText);
        btn.click();
    };
    if (lesson.exam) click('start-exam', b => b.dataset.unit === lesson.unitId);
    else if (lesson.gate) click('start-gate');
    else if (lesson.memory) click('start-memory');
    else click('start-lesson', b => b.dataset.lesson === lesson.id);
    for (const e of lesson.exercises) {
        if (e.options) {
            click('pick', b => +b.dataset.index === e.options.findIndex(o => o.correct));
        } else if (e.type === 'SPEAK') {
            click('speak-self');
        } else if (e.type === 'TRUE_FALSE') {
            click('pick-tf', b => b.dataset.value === String(e.answer));
        } else if (e.type === 'ORDER') {
            for (const word of e.answer.replace(/[?.!,]/g,'').split(/\s+/))
                click('pick-token', b => b.textContent === word);
        } else if (e.type === 'MATCH') {
            e.pairs.forEach((pair,i) => {
                click('match-left', b => +b.dataset.index === i);
                click('match-right', b => b.dataset.value === pair.es);
            });
        } else {
            const input = document.querySelector('[data-role="write-input"]');
            input.value = e.answer;
            input.dispatchEvent(new Event('input', {bubbles:true}));
        }
        click('check');
        if (!document.querySelector('.kl-feedback.is-ok'))
            throw Error(e.id + ': ' + document.body.innerText);
        click('next');
    }
    if (!document.querySelector('.kl-result')) throw Error('Sin resultado ' + lesson.id);
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':390, 'height':844}, reduced_motion='reduce')
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL)
    source = browser.new_page()
    source.goto('http://localhost:8088/lingo/')
    units, exams, gate, words = source.evaluate('''async () => {
        const bank = await import('./content.mjs');
        return [bank.COURSE.units, bank.UNIT_EXAMS, bank.ALL_GATE_EXERCISES, bank.MEMORY_ROUNDS];
    }''')
    source.close()

    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('kelolingo-v3'))")

    def tap(selector):
        page.locator(selector).first.evaluate("b => b.click()")

    tap('[data-action="ob-skip"]')
    lesson_count = sum(len(u['lessons']) for u in units)
    count = 0
    for unit in units:
        for lesson in unit['lessons']:
            page.evaluate(PLAY,lesson)
            count += len(lesson['exercises'])
            saved = state()
            assert saved['lessonsDone'][lesson['id']]['perfect'], lesson['id']
            assert saved['xp'] == count * 10 and saved['hearts'] == 5, lesson['id']
            tap('[data-action="go"][data-view="path"]')
        chest = '[data-action="claim-chest"][data-unit="' + unit['id'] + '"]'
        before = state()['gems']
        tap(chest)
        tap('.kl-chest-stage button')
        assert state()['gems'] == before + 15 and state()['chests'][unit['id']]
        assert not page.locator(chest).count()
        print(unit['title'], count, 'ejercicios, cofre +15', flush=True)
    page.reload()
    page.wait_for_selector('.kl-node.is-done')
    assert page.locator('.kl-node.is-done').count() == lesson_count
    assert page.locator('.kl-chest-node.is-open').count() == len(units)
    final = state()
    assert count == lesson_count * 11 and len(final['lessonsDone']) == lesson_count
    assert len(final['chests']) == len(units) and not final.get('resume') and not final['errors']
    assert not errors, errors
    print('PASS', final['xp'], 'XP,', final['gems'], 'gemas')
    tap('[data-action="go"][data-view="home"]')
    print(page.locator('body').inner_text()[:500])
    tap('[data-view="graduation"]')
    page.wait_for_selector('.kl-certificate')
    tap('[data-view="path"]')
    for exam in exams:
        page.evaluate(PLAY, {**exam, 'exam': True})
        assert 'Examen aprobado' in page.locator('.kl-result').inner_text()
        tap('[data-view="path"]')
    page.evaluate(PLAY, {'gate': True, 'exercises': gate})
    assert 'Puerta aprobada' in page.locator('.kl-result').inner_text()
    tap('[data-view="home"]')
    for i in range(0,len(words),5):
        page.evaluate(PLAY, {'memory': True, 'exercises': words[i:i+5]})
    assert state()['memoryOffset'] == 0
    assert '89 palabras' in page.locator('.kl-result').inner_text()
    assert not errors, errors
    print('PASS',len(exams),'exámenes,',len(gate),'preguntas A1,',len(words),'palabras y ceremonia')
    browser.close()
