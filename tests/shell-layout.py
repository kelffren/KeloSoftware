# Layout + behaviour guard for the public shell (login and Inicio) at 390x844 and 1280x800:
# no horizontal clipping, login labels present, busy state and visible error on a failed sign-in, and Inicio built from
# the (mocked) kelo_home RPC only. Needs: python3 -m http.server 8872 -d site
import os, shutil
from playwright.sync_api import sync_playwright

CLIP = """(root) => {
  const vw = document.documentElement.clientWidth, bad = [];
  for (const n of document.querySelectorAll(root + ' *')) {
    if (n.closest('.ku-backdrop') || n.closest('.kc-stage') || n.closest('svg')) continue;
    const cs = getComputedStyle(n); if (cs.position === 'absolute' || cs.position === 'fixed' || cs.display === 'none') continue;
    const r = n.getBoundingClientRect(); if (!r.width) continue;
    if (r.right > vw + 1 || r.left < -1) bad.push(n.tagName + '.' + n.className + ' ' + Math.round(r.left) + '..' + Math.round(r.right) + '/' + vw);
  }
  return { bad: bad.slice(0, 5), page: document.documentElement.scrollWidth <= innerWidth };
}"""
HOME = {'team': ['Equipo QA'], 'candidate': None, 'requests': 0, 'activity': [{'kind': 'assign', 'at': '2026-12-05T17:10:00Z'}]}
fail_login = {'on': True}
def api(route):
    url = route.request.url
    if 'grant_type' in url:
        if fail_login['on']: return route.fulfill(status=400, json={'error': 'invalid_grant', 'error_description': 'Invalid login credentials', 'msg': 'Invalid login credentials'})
        return route.fulfill(json={'user': {'id': 'u', 'app_metadata': {'kelo_seller': True}}, 'access_token': 'abc', 'refresh_token': 'r', 'expires_at': 4000000000})
    if 'kelo_home' in url: return route.fulfill(json=HOME)
    route.fulfill(json=[])

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('KELO_CHROME') or shutil.which('google-chrome') or shutil.which('chromium'), args=['--no-sandbox'])
    try:
        for vp in ({'width': 390, 'height': 844}, {'width': 1280, 'height': 800}):
            fail_login['on'] = True
            ctx = b.new_context(viewport=vp, service_workers='block'); pg = ctx.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://*.supabase.co/**', api)
            pg.goto('http://localhost:8872/'); pg.wait_for_selector('#welcome.dark-connect .kc-stage .kc-fog-layer')
            pg.wait_for_function("() => document.getElementById('welcome').dataset.kcStep === '6'")
            r = pg.evaluate(CLIP, '#welcome'); assert r['page'] and not r['bad'], ('login', vp, r)
            assert pg.get_by_role('textbox', name='Usuario, teléfono o correo').count() == 1
            assert pg.get_by_label('Clave de acceso').count() == 1
            pg.locator('#email').fill('tester'); pg.locator('#key').fill('wrong-password')
            pg.locator('#login button.primary').click()
            pg.locator('.login-error').wait_for(state='visible')
            assert pg.locator('.login-error').inner_text().strip(), 'empty error'
            assert pg.locator('#login').get_attribute('aria-busy') == 'false'
            fail_login['on'] = False
            pg.locator('#key').fill('abcdefgh1234')
            assert pg.locator('.login-error').is_hidden()
            pg.locator('#login button.primary').click()
            pg.wait_for_selector('#homeView .home-next')
            pg.get_by_text('1 persona en tu equipo').wait_for()
            pg.get_by_text('Chat asignado').wait_for()
            assert pg.locator('.home-counters strong').first.inner_text() in ('0', '1')
            pg.wait_for_timeout(900)
            assert pg.locator('.home-counters strong').first.inner_text() == '1'
            r = pg.evaluate(CLIP, '#homeView'); assert r['page'] and not r['bad'], ('home', vp, r)
            assert not errors, errors
            ctx.close()
        print('PASS shell 390x844 + 1280x800: login and Inicio without horizontal clipping; labels, busy state, visible error; Inicio from kelo_home data')
    finally:
        b.close()
