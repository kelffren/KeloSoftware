"""Verifica qué archivos llegan a Web Audio con Chromium. Servir site en 8088."""
import os
from shutil import which
from playwright.sync_api import sync_playwright

url = os.getenv('LINGO_URL', 'http://localhost:8088/lingo/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 390, 'height': 844}, ignore_https_errors=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""
      const files = new WeakMap(), decoded = new WeakMap();
      window.played = []; window.loaded = []; window.tones = 0;
      const read = Response.prototype.arrayBuffer;
      Response.prototype.arrayBuffer = async function() {
        const ab = await read.call(this);
        if (this.url.includes('/assets/sfx/')) files.set(ab, this.url.split('/').pop().split('?')[0]);
        return ab;
      };
      const decode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = function(ab, ok, fail) {
        return decode.call(this, ab, buf => {
          if (files.has(ab)) { decoded.set(buf, files.get(ab)); loaded.push(files.get(ab)); }
          ok?.(buf);
        }, fail);
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        if (decoded.has(this.buffer)) played.push(decoded.get(this.buffer).split('.')[0]);
        return start.apply(this, args);
      };
      const osc = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function() { tones++; return osc.call(this); };
    """)
    def click(action, index=0):
        page.locator(f'[data-action="{action}"]').nth(index).click(timeout=12000)
    def heard():
        return page.evaluate('played')
    page.goto(url, wait_until='domcontentloaded')
    page.wait_for_function('loaded.length === 39', timeout=45000)
    click('ob-try', 1)
    click('ob-next')
    click('pick', 2)
    click('check')
    assert heard()[-3:] == ['select', 'check', 'correct_1'], heard()
    page.evaluate('localStorage.removeItem("kelolingo-v3")')
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('loaded.length === 39', timeout=45000)
    click('ob-try', 0)
    click('ob-try', 1)
    assert heard() == ['wrong', 'correct_0'], heard()
    click('ob-next')
    click('check')
    click('pick', 0)
    click('check')
    # Primer ejercicio guiado sin pérdida de corazón.
    assert heard()[-4:] == ['locked', 'select', 'check', 'wrong'], heard()
    print(heard(), flush=True)
    click('exit-lesson')
    click('toggle-mute')
    size = len(heard())
    page.locator('[data-view="city"]').first.click()
    page.locator('[data-id="0"]').first.click()
    assert len(heard()) == size
    page.reload(wait_until='domcontentloaded')
    assert page.evaluate("JSON.parse(localStorage.getItem('kelolingo-v3')).muted")
    page.locator('[data-view="home"]').first.click()
    click('toggle-mute')
    page.wait_for_function('loaded.length === 39', timeout=45000)
    page.locator('[data-view="city"]').first.click()
    page.locator('[data-id="0"]').first.click()
    page.locator('summary').first.click()
    for i in range(4):
        page.locator('[data-choice="0"]').first.click()
    page.locator('.city-won').wait_for()
    page.wait_for_timeout(900)
    assert heard()[-5:] == ['correct_0','select','correct_1','correct_2','finish'], heard()
    assert 'pop' in heard() and not page.evaluate('tones') and not errors, errors
    print(heard(), flush=True)
    browser.close()
