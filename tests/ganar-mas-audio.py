"""Servidor local en 8872. WEBKIT=1 selecciona WebKit en lugar de Chromium."""
from playwright.sync_api import sync_playwright
import os
from shutil import which

with sync_playwright() as pw:
    webkit = os.getenv('WEBKIT')
    b = pw.webkit.launch() if webkit else pw.chromium.launch(executable_path=which('chromium'))
    p = b.new_page(**pw.devices['iPhone 13'], ignore_https_errors=True)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(18000)
    p.add_init_script("""
      Object.defineProperty(window,'speechSynthesis',{value:undefined});
      window.tracks=[]; window.effects=[];
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        if(this.src.endsWith('.mp3')) {
          tracks.push(this.src); window.track=this;
        }
        return play.call(this);
      };
      const buffers=new WeakMap(),raw=new WeakMap();
      const read=Response.prototype.arrayBuffer;
      Response.prototype.arrayBuffer=async function(){
        const data=await read.call(this);
        if(this.url.includes('/assets/sfx/')) raw.set(data,this.url.split('/').pop().split('.')[0]);
        return data;
      };
      const decode=AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData=function(data,ok,bad){
        return decode.call(this,data,b=>{buffers.set(b,raw.get(data));ok?.(b)},bad);
      };
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if(buffers.has(this.buffer)) effects.push(buffers.get(this.buffer));
        return start.apply(this,args);
      };
    """)
    url = os.getenv('URL','http://localhost:8872/academy/?view=ganar-mas')
    p.goto(url,wait_until='domcontentloaded')
    def tap(selector, i=0):
        close = p.locator('#keloRelease button:visible').first
        if close.is_visible() and close.inner_text().strip() == '×': close.tap()
        p.locator(selector).nth(i).tap()
    def hear(selector, i=0, rate=None):
        n = p.evaluate('tracks.length')
        tap(selector,i)
        p.wait_for_function('n=>tracks.length>n && track.currentTime>.09 && !track.error && !track.muted',arg=n)
        if rate:
            assert abs(p.evaluate('track.playbackRate')-rate)<.015
        print(selector, p.evaluate('tracks.at(-1).split("/").pop()'),flush=True)
    hear('.gme-speak')
    tap('.gme-episode .gme-start')
    p.locator('.gme-narrate').wait_for()
    if os.getenv('SHOT'):
        p.wait_for_timeout(950)
        p.screenshot(path=os.environ['SHOT'])
    hear('.gme-narrate')
    assert p.locator('.gme-wave.speaking').count()
    hear('.gme-outline-btn',0,.95)
    hear('.gme-outline-btn',1,.65)
    assert p.evaluate('tracks.at(-1)===tracks.at(-2)')
    for i in range(3):
        hear('.gme-part-row',i,.8)
    assert p.evaluate('new Set(tracks.slice(-3)).size===3')
    tap('.gme-mute')
    assert p.evaluate('track.paused') and p.locator('.gme-narrate').is_disabled()
    tap('.gme-mute')
    hear('.gme-narrate')
    tap('.gme-continue')
    hear('.gm-listen-giant')
    wrong = p.locator('.gm-first-win-opt').filter(has_not_text='Hello!').first
    wrong.tap()
    p.locator('.gm-first-win-opt').filter(has_text='Hello!').first.tap()
    p.wait_for_function("effects.includes('wrong') && effects.includes('correct_0')")
    print(p.evaluate('effects'),flush=True)
    hear('.gm-narrator-repeat')
    tap('.gm-narrator-toggle')
    assert p.evaluate('track.paused')
    # Ronda completa. Registrar búferes reproducidos y comprobar que el efecto
    # de una respuesta no dispara además el clic normal de navegación.
    p.wait_for_load_state("networkidle")
    p.evaluate("""localStorage.setItem('kelo-ganar-mas-resume-v1',
        JSON.stringify({day:1,step:2,part:0}))""")
    tap('.gm30-back')
    tap('.gme-resume')
    p.locator('.gm-turn-answer').first.wait_for()
    p.wait_for_load_state('networkidle')
    p.evaluate("effects.length=0")
    tap('.gm-guide summary')
    p.wait_for_function("effects.includes('release')")
    tap('.gm-mute')
    tap('.gm-guide summary')
    assert p.evaluate('effects.length') == 1
    tap('.gm-guide summary')
    tap('.gm-mute')
    tap('.gm-guide summary')
    p.evaluate("effects.length=0")
    for answer in ['How','Hello','I','today']:
        p.locator('.gm-turn').get_by_role('button',name=answer,exact=True).tap()
    p.locator('.gm-turn.complete').wait_for()
    p.wait_for_function("effects.includes('streak')")
    print('ronda',p.evaluate('effects'),flush=True)
    assert p.evaluate('effects') == ['wrong','correct_0','correct_1','streak']
    assert not errors,errors
    b.close()
