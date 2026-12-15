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
    click('start-lesson', b => b.dataset.lesson === lesson.id);
    for (const e of lesson.exercises) {
        if (e.options) {
            click('pick', b => +b.dataset.index === e.options.findIndex(o => o.correct));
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
    units = page.evaluate("async () => (await import('./content.mjs')).COURSE.units")

    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('kelolingo-v3'))")

    def tap(selector):
        page.locator(selector).first.evaluate("b => b.click()")

    tap('[data-action="ob-skip"]')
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
    assert page.locator('.kl-node.is-done').count() == 24
    assert page.locator('.kl-chest-node.is-open').count() == 6
    final = state()
    assert count == 240 and len(final['lessonsDone']) == 24
    assert len(final['chests']) == 6 and not final.get('resume') and not final['errors']
    assert not errors, errors
    print('PASS', final['xp'], 'XP,', final['gems'], 'gemas')
    tap('[data-action="go"][data-view="home"]')
    print(page.locator('body').inner_text()[:500])
    browser.close()
