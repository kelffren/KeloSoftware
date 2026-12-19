"""Prueba el motor, las cuatro entradas, el audio y la ronda mixta en un perfil aislado."""
import json, os, shutil, subprocess
from playwright.sync_api import sync_playwright

catalog = json.loads(subprocess.check_output(["node","--input-type=module","-e",
    "import {lessons} from './site/aprende/kelo-lecciones/catalogo.mjs'; console.log(JSON.stringify(lessons))"]))
base=os.getenv("BASE","http://localhost:8873/aprende/")
webkit=bool(os.getenv("WEBKIT"))
with sync_playwright() as pw:
    browser=pw.webkit.launch() if webkit else pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=browser.new_page(viewport={"width":320 if webkit else 390,"height":675 if webkit else 795},
                       has_touch=True,is_mobile=True,reduced_motion="reduce" if webkit else "no-preference",
                       ignore_https_errors=True)
    p.set_default_timeout(12000)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("response",lambda r:errors.append(r.url) if r.status>=400 and 'favicon' not in r.url else None)
    p.add_init_script("""window.fx=0;window.voices=0;
      Object.defineProperty(navigator,'share',{value:async data=>{window.shared=data.url}});
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.buffer?.length>1)fx++;
        return start.apply(this,args)
      };
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        this.addEventListener('playing',()=>voices++,{once:true});
        return play.call(this)
      }""")
    loc=p.locator('#kelo-game').locator
    def tap(s):loc(s).first.tap()
    def shot(name):
        p.wait_for_timeout(270)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if os.getenv('SHOT'):p.screenshot(path=os.getenv('SHOT')+name+'.png')
    def answer(line,kind):
        en,es,word,_=line
        if kind=='order':
            tap('.bank .tile')
            tap('.tray .tile')
            for w in en.split():
                loc('.bank').get_by_role('button',name=w,exact=True,disabled=False).first.tap()
        else:
            text={'gap':word.upper(),'chat':en,'listen':es}[kind]
            loc('.bank').get_by_text(text,exact=True).tap()
        loc('.feedback.good').wait_for()
    p.goto(base+catalog[0]['slug']+'/')
    tap('button.listen')
    p.wait_for_function('voices>0')
    tap('.rate')
    tap('.clue')
    loc('p.clue').wait_for()
    tap('.bank .choice')
    loc('.retry').wait_for()
    p.wait_for_function('fx>0')
    shot('error')
    for i,l in enumerate(catalog):
        loc('.scene').wait_for()
        assert l['slug'] in p.url
        tap('[aria-label="Compartir"]')
        assert p.evaluate('window.shared')==base+l['slug']+'/'
        for step,kind in enumerate(['gap','listen','order','chat','gap','gap']):
            if step==1 and i==0:p.reload()
            loc('.card.'+kind).wait_for()
            assert loc('.count').inner_text()==str(step+1)+' de 6'
            if step==5:
                n=p.evaluate("slug=>JSON.parse(localStorage.getItem('kelo-lecciones-v1'))[slug].queue[5]",l['slug'])
            else:n=step
            if step==1:
                assert loc('.place svg').bounding_box()['width']<=18
                assert loc('button.listen svg').bounding_box()['width']>=44
                tap('button.listen')
                p.wait_for_function('voices>0')
            if i==0 and step in [1,2]:shot(kind)
            answer(l['lines'][n],kind)
            if i==0 and step==0:shot('correct')
            tap('.actions .gold')
        loc('.result').wait_for()
        print(l['slug'],'OK',flush=True)
        if not i:
            shot('result')
            tap('.result .secondary')
            answer(l['lines'][0],'gap')
            tap('.actions .gold')
        tap('.result .gold')
    loc('.scene').wait_for()
    assert 'modo=mezcla' in p.url
    shot('mix')
    deck=[line for l in catalog for line in l['lines']]
    for i in range(6):
        loc('.card.gap').wait_for()
        meaning=loc('.prompt p').inner_text()
        answer(next(line for line in deck if line[1]==meaning),'gap')
        tap('.actions .gold')
    tap('.result .gold')
    loc('.card.gap').wait_for()
    assert loc('.count').inner_text()=='1 de 6'
    tap('.tool')
    assert loc('dialog .route').count()==len(catalog)
    tap('dialog .route')
    loc('.scene').wait_for()
    tap('a[href="?guia=1"]')
    p.locator('#kl-return').wait_for()
    assert p.locator('#quiz').count()==1
    print('Errores',errors[:3])
    assert not errors
    print('PASS')
    browser.close()
