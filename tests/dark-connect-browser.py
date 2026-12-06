# Dark Connect login in headless Chrome (390x844 and 1440x900). Needs: python3 -m http.server 8872 -d site
# Checks: art stage + 3 fog layers mount; input works during the entrance (never blocked); eye toggle; Supabase pill
# from the real settings response (online/offline); social buttons hidden unless really usable; reduced motion → still;
# hidden tab → paused animations; exit veil after a successful sign-in; and a performance sample (fps + long tasks).
import os, shutil, json
from playwright.sync_api import sync_playwright

CHROME = os.environ.get('KELO_CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
state = {'settings': 'ok', 'external': {'email': True, 'google': False, 'apple': False, 'azure': False}}
def api(route):
    url = route.request.url
    if url.endswith('/auth/v1/settings'):
        if state['settings'] == 'down': return route.abort()
        return route.fulfill(json={'external': state['external']})
    if 'grant_type' in url:
        return route.fulfill(json={'user': {'id': 'u', 'app_metadata': {'kelo_seller': True}}, 'access_token': 'abc', 'refresh_token': 'r', 'expires_at': 4000000000})
    route.fulfill(json=[])

def page(b, vp, **kw):
    ctx = b.new_context(viewport=vp, service_workers='block', **kw); pg = ctx.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://*.supabase.co/**', api)
    return ctx, pg, errors

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    try:
        # 1. Entrance never blocks input; stage, fog, lights, pill, social, eye.
        ctx, pg, errors = page(b, {'width': 390, 'height': 844})
        pg.goto('http://localhost:8872/'); pg.wait_for_selector('#welcome .kc-stage')
        pg.locator('#email').fill('vendedor', timeout=1500)  # typed while the entrance is still running
        assert pg.evaluate("document.getElementById('welcome').dataset.kcStep") == '6', 'typing fast-forwards the entrance'
        assert pg.locator('.kc-fog-layer').count() == 3
        assert pg.locator('.kc-lights-portrait .kc-k-glow').count() == 2 and pg.locator('.kc-lights-portrait').is_visible()
        pg.wait_for_function("() => document.getElementById('dcConn').dataset.state === 'online'")
        assert pg.locator('#dcConnText').inner_text() == 'Acceso privado'
        assert pg.locator('#dcSocial').is_hidden(), 'providers disabled → hidden'
        pg.locator('#key').fill('secreto123'); pg.locator('#dcEye').click()
        assert pg.locator('#key').get_attribute('type') == 'text' and pg.locator('#dcEye').get_attribute('aria-pressed') == 'true'
        pg.locator('#dcEye').click(); assert pg.locator('#key').get_attribute('type') == 'password'
        anim = pg.evaluate("getComputedStyle(document.querySelector('.kc-fog-tex')).animationName")
        assert anim == 'kc-fog', anim
        # hidden tab → paused
        pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange'))")
        assert pg.evaluate("document.getElementById('welcome').dataset.kcPaused") == '1'
        assert pg.evaluate("getComputedStyle(document.querySelector('.kc-fog-tex')).animationPlayState") == 'paused'
        assert pg.evaluate("getComputedStyle(document.querySelector('#login button.primary'),'::before').animationPlayState") == 'paused'
        pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); document.dispatchEvent(new Event('visibilitychange'))")
        assert pg.evaluate("getComputedStyle(document.querySelector('.kc-fog-tex')).animationPlayState") == 'running'
        # performance sample: 3 s of rAF + long tasks
        perf = pg.evaluate("""() => new Promise(res => { const f = []; let last = 0, long = 0, longMs = 0;
          try { new PerformanceObserver(l => { for (const e of l.getEntries()) { long++; longMs += e.duration } }).observe({ type: 'longtask', buffered: false }) } catch {}
          const t0 = performance.now(); const tick = t => { if (last) f.push(t - last); last = t; if (t - t0 < 3000) requestAnimationFrame(tick); else {
            f.sort((a, b) => a - b); res({ fps: +(1000 / (f.reduce((a, b) => a + b, 0) / f.length)).toFixed(1), p95: +f[Math.floor(f.length * .95)].toFixed(1), frames: f.length, longTasks: long, longTaskMs: Math.round(longMs), tier: document.getElementById('welcome').dataset.kcTier }) } };
          requestAnimationFrame(tick) })""")
        print('PERF 390x844', json.dumps(perf))
        # successful sign-in → exit veil, office visible, stage removed
        pg.locator('#login button.primary').click()
        pg.wait_for_selector('.kc-exit', state='attached', timeout=4000)
        pg.wait_for_selector('#workspace:not([hidden])')
        pg.wait_for_selector('.kc-exit', state='detached', timeout=3000)
        assert pg.locator('#welcome .kc-stage').count() == 0, 'engines stop after login'
        assert not errors, errors
        ctx.close()
        # 2. Supabase unreachable → offline pill (no invented "connected").
        state['settings'] = 'down'
        ctx, pg, errors = page(b, {'width': 390, 'height': 844})
        pg.goto('http://localhost:8872/'); pg.wait_for_function("() => document.getElementById('dcConn').dataset.state === 'offline'")
        assert pg.locator('#dcConnText').inner_text() == 'Sin conexión'
        ctx.close(); state['settings'] = 'ok'
        # 3. Provider enabled in Supabase but OAuth return not handled → still hidden.
        state['external'] = {'google': True, 'apple': True, 'azure': True}
        ctx, pg, errors = page(b, {'width': 390, 'height': 844})
        pg.goto('http://localhost:8872/'); pg.wait_for_function("() => document.getElementById('dcConn').dataset.state === 'online'")
        assert pg.locator('#dcSocial').is_hidden()
        ctx.close()
        # 4. prefers-reduced-motion → still tier, no fog animation, entrance final at once.
        ctx, pg, errors = page(b, {'width': 390, 'height': 844}, reduced_motion='reduce')
        pg.goto('http://localhost:8872/'); pg.wait_for_selector('#welcome .kc-stage')
        assert pg.evaluate("document.getElementById('welcome').dataset.kcTier") == 'still'
        assert pg.evaluate("document.getElementById('welcome').dataset.kcStep") == '6'
        assert pg.evaluate("getComputedStyle(document.querySelector('.kc-fog-tex')).animationName") == 'none'
        ctx.close()
        # 5. Desktop: wide plate + desktop light group, form column on the left.
        ctx, pg, errors = page(b, {'width': 1440, 'height': 900})
        pg.goto('http://localhost:8872/'); pg.wait_for_selector('#welcome .kc-stage')
        assert pg.locator('.kc-lights-desktop').is_visible() and pg.locator('.kc-lights-portrait').is_hidden()
        box = pg.locator('#login').bounding_box(); assert box['x'] + box['width'] < 720, box
        pg.wait_for_function("() => document.querySelector('.kc-plate').currentSrc.includes('bg-desktop')")
        assert not errors, errors
        ctx.close()
        print('PASS dark-connect: stage+3 fog, non-blocking entrance, eye, real Supabase pill (online/offline), social hidden unless usable, reduced motion still, hidden-tab pause, exit veil, desktop layout')
    finally:
        b.close()
