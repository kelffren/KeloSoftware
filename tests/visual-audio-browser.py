# t57u: original Lingo sounds (owner-approved MIT) and Kenney fallbacks load over HTTP, decode, and fire in the apps.
# Needs: python3 -m http.server 8872 -d site
import os, shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('KELO_CHROME') or shutil.which('google-chrome') or shutil.which('chromium'), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    try:
        page = b.new_page(viewport={'width': 390, 'height': 844}); errors = []; bad = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: bad.append(r.url) if r.status >= 400 and not r.url.endswith('favicon.ico') else None)
        page.goto('http://localhost:8872/academy/')
        page.get_by_text('Explora cursos', exact=True).wait_for()
        decoded = page.evaluate("""async () => { const m = await import('../shared/kelo-visual/src/audio.js'); const ac = new OfflineAudioContext(1, 44100, 44100); const out = {};
          for (const id of m.audioIds()) { const buf = await (await fetch(m.getAudioUrl(id))).arrayBuffer(); const a = await ac.decodeAudioData(buf); out[id] = a.duration; } return out; }""")
        assert len(decoded) >= 14 and all(d > 0.03 for d in decoded.values()), decoded
        page.wait_for_function("[...document.querySelectorAll('img.kelo-art')].length >= 4 && [...document.querySelectorAll('img.kelo-art')].slice(0,2).every(i => i.complete && i.naturalWidth > 0)")
        page.locator('.ac-grid').get_by_role('button', name='Empezar').first.click()
        page.get_by_role('button', name='Descubrir la necesidad').click()
        page.get_by_role('radio', name='Preguntar por la necesidad').check()
        page.get_by_role('button', name='Comprobar respuesta').click()
        page.wait_for_function("performance.getEntriesByType('resource').some(e => e.name.includes('lingo-correct.mp3'))")
        page.goto('http://localhost:8872/lingo/')
        page.wait_for_timeout(600)
        page.evaluate("import('../shared/kelo-visual/src/audio.js').then(m => Promise.all([m.playSound('kelo.sfx.tap'), m.playSound('lingo.voice.man')]))")
        page.wait_for_function("() => { const n = performance.getEntriesByType('resource').map(e => e.name); return n.some(x => x.endsWith('/tap.mp3')) && n.some(x => x.includes('lingo-es-man.mp3')); }")

        page.goto('http://localhost:8872/academy/')
        page.get_by_text('Explora cursos', exact=True).wait_for()
        page.get_by_role('textbox', name='Buscar cursos').fill('Inglés')
        page.locator('.ac-grid').get_by_role('button', name='Empezar').first.click()
        page.get_by_role('button', name='Saludar y preguntar').click()
        page.get_by_role('button', name='Escuchar «Hello! How can I help you today?»').click()
        page.wait_for_function("performance.getEntriesByType('resource').some(e => e.name.includes('/speech/') && e.name.endsWith('.mp3') && e.decodedBodySize>400)")
        decoded_hello = page.evaluate("""async () => { const m = await import('../shared/kelo-visual/src/speech.js'); const url = m.getSpeechUrl('Hello! How can I help you today?', 'en-US'); const buf = await (await fetch(url)).arrayBuffer(); const ac = new OfflineAudioContext(1, 24000, 24000); const a = await ac.decodeAudioData(buf); return { ok: true, duration: a.duration, url }; }""")
        assert decoded_hello['ok'] and decoded_hello['duration'] > 0.4, decoded_hello

        assert not bad, bad
        assert not errors, errors
        print('PASS visual audio + Hello listen', decoded_hello, ' engine sounds decode over HTTP', {k: round(v, 3) for k, v in decoded.items()}, '; Academy quiz plays lingo-correct.mp3; KeloLingo tap + es_man; course art loads; no 4xx')
    finally:
        b.close()
