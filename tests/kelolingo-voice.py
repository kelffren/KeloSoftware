"""Servir site en 8088. Probar con WebKit o Chromium y sin síntesis de voz."""
import os
from shutil import which
from playwright.sync_api import sync_playwright

url = os.getenv('LINGO_URL', 'http://localhost:8088/lingo/')
with sync_playwright() as pw:
    browser = pw.webkit.launch() if os.getenv('WEBKIT') else pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(**pw.devices['iPhone 13'], ignore_https_errors=True)
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""
      Object.defineProperty(window,'speechSynthesis',{value:undefined});
      const play = HTMLMediaElement.prototype.play;
      window.starts = [];
      HTMLMediaElement.prototype.play = function() {
        if (this.src.endsWith('.mp3')) starts.push([this.src,navigator.userActivation.isActive]);
        return play.call(this);
      };
    """)
    def tap(action, i=0):
        page.locator('[data-action="'+action+'"]').nth(i).tap()
    def verify(name, slow=False):
        page.wait_for_function("""name => {
          const a = document.querySelector('audio[controls]');
          return a && a.src.endsWith(name) && !a.muted && a.currentTime > 0.12 && !a.error;
        }""", arg=name)
        assert page.evaluate("starts.at(-1)[1]")
        assert page.evaluate("document.querySelector('audio[controls]').playbackRate < 0.9") == slow
        print(name, page.evaluate("document.querySelector('audio[controls]').currentTime"), flush=True)
    page.goto(url, wait_until='domcontentloaded')
    tap('ob-skip')
    tap('start-lesson')
    page.locator('.kl-teach [data-action="listen-explica"]').wait_for()
    tap('listen-explica')
    verify('u1l1.mp3')
    tap('listen-explica')
    verify('u1l1.mp3')
    tap('pick', 3)
    tap('check')
    tap('next')
    tap('toggle-mute')
    tap('listen')
    verify('afternoon-phrase.mp3')
    tap('pick', 2)
    tap('check')
    tap('next')
    tap('listen', 1)
    verify('good-evening.mp3', True)
    tap('listen')
    verify('good-evening.mp3')
    assert not errors, errors
    browser.close()
