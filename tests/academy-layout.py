# Layout guard for the floating Academy window: at phone size and after resizing the window narrower, nothing may be clipped
# horizontally, the window must stay on screen, and long content must scroll inside the window. Needs: python3 -m http.server 8872 -d site
import os, shutil
from playwright.sync_api import sync_playwright

CLIP = """() => {
  const vw = document.documentElement.clientWidth, bad = [];
  for (const n of document.querySelectorAll('#scroll *')) {
    if (n.closest('.ku-tabs') || n.closest('.ac-chips') || n.closest('svg') || n.closest('.hero-orbit') || n.closest('.ku-sheen')) continue;
    const cs = getComputedStyle(n); if (cs.position === 'absolute' || cs.display === 'none') continue;
    const r = n.getBoundingClientRect(); if (!r.width) continue;
    if (r.right > vw + 1 || r.left < -1) bad.push(n.tagName + '.' + n.className + ' ' + Math.round(r.left) + '..' + Math.round(r.right) + '/' + vw);
  }
  return { bad: bad.slice(0, 5), page: document.documentElement.scrollWidth <= innerWidth };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('KELO_CHROME') or shutil.which('google-chrome') or shutil.which('chromium'), args=['--no-sandbox'])
    try:
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = ctx.new_page(); errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://localhost:8872/index.html'); page.wait_for_function('window.KeloPhone')
        page.evaluate("KeloPhone.open('academy')")
        frame = page.frame_locator('iframe[title="KELO Academy"]')
        frame.get_by_text('Explora cursos', exact=True).wait_for()
        win = page.locator('.kp-win[aria-label="KELO Academy"]')
        box = win.bounding_box()
        assert box['x'] >= 0 and box['y'] >= 0 and box['x'] + box['width'] <= 390 + 1 and box['y'] + box['height'] <= 844 + 1, box
        inner = page.frame_locator('iframe[title="KELO Academy"]').locator('body')
        fr = next(f for f in page.frames if f.url.endswith('/academy/'))
        def check(label):
            r = fr.evaluate(CLIP); assert r['page'] and not r['bad'], (label, r)
        for tab in ['Explorar', 'Mi aprendizaje', 'Repasar', 'Logros', 'Crear curso', 'Multimedia', 'Tutor']:
            if tab not in ('Explorar', 'Mi aprendizaje'): frame.get_by_role('button', name='Perfil y herramientas').click()
            frame.get_by_role('button', name=tab, exact=True).click(); page.wait_for_timeout(350); check(tab)
        # narrower window by resizing like a user would (the grip sets width/height)
        for w, h in [(300, 420), (240, 360)]:
            page.evaluate("([w,h])=>{const el=document.querySelector('.kp-win[aria-label=\"KELO Academy\"]');el.style.width=w+'px';el.style.height=h+'px'}", [w, h])
            frame.get_by_role('button', name='Explorar', exact=True).click(); page.wait_for_timeout(350)
            check(f'{w}x{h}')
        # content scrolls inside the window, not the page
        fr.evaluate("document.querySelector('#scroll').scrollTo(0, 99999)")
        st = fr.evaluate("({top: document.querySelector('#scroll').scrollTop, over: document.querySelector('#scroll').scrollHeight > document.querySelector('#scroll').clientHeight})")
        assert st['over'] and st['top'] > 0, st
        assert page.evaluate('scrollY') == 0
        assert not errors, errors
        print('PASS Academy floating window 390x844: no horizontal clipping on 7 tabs and when resized to 300x420 and 240x360; content scrolls inside the window')
    finally:
        b.close()
