"""Serve site on 127.0.0.1:8872. All study requests intercepted locally."""
import datetime
import json
import shutil
from playwright.sync_api import sync_playwright, expect

prices = dict(zip('m5 m10 m20 m30 m40 m50 m60 d1 d2 d3 d7 d14 d30'.split(),
                  [49,79,129,169,199,229,249,299,449,549,799,1099,1499]))
config = dict(daily=15,weekly=75,gems=20,bonus=5,prices=prices,instructions='')
state = dict(config=config,code='demo',today=0,week=0,reward=0,paid=0)
events = []

def respond(route):
    headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
    if route.request.method=='OPTIONS':
        return route.fulfill(headers=headers,status=204)
    req=route.request.post_data_json
    action,data=req['action'],req['data']
    events.append(action)
    if action=='tick':
        state['today']+=data['seconds']
        state['week']+=data['seconds']
    if action=='order':
        state.update(order=dict(status='pending',sku=data['sku'],cents=data['cents'],id='demo'))
    if action=='cancel':
        state.pop('order')
    if action=='redeem':
        state.update(claimed=True,claimId=data['id'],reward=300)
    if action=='save':
        config.update(data)
    state.update(now=datetime.datetime.now(datetime.timezone.utc).isoformat())
    route.fulfill(headers=headers,json=dict(state,orders=[]))

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':795},has_touch=True,service_workers='block')
    p.context.route('**/rpc/kelo_study_time',respond)
    p.on('dialog',lambda d:d.accept())
    p.set_default_timeout(5000)
    p.add_init_script("localStorage.setItem('kelo.academy.llamada.v1',JSON.stringify({enabled:false}))")
    p.goto('http://127.0.0.1:8872/academy/',wait_until='domcontentloaded')
    p.tap('.st-clock')
    panel=p.locator('.study-panel[open]')
    expect(panel).to_contain_text('15 min 00 s')
    p.wait_for_timeout(350)
    p.screenshot(path='/tmp/shop.png')
    panel.locator('.st-grid button').first.tap()
    panel.get_by_text('Solicitar compra').tap()
    panel.get_by_text('Cancelar solicitud').tap()
    panel.get_by_text('Canjear 20').tap()
    expect(panel).to_contain_text('20 min 00 s')
    assert 'tick' not in events
    # Mismo elemento durante la animación y al recibir el primer tick del servidor.
    meters=p.locator('.st-clock [role=progressbar]')
    day=meters.first.element_handle()
    week=meters.last.element_handle()
    assert day.get_attribute('aria-valuenow')=='900'
    p.evaluate("document.querySelector('#content').dataset.studying='true'")
    panel.get_by_text('Continuar').tap()
    p.wait_for_function("document.querySelector('.st-clock .st-track').ariaValueNow < 900")
    p.wait_for_timeout(250)
    assert 0 < 900-int(day.get_attribute('aria-valuenow')) < 4
    assert int(week.get_attribute('aria-valuenow'))==int(day.get_attribute('aria-valuenow'))+3600
    assert '14:' in p.locator('.st-clock').inner_text()
    assert day.evaluate("el=>el.firstChild.getBoundingClientRect().width < el.getBoundingClientRect().width")
    p.wait_for_timeout(10500)
    assert 'tick' in events and int(day.get_attribute('aria-valuenow'))<=890
    p.screenshot(path='/tmp/seconds.png')
    p.tap('.st-clock')
    p.wait_for_timeout(500)
    paused=day.get_attribute('aria-valuenow')
    p.wait_for_timeout(1300)
    assert paused==day.get_attribute('aria-valuenow')
    events.clear()
    state.update(today=900,week=900,reward=0)
    p.evaluate("document.querySelector('#content').dataset.studying='true'")
    panel.get_by_text('Continuar').tap()
    p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(panel).to_contain_text('Tu tiempo se agotó')
    p.keyboard.press('Escape')
    expect(panel).to_be_visible()
    state.update(paid=300)
    p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    panel.get_by_text('Continuar').tap()
    p.wait_for_timeout(2200)
    p.tap('.st-clock')
    p.wait_for_timeout(350)
    assert 'tick' in events
    panel.get_by_text('Continuar').tap()
    p.evaluate("async()=> (await import('/dashboard/study-admin.mjs')).studyAdmin({ensure:async()=>{},token:()=>''})")
    p.wait_for_timeout(350)
    p.screenshot(path='/tmp/admin.png')
    panel.get_by_label('Minutos al día').fill('18')
    panel.get_by_text('Guardar límites y precios').tap()
    expect(panel).to_contain_text('Panel actualizado')
    assert config['daily']==18
    print(events)
    b.close()
