"""Real offline browser trial, using a synthetic WAV microphone fixture (not a human mobile trial).
Start localhost:8873 serving site. Prepare the Vosk pack with the audited script.
"""
import os
import shutil
import shlex
import time
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('KELO_CHROME') or shutil.which('chromium'),args=shlex.split(os.environ.get('KELO_CHROME_ARGS',''))+['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+os.environ.get('KELO_SPEECH_FIXTURE','/tmp/kelo-test-speech.wav'),'--autoplay-policy=no-user-gesture-required'])
    context=browser.new_context(viewport={'width':390,'height':844},permissions=['microphone'])
    page=context.new_page()
    errors=[]; external=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.on('console',lambda msg:print('browser:',msg.type,msg.text[:250],flush=True) if msg.type=='error' else None)
    requests=[]
    page.on('request',lambda r: requests.append(r.url))
    page.goto('http://localhost:8873/academy/?view=lingo')
    page.get_by_role('link',name='Practicar conversación').first.click(timeout=30000)
    page.wait_for_url('**/academy/conversation/?from=academy')
    assert page.get_by_role('link',name='‹ KeloLingo').get_attribute('href')=='../?view=lingo'
    assert not any('/voice-pack/' in url for url in requests)
    requests.clear()
    page.on('request',lambda r: external.append(r.url) if not r.url.startswith(('http://localhost:8873/','blob:','data:')) else None)
    print('PASS: Academy → KeloLingo → same-window call entry',flush=True)
    for phrase,reply in [('I got a flat tire','Is the tire completely flat?'),('my car not working','Could you tell me a little more?')]:
        page.get_by_role('button',name='Iniciar llamada').click()
        page.get_by_text('Escucha completada',exact=False).wait_for(timeout=15000)
        page.locator('#answer').fill(phrase)
        page.get_by_role('button',name='Responder').click()
        page.get_by_text('1 / 5 objetivos').wait_for()
        assert reply in page.locator('#transcript').inner_text()
        page.get_by_text('Escucha completada',exact=False).wait_for(timeout=15000)
        if phrase=='I got a flat tire':
            # Exact founder sequence: the second generic reply retains the
            # known tire and does not fail or falsely advance the symptom.
            page.locator('#answer').fill('my car not working')
            page.get_by_role('button',name='Responder').click()
            page.get_by_text('Escucha completada',exact=False).wait_for(timeout=15000)
            assert page.locator('#transcript .character').last.inner_text().endswith('Is the tire completely flat?')
            assert '1 / 5 objetivos' in page.locator('#progress').inner_text()
            page.locator('#answer').fill('It is totally deflated')
            page.get_by_role('button',name='Responder').click()
            page.get_by_text('2 / 5 objetivos').wait_for()
            page.get_by_text('Escucha completada',exact=False).wait_for(timeout=15000)
        if phrase=='my car not working':
            assert "My car isn't working." in page.locator('#hintText').inner_text()
        page.get_by_role('button',name='Colgar').click()
        page.get_by_role('button',name='Nueva llamada').click()
    print('PASS: both founder-reported replies accepted with audible contextual follow-up',flush=True)
    if not os.environ.get('KELO_SKIP_RELOAD'):
        # Simulate the previous cache holding an installed recognition manifest.
        # Verify the v5 language update preserves it rather than forcing a download.
        page.evaluate('''async () => {
          const previous=await caches.open('kelo-call-lab-v4');
          const url=new URL('./voice-pack/manifest.json',location.href);
          await previous.add(url);
        }''')
        page.get_by_role('button',name='Preparar práctica sin internet').click()
        page.get_by_text('Práctica de texto y audio guardada',exact=False).wait_for(timeout=30000)
        page.wait_for_function("async () => !await caches.has('kelo-call-lab-v4')")
        assert page.evaluate('''async () => {
          const current=await caches.open('kelo-call-lab-v5');
          return Boolean(await current.match(new URL('./voice-pack/manifest.json',location.href))) &&
                 Boolean(await current.match(new URL('./audio/dialogue-intent.mp3',location.href)));
        }''')
        print('PASS: new natural audio and previous recognition cache migrated',flush=True)
    page.get_by_role('button',name='Preparar reconocimiento local (Vosk)').click()
    page.get_by_text('Modelo Vosk local preparado',exact=False).wait_for(timeout=180000)
    if not os.environ.get('KELO_SKIP_RELOAD'):
        context.set_offline(True)
        page.reload(wait_until='domcontentloaded')
        page.get_by_role('button',name='Iniciar con voz').click()
    else:
        page.get_by_role('button',name='Iniciar llamada').click()
    page.get_by_text('Escucha completada',exact=False).wait_for(timeout=180000)
    context.set_offline(True)
    page.get_by_role('button',name='Hablar (local)').click()
    deadline=time.monotonic()+40
    while not page.locator('#answer').input_value() and time.monotonic()<deadline:
        time.sleep(.2)
    assert page.locator('#answer').input_value(), page.locator('#voiceStatus').inner_text()
    transcript=page.locator('#answer').input_value()
    print('Offline microphone transcription:',repr(transcript),flush=True)
    assert 'start' in transcript, transcript
    # Learner can correct imperfect local recognition before submitting.
    page.locator('#answer').fill('My car will not start')
    page.get_by_role('button',name='Responder').click()
    page.get_by_text('1 / 5 objetivos').wait_for()
    page.get_by_text('Escucha completada',exact=False).wait_for(timeout=15000)
    turns=['yes','how much does it cost','tomorrow','yes']
    for index,text in enumerate(turns):
        page.locator('#answer').fill(text)
        page.get_by_role('button',name='Responder').click()
        if index<len(turns)-1:
            page.get_by_text('Escucha completada',exact=False).wait_for(timeout=15000)
    # The final reply finishes playing before the UI switches to the summary.
    # The audio status exists but is hidden after that transition.
    page.get_by_text('5 de 5 objetivos').wait_for(timeout=15000)
    assert 'Escucha completada' in page.locator('#voiceStatus').text_content()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    assert not external,external
    print('PASS: '+('in-session offline' if os.environ.get('KELO_SKIP_RELOAD') else 'offline reload')+', real Vosk audio-to-text, goal progression, prerecorded response playback, no external requests, 390px viewport',flush=True)
    context.set_offline(False)
    page.get_by_role('link',name='‹ KeloLingo').click()
    page.get_by_role('link',name='Practicar conversación').first.wait_for(timeout=30000)
    print('PASS: return to KeloLingo',flush=True)
    browser.close()
