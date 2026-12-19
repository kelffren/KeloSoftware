"""Recorrido táctil del vestíbulo. WEBKIT=1 usa WebKit a 320 px."""
import os
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    narrow = bool(os.getenv("WEBKIT"))
    browser = pw.webkit.launch() if narrow else pw.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page(viewport={"width":320 if narrow else 390,"height":615},
                            is_mobile=True, has_touch=True,
                            reduced_motion="reduce" if narrow else "no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(9000)
    page.route("**/pwa-update.js*",lambda r:r.abort())
    page.add_init_script("""
      localStorage.setItem('kelo.academy.llamada.v1','{"enabled":false}');
      window.effects = 0;
      window.clips = [];
      document.addEventListener('playing',e=>window.clips.push(e.target.currentSrc),true);
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args) {
        if(this.buffer?.length>1) window.effects++;
        return start.apply(this,args);
      };
    """)
    page.goto(os.getenv("URL","http://localhost:8872/academy/?view=discover"), wait_until="domcontentloaded")
    loc = page.locator

    def check():
        assert loc("#scroll").evaluate("s=>s.scrollWidth<=s.clientWidth")

    def tab(view):
        loc(f'[data-knw-item="{view}"]').tap()
        page.wait_for_function("v=>location.search.includes('view='+v)",arg=view)
        page.wait_for_timeout(550)
        check()

    loc(".hm-menu-btn").tap()
    assert loc("#menu").is_visible()
    page.keyboard.press("Escape")
    assert loc("#menu").is_hidden()
    loc(".hm1-stat").first.tap()
    assert loc(".ap-stat-help").is_visible()
    loc(".hm1-stat").first.tap()
    assert loc(".ap-stat-help").is_hidden()
    loc(".hm1-phrase").tap()
    assert loc(".ap-meaning").is_visible()
    page.wait_for_function("clips.length>0")
    print("Audio",page.evaluate("clips[0].slice(-70)"),flush=True)
    tab("juegos")
    for label, count in [("Hablar",1),("Palabras",2),("Aventura",1),("Rapidez",1),("Todos",5)]:
        loc(".ap-filters").get_by_text(label,exact=True).tap()
        assert loc(".jg-card:visible").count()==count
    tab("courses")
    loc(".ap-plan summary").tap()
    assert loc(".ap-plan p:visible").count()==3
    loc(".cp-search input").fill("Ciudadanía")
    assert not loc(".cp-card").is_visible()
    tab("mine")
    loc(".ap-details summary").tap()
    assert loc(".ap-details[open]").is_visible()
    page.wait_for_function("effects>0")
    loc(".ap-effects").tap()
    assert loc(".ap-effects").get_attribute("aria-checked")=="false"
    before=page.evaluate("effects")
    tab("discover")
    loc(".hm1-stat").last.tap()
    page.wait_for_timeout(300)
    assert page.evaluate("effects")==before
    print("Efectos",before,flush=True)
    page.evaluate("""localStorage.setItem('kelo-ganar-mas-v2',JSON.stringify({days:{1:{done:true}}}))""")
    page.reload(wait_until="domcontentloaded")
    assert "DÍA 2" in loc(".hm-eyebrow").first.inner_text().upper()
    assert "Hello! How" not in loc(".hm1-phrase").inner_text()
    assert not errors,errors
    print("PASS")
    browser.close()
