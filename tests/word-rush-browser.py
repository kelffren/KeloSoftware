"""KELO Word Rush (/word-rush/) — pruebas P0 de lógica y guardado (v6.5).
Cubre: (1) con 0 corazones la palabra NO se conquista ni suma racha; (2) la racha se reinicia si la última fecha
no es ayer ni hoy y sigue si fue ayer; (3) el Árbol de Palabras registra aciertos/fallos de Word Rush y el jefe usa
el parámetro good; (4) localStorage robusto: "null", JSON corrupto, tipos raros, setItem que lanza error;
(5) si words-data.js falla: aviso claro, sin «0 / 721» falso, con reintento. También: sin errores JS en carga normal.
Uso:  python3 -m http.server 8872 -d site   y en otra terminal   python3 tests/word-rush-browser.py
(KELO_BASE=http://localhost:8872 por defecto; CHROME=/ruta/al/chrome opcional; sale con código 1 si algo falla)."""
import json
import os
import sys
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

BASE = os.environ.get('KELO_BASE', 'http://localhost:8872')
URL = BASE + '/word-rush/'
fails = []

def check(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' · ' + str(extra) if extra and not cond else ''))
    if not cond:
        fails.append(name)

def day(offset):  # formato que usa el juego: new Date().toDateString()
    return (date.today() + timedelta(days=offset)).strftime('%a %b %d %Y')

with sync_playwright() as p:
    exe = os.environ.get('CHROME')
    launch = {'executable_path': exe} if exe else {'channel': 'chrome'}
    try:
        b = p.chromium.launch(**launch, args=['--no-sandbox'])
    except Exception:
        b = p.chromium.launch(args=['--no-sandbox'])

    def page(init=None, route=None, w=390, h=844):
        ctx = b.new_context(viewport={'width': w, 'height': h})
        if init:
            ctx.add_init_script(init)
        if route:
            ctx.route(route, lambda r: r.abort())
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL)
        pg.wait_for_selector('#play, .deckwarn', timeout=15000)
        return pg, errs

    def seed(obj):
        return "localStorage.setItem('kelo-word-rush',%s)" % json.dumps(json.dumps(obj))

    # 0) carga normal sin errores y con el mazo completo
    pg, errs = page()
    check('carga normal sin errores JS', errs == [], errs)
    check('mazo completo 721', pg.evaluate('W.length') == 721 and '/721' in pg.inner_text('#xplabel').replace(' ', ''))
    check('sin aviso de mazo ni de guardado', pg.locator('.deckwarn').count() == 0 and pg.locator('#savenote').is_hidden())

    # 1) 0 corazones no conquista ni suma racha; terminar con corazones sí
    pg, _ = page()
    pg.click('#play'); pg.wait_for_selector('#go'); pg.click('#go')
    focus = pg.evaluate('focus[0]')
    pg.evaluate("answer(false,'x',0,0,false); hearts=1; answer(false,'x',0,0,false)")
    pg.wait_for_selector('#chest', timeout=8000)
    st = pg.evaluate("JSON.parse(localStorage.getItem('kelo-word-rush'))")
    check('0 corazones: palabra NO conquistada', focus not in st['done'], st['done'])
    check('0 corazones: racha NO suma', st['streak'] == 0 and st.get('last', '') == '', st)
    check('0 corazones: texto explica que no es tuya', 'todavía no es tuya' in pg.inner_text('.scene'))
    pg.evaluate("startSession(); chest()")
    st = pg.evaluate("JSON.parse(localStorage.getItem('kelo-word-rush'))")
    check('con corazones: palabra conquistada y racha 1', len(st['done']) == 1 and st['streak'] == 1, st)

    # 2) racha: ayer continúa, hace 3 días reinicia, valor sin fecha reinicia; se ve en pantalla al abrir
    for label, last, streak, want in [('ayer', day(-1), 4, 5), ('hoy', day(0), 4, 4), ('hace 3 días', day(-3), 9, 1), ('sin fecha', '', 9, 1)]:
        pg, _ = page(seed({'done': [], 'streak': streak, 'last': last}))
        if label in ('hace 3 días', 'sin fecha'):
            check('racha ' + label + ': al abrir se muestra 0', '0 días' in pg.inner_text('#streak'), pg.inner_text('#streak'))
        pg.evaluate('focus=W[nextWord()]; hearts=3; chest()')
        got = pg.evaluate('S.streak')
        check('racha ' + label + ' -> ' + str(want), got == want, got)

    # 3) Árbol de Palabras
    pg, _ = page()
    pg.click('#play'); pg.wait_for_selector('#go'); pg.click('#go'); pg.wait_for_selector('.opt')
    w = pg.evaluate('queue[qi].w[0]')
    pg.evaluate("answer(true,'ok',1,1,false)")
    arbol = pg.evaluate("JSON.parse(localStorage.getItem('kelo-arbol-v1')||'{}')")
    check('Árbol: acierto de Word Rush registrado (a>=1)', arbol.get('m', {}).get(w, {}).get('a', 0) >= 1, arbol)
    w2 = pg.evaluate('queue[qi].w[0]')
    pg.evaluate("answer(false,'no',1,1,false)")
    arbol = pg.evaluate("JSON.parse(localStorage.getItem('kelo-arbol-v1')||'{}')")
    check('Árbol: fallo registrado (i>=1)', arbol['m'][w2].get('i', 0) >= 1, arbol)
    bw = pg.evaluate('focus')
    pg.evaluate("bossHP=3;bossHits=0;hearts=3;bossHit(true,focus,1,1)")
    a1 = pg.evaluate("JSON.parse(localStorage.getItem('kelo-arbol-v1')).m[focus[0]]")
    pg.evaluate("bossHit(false,focus,1,1)")
    a2 = pg.evaluate("JSON.parse(localStorage.getItem('kelo-arbol-v1')).m[focus[0]]")
    check('Árbol: jefe acierto usa good (a sube, +15)', a1.get('a', 0) >= 1 and a1.get('pts', 0) >= 15, a1)
    check('Árbol: jefe fallo registra fallo, no acierto', a2.get('i', 0) >= 1 and a2.get('a', 0) == a1.get('a', 0), (a1, a2))

    # 4) localStorage robusto
    cases = {
        '"null"': "localStorage.setItem('kelo-word-rush','null')",
        'JSON corrupto': "localStorage.setItem('kelo-word-rush','{no json')",
        'arreglo': "localStorage.setItem('kelo-word-rush','[1,2]')",
        'número': "localStorage.setItem('kelo-word-rush','42')",
        'tipos raros': "localStorage.setItem('kelo-word-rush',JSON.stringify({done:'abc',streak:'x',xp:-5,gems:null,last:7,visit:'ayer',pace:'lento'}))",
        'done con basura': "localStorage.setItem('kelo-word-rush',JSON.stringify({done:['be',3,null,'be','the'],streak:2,xp:10}))",
    }
    for name, init in cases.items():
        pg, errs = page(init)
        ok = pg.locator('#play').count() == 1 and errs == []
        check('estado ' + name + ': arranca sin errores', ok, errs)
        S = pg.evaluate('S')
        sane = isinstance(S['done'], list) and all(isinstance(x, str) for x in S['done']) and all(isinstance(S[k], int) and S[k] >= 0 for k in ('streak', 'xp', 'gems')) and isinstance(S['last'], str) and 0.7 <= S['pace'] <= 1.6
        check('estado ' + name + ': migrado a tipos válidos', sane, S)
        pg.click('#play'); pg.wait_for_selector('#go'); pg.evaluate('hearts=3; chest()')
        check('estado ' + name + ': se puede jugar y conquistar', pg.locator('#chest').count() == 1)
    pg, _ = page(cases['done con basura'])
    check('done con basura: conserva slugs válidos sin duplicar', pg.evaluate('S.done') == ['be', 'the'], pg.evaluate('S.done'))
    pg, _ = page(cases['JSON corrupto'])
    check('JSON corrupto: guarda copia de respaldo', pg.evaluate("localStorage.getItem('kelo-word-rush-corrupt')") == '{no json')
    # setItem lanza (modo privado / cuota): el juego arranca y se juega en memoria
    pg, errs = page("Storage.prototype.setItem=function(){throw new DOMException('quota','QuotaExceededError')}")
    check('setItem lanza: arranca sin errores', pg.locator('#play').count() == 1 and errs == [], errs)
    check('setItem lanza: aviso visible de que no se guarda', pg.locator('#savenote').is_visible())
    pg.click('#play'); pg.wait_for_selector('#go'); pg.click('#go'); pg.evaluate('hearts=3; chest()')
    check('setItem lanza: se puede terminar una sesión', pg.locator('#chest').count() == 1 and pg.evaluate('S.done.length') == 1)
    # getItem lanza
    pg, errs = page("Storage.prototype.getItem=function(){throw new DOMException('denied','SecurityError')}")
    check('getItem lanza: arranca sin errores', pg.locator('#play').count() == 1 and errs == [], errs)

    # 5) words-data.js falla
    pg, errs = page(route='**/kelo-audio/words-data.js*')
    txt = pg.inner_text('#xplabel')
    check('mazo caído: aviso claro visible', pg.locator('.deckwarn').is_visible() and 'No se pudo cargar el mazo' in pg.inner_text('.deckwarn'))
    check('mazo caído: NO muestra «0 / 721»', '721' not in txt and '/ 25' in txt, txt)
    check('mazo caído: botón Reintentar', pg.locator('#retryDeck').count() == 1)
    check('mazo caído: sin errores JS', errs == [], errs)
    pg.click('#play'); pg.wait_for_selector('#go')
    check('mazo caído: aún se puede jugar el mazo básico', True)
    b.close()

print('\n%d fallos' % len(fails) if fails else '\nTODO OK')
sys.exit(1 if fails else 0)
