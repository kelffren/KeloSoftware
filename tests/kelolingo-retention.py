"""Run against python -m http.server 8088 --directory site with Playwright."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
import os

url = os.getenv('LINGO_URL', 'http://localhost:8088/lingo/')
output = Path(os.getenv('LINGO_SHOTS', '/tmp/lingo-shots'))
output.mkdir(exist_ok=True)
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 390, 'height': 844}, timezone_id='America/New_York')
    page.set_default_timeout(4000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("Object.defineProperty(window,'speechSynthesis',{value:undefined}); HTMLMediaElement.prototype.play = async () => {throw Error('no voice')}")
    page.clock.set_fixed_time('2026-12-15T16:00:00Z')
    def action(key, index=0):
        page.locator(f'[data-action="{key}"]').nth(index).click()
    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('kelolingo-v3'))")
    def shot(name):
        page.wait_for_timeout(1150 if name == '05-resultado' else 420)
        page.screenshot(path=output / (name+'.png'))
    page.goto(url)
    shot('01-bodega')
    action('ob-try', 0)
    action('ob-try', 1)
    shot('02-meta')
    action('ob-next')
    assert state()['xp'] == 10
    action('pick', 0)
    action('check')
    page.keyboard.press('Enter')
    page.reload()
    for w,h in [(320,568),(390,844)]:
        page.set_viewport_size({'width':w,'height':h})
        shot('03-inicio-'+str(w))
        button = page.locator('[data-action="start-lesson"]').first
        box = button.bounding_box()
        assert '3 de 11' in button.inner_text() and box['y']+box['height'] < h-70, box
    action('start-lesson')
    page.get_by_text('Modo texto',exact=False).first.wait_for()
    shot('04-texto')
    def answer(index=None):
        if index is not None:
            action('pick', index)
        action('check')
        assert page.locator('.kl-feedback.is-ok').count(), page.locator('body').inner_text()
        action('next')
    answer(0)
    answer(0)
    answer(3)
    for word in 'I am fine thank you'.split():
        page.get_by_role('button', name=word, exact=True).click()
    answer()
    page.locator('input:visible').fill('hi')
    answer()
    for i in range(4):
        action('match-left', i)
        action('match-right', 3-i)
    answer()
    action('pick-tf', 0)
    answer()
    page.locator('input:visible').fill('See you tomorrow')
    answer()
    action('speak-self')
    answer()
    answer(2)
    shot('05-resultado')
    assert state()['xp'] == 110 and not state().get('resume')
    assert state()['errors']['u1l1-x2']['due'] == '2026-12-16'
    assert any(m['claimed'] for m in state()['missions']['items'])
    page.locator('[data-action="calendar"]').scroll_into_view_if_needed()
    page.wait_for_timeout(3600)
    shot('05-reto')
    with page.expect_download() as file:
        action('calendar')
    calendar = file.value.path().read_text()
    assert 'DTSTART:20261216T090000' in calendar and '#reto' in calendar
    page.clock.set_fixed_time('2026-12-16T16:00:00Z')
    page.goto(url+'#home')
    page.reload()
    shot('06-regreso')
    assert state()['xpToday'] == state()['correctToday'] == 0
    action('edit-goal')
    action('ob-goal', 2)
    action('ob-next')
    assert state()['goalCount'] == 20
    page.goto(url+'#reto')
    page.reload()
    page.wait_for_selector('.kl-lesson')
    answer(2)
    assert state()['errors']['u1l1-x2']['due'] == '2026-12-19'
    page.goto(url+'#leagues')
    page.reload()
    shot('07-liga')
    page.evaluate("localStorage.clear()")
    page.goto(url)
    page.reload()
    action('ob-place-start')
    for _ in range(6):
        action('ob-pick', 0)
    action('ob-finish')
    page.wait_for_selector('.kl-lesson')
    assert not errors, errors
    print('PASS: bienvenida, recarga, voz, 10 aciertos, gemas, calendario, regreso y liga')
