
# E2E de QA de Global Rooms (RTC simulado + meet.mjs local). Uso: python3 e2e-rooms-qa.py BASE OUT
import asyncio, sys, os, time, json
from playwright.async_api import async_playwright
BASE=sys.argv[1]; OUT=sys.argv[2]; os.makedirs(OUT, exist_ok=True)
ARGS=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']
res={}
def ok(k,v,note=''):
    res[k]=('VERIFICADO' if v else 'NO VERIFICADO')+((' - '+str(note)[:160]) if note else ''); print(k,'=>',res[k], flush=True)
def url(extra=''): return BASE+('&' if '?' in BASE else '?')+'cb=%d'%time.time()+extra
async def main():
    async with async_playwright() as pw:
        br=await pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=ARGS)
        errs=[]
        async def page(ctx, w=1280, h=800):
            p=await ctx.new_page(); await p.set_viewport_size({'width':w,'height':h})
            p.on('pageerror', lambda e: errs.append(str(e))); return p
        # 1) permisos denegados
        c0=await br.new_context()
        await c0.add_init_script(script="navigator.mediaDevices.getUserMedia=()=>Promise.reject(Object.assign(new Error('denied'),{name:'NotAllowedError'}))")
        p=await page(c0); await p.goto(url()); await p.wait_for_timeout(1500)
        msg=await p.inner_text('#lobbyMsg'); en=await p.is_enabled('[data-testid=join-call]')
        ok('Lobby con cámara/micro denegados: mensaje claro y se puede entrar igual', en and len(msg)>5, msg)
        await p.screenshot(path=OUT+'/qa-01-permisos-denegados.png'); await c0.close()
        # 2) código caducado: por diseño reabre una sala vacía con el mismo código (sobrevive reinicios de Render)
        ctx=await br.new_context(permissions=['camera','microphone'])
        await ctx.add_init_script(path=''+os.path.join(os.path.dirname(os.path.abspath(__file__)),'fake-mesh-rtc.js')+'')
        code='Q%05d'%(int(time.time())%99999)
        code=''.join(ch if ch in 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' else 'K' for ch in code)
        p=await page(ctx, 390, 844); await p.goto(url('&r='+code)); await p.wait_for_selector('[data-testid=join-call]')
        await p.fill('[data-testid=name-input]','Iván'); await p.click('[data-testid=join-call]')
        try: await p.wait_for_function("document.getElementById('roomState').textContent==='esperando'", timeout=20000); st=True
        except: st=False
        ok('?r= caducado/desconocido: reabre sala vacía «esperando» sin error', st, await p.inner_text('#roomState'))
        await p.screenshot(path=OUT+'/qa-02-sala-reabierta.png'); await p.close()
        p=await page(ctx); await p.route('**/meet-api/short/*', lambda r: r.fulfill(status=404, body='{}', headers={'access-control-allow-origin':'*'}))
        await p.goto(url('&r=ABC234')); await p.wait_for_selector('[data-testid=join-call]'); await p.click('[data-testid=join-call]')
        try: await p.wait_for_selector('[data-testid=room-error]:not([hidden])', timeout=20000); t=await p.inner_text('#roomErrText')
        except Exception as e: t='(sin aviso)'
        ok('Servidor responde 404 al código: aviso claro + botones', 'caduc' in t, t)
        await p.screenshot(path=OUT+'/qa-02b-sala-404.png')
        await p.click('[data-testid=room-error-new]'); await p.wait_for_timeout(1000)
        lob=await p.is_visible('#lobby'); bt=await p.inner_text('[data-testid=join-call]')
        ok('«Crear una reunión nueva» vuelve al lobby sin el código malo', lob and 'Nueva' in bt, bt); await p.close()
        # 3) sala llena (409)
        p=await page(ctx); await p.route('**/mesh/join', lambda r: r.fulfill(status=409, body='{}', headers={'access-control-allow-origin':'*'}))
        a0=await page(ctx); await a0.goto(url()); await a0.fill('[data-testid=name-input]','Host'); await a0.click('[data-testid=join-call]')
        await a0.wait_for_function("document.getElementById('inviteLink').value.includes('?r=')", timeout=30000); link=await a0.input_value('#inviteLink')
        await p.goto(link+'&cb=%d'%time.time()); await p.wait_for_selector('[data-testid=join-call]'); await p.click('[data-testid=join-call]')
        try: await p.wait_for_selector('[data-testid=room-error]:not([hidden])', timeout=20000); t=await p.inner_text('#roomErrText')
        except Exception as e: t='(sin aviso)'
        ok('Sala llena (409): «está llena (máximo 6 personas)»', 'llena' in t, t); await p.screenshot(path=OUT+'/qa-03-sala-llena.png'); await p.close()
        # 4) dos personas: mano, atajos, chat UI, salir con confirmación, título, aviso arriba
        b=await page(ctx, 390, 844); await b.goto(link+'&cb=%d'%time.time()); await b.fill('[data-testid=name-input]','Beto'); await b.click('[data-testid=join-call]')
        await b.wait_for_function("window.__keloRooms.S.peers.size===1 && [...window.__keloRooms.S.peers.values()][0].hello", timeout=30000)
        await a0.wait_for_function("window.__keloRooms.S.peers.size===1", timeout=20000)
        title=await a0.title(); ok('Título de la pestaña con el código de sala', title.startswith('Sala '), title)
        await a0.keyboard.press('Alt+KeyY')
        try: await b.wait_for_selector('.tile.peer.hand', timeout=8000); h=True
        except: h=False
        ok('Levantar la mano (Alt+Y) se ve en el otro (✋ en su recuadro)', h); await b.screenshot(path=OUT+'/qa-04-mano-movil.png')
        tb=await a0.evaluate("(()=>{const t=document.getElementById('toast').getBoundingClientRect();const c=document.getElementById('captions').getBoundingClientRect();return [Math.round(t.top),Math.round(c.top)]})()")
        ok('El aviso (toast) en llamada va arriba y no tapa los subtítulos', tb[0]<200, tb)
        m0=await a0.evaluate("window.__keloRooms.S.micOn"); await a0.keyboard.press('Alt+KeyA'); m1=await a0.evaluate("window.__keloRooms.S.micOn")
        await b.wait_for_timeout(1200); bm=await b.evaluate("[...window.__keloRooms.S.peers.values()][0].mic")
        ok('Atajo Alt+A silencia el micro y el otro lo ve', m0!=m1 and bm==m1, (m0,m1,bm)); await a0.keyboard.press('Alt+KeyA')
        await a0.keyboard.press('Alt+KeyH'); chatOpen=await a0.is_visible('[data-panel=chat]')
        await a0.fill('#chatInput','hola Beto'); await a0.press('#chatInput','Enter')
        try: await b.wait_for_function("document.getElementById('chatList').innerText.includes('hola Beto') || document.getElementById('toast').innerText.includes('hola Beto')", timeout=8000); got=True
        except: got=False
        ok('Alt+H abre chat y el mensaje escrito llega al otro', chatOpen and got)
        await a0.keyboard.press('Alt+KeyU'); ok('Alt+U abre Participantes (con ✋)', await a0.is_visible('[data-panel=people]'), await a0.inner_text('#peopleList'))
        await a0.screenshot(path=OUT+'/qa-05-escritorio-participantes.png')
        await a0.click('[data-testid=btn-leave]'); stillIn=await a0.evaluate("window.__keloRooms.S.inCall"); lbl=await a0.inner_text('[data-testid=btn-leave]')
        ok('Salir pide confirmación (segundo toque) si hay gente', stillIn and 'otra vez' in lbl, lbl)
        await a0.screenshot(path=OUT+'/qa-06-confirmar-salir.png')
        await a0.click('[data-testid=btn-leave]'); await a0.wait_for_timeout(600)
        ok('Segundo toque sale de verdad', not await a0.evaluate("window.__keloRooms.S.inCall"))
        try: await b.wait_for_function("window.__keloRooms.S.peers.size===0", timeout=15000); gone=True
        except: gone=False
        ok('El otro ve que salió', gone)
        ov=await b.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
        ok('Móvil 390px en llamada sin scroll horizontal', ov<=1, ov)
        ok('Sin errores JS (pageerror)', not errs, errs[:3])
        await br.close()
    json.dump(res, open(OUT+'/result-qa.json','w'), ensure_ascii=False, indent=1)
asyncio.run(main())
