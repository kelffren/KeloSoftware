from playwright.sync_api import sync_playwright
import os
import shutil
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('KELO_CHROME') or shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
 c=b.new_context(viewport={'width':390,'height':844},service_workers='block')
 pg=c.new_page(); errors=[]; pg.on('pageerror',lambda err:errors.append(str(err)))
 claims=[]
 def api(route):
  url=route.request.url
  if 'grant_type' in url: data={'user':{'id':'u','app_metadata':{'kelo_seller':True}},'access_token':'abc','refresh_token':'r','expires_at':4000000000}
  elif 'kelo_home' in url: data={'team':['Equipo QA'],'candidate':None,'requests':0,'activity':[]}
  elif 'kelo_crm_queue' in url:
   off=int(url.split('offset=')[-1]);data=[{'id':str(i),'label':'Cliente '+str(i),'stage':'new','attention':'pending','requested':str(i) in claims} for i in range(off,min(1000,off+250))]
  elif 'kelo_crm_action' in url: claims.append(route.request.post_data_json['p_id']);data={'ok':True}
  elif 'kelo_connect' in url: data={'rooms':[], 'incoming':[], 'people':[], 'notifications':[]}
  else: data=[]
  route.fulfill(json=data)
 pg.route('https://*.supabase.co/**',api)
 pg.goto('http://localhost:8872/#demo')
 dialog=pg.locator('#practiceDialog')
 dialog.get_by_role('button',name='Solicitar este chat').click()
 dialog.get_by_role('button',name='Administrador',exact=True).click()
 dialog.get_by_role('button',name='Revisar solicitudes').click()
 dialog.get_by_role('button',name='Aprobar',exact=True).click()
 dialog.get_by_role('button',name='Vendedor',exact=True).click()
 dialog.get_by_role('button',name='Continuar mi chat').click()
 dialog.get_by_label('Mensaje de práctica').fill('Prueba aislada')
 dialog.get_by_role('button',name='Enviar en la demo').click()
 dialog.get_by_role('log').get_by_text('Prueba aislada',exact=True).wait_for()
 assert not claims
 dialog.get_by_role('button',name='Salir de la demo').click()
 # Seller receives a specific decision and the selected recipient gets the approved conversation.
 for outcome in ['elsewhere','unqualified','closed']:
  pg.wait_for_function("location.hash === ''")
  pg.goto('http://localhost:8872/#demo');pg.reload()
  dlg=pg.locator('#practiceDialog')
  dlg.get_by_role('button',name='Solicitar este chat',exact=True).click()
  dlg.get_by_role('button',name='Abrir bandeja de chats').click()
  dlg.get_by_role('button',name='Mi bandeja',exact=True).click()
  dlg.get_by_role('button',name='Pendientes',exact=True).click()
  assert dlg.locator('.chat-list').nth(1).locator('.chat-row').count()==1
  dlg.get_by_role('button',name='Administrador',exact=True).click()
  dlg.get_by_role('button',name='Revisar solicitudes').click()
  dlg.get_by_label('Decisión sobre Comprador 1').select_option(outcome)
  if outcome=='elsewhere': dlg.get_by_label('Vendedor destinatario').select_option('Ana')
  if outcome=='unqualified': dlg.get_by_label('Requisito de la oferta').fill('Entregas en Queens')
  dlg.get_by_role('button',name='Confirmar decisión').click()
  dlg.get_by_text('Sin solicitudes pendientes.',exact=True).wait_for()
  dlg.get_by_role('button',name='Vendedor',exact=True).click()
  dlg.get_by_role('button',name='Avisos (1)').click()
  expected={'elsewhere':'se asignó a otro vendedor','unqualified':'Entregas en Queens','closed':'el comprador no cumple'}
  dlg.get_by_text(expected[outcome],exact=False).wait_for()
  dlg.get_by_role('button',name='Abrir ficha').click()
  assert not dlg.get_by_label('Mensaje de práctica').count()
  if outcome=='elsewhere':
   dlg.get_by_label('Vendedor de la demo').select_option('Ana')
   dlg.get_by_role('button',name='Aprobados',exact=True).click()
   assert dlg.locator('.chat-list').nth(1).locator('.chat-row').count()==1
  dlg.get_by_role('button',name='Salir de la demo').click()
 # The same priority model handles touch and mouse across the two layouts.
 for touch,width in [(True,390),(False,1200)]:
  practice=b.new_context(viewport={'width':width,'height':860},has_touch=touch,service_workers='block')
  tab=practice.new_page();tab.goto('http://localhost:8872/#demo-chats')
  inbox=tab.locator('.practice-inbox')
  inbox.wait_for();all_rows=inbox.locator('.chat-list').first.locator('.chat-row')
  assert all_rows.count()==100
  if touch: inbox.get_by_role('button',name='Mi bandeja',exact=True).click()
  inbox.get_by_role('button',name='Aprobados',exact=True).click()
  ordered=inbox.locator('.chat-list').nth(1).locator('.chat-row')
  assert ordered.count()==12
  handle=ordered.nth(2).locator('.drag-grip').bounding_box()
  first=ordered.first.bounding_box()
  x=handle['x']+handle['width']/2;y=handle['y']+handle['height']/2;end=first['y']+first['height']/2
  if touch:
   client=practice.new_cdp_session(tab)
   for kind,points in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':x,'y':end}]),('touchEnd',[])]:
    client.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
  else:
   tab.mouse.move(x,y);tab.mouse.down();tab.mouse.move(x,end,steps=6);tab.mouse.up()
  tab.wait_for_function("document.querySelectorAll('.chat-list')[1].firstElementChild.dataset.id==='91'")
  inbox.get_by_role('button',name='Solicitar chat',exact=True).click()
  inbox.get_by_role('button',name='Aprobados',exact=True).click()
  assert ordered.first.get_attribute('data-id')=='91'
  practice.close()
 pg.locator('#email').fill('tester');pg.locator('#key').fill('abcdefgh1234');pg.locator('#login button.primary').click()
 pg.wait_for_selector('#homeView .home-next')
 pg.locator('[data-view=crm]').click()
 pg.wait_for_selector('#crmQueue button'); print('mounted CRM rows:',pg.locator('#crmQueue button').count()); assert pg.locator('#crmQueue button').count()<30
 pg.locator('#crmQueue button').first.focus();pg.keyboard.press('End')
 pg.get_by_role('button',name='Cliente 999',exact=False).click()
 c.set_offline(True);pg.get_by_role('button',name='Solicitar este chat').click()
 assert not claims and pg.evaluate("localStorage.getItem('kelo.claim.u.999')")=='1'
 c.set_offline(False);pg.wait_for_function("!localStorage.getItem('kelo.claim.u.999')")
 assert claims==['999']; print('Offline claim reconciled once')
 pg.locator('[data-view=connect]').click()
 pg.wait_for_selector('#connectView .kc')
 pg.locator('[data-view=crm]').click()
 pg.wait_for_selector('#crmQueue button')
 assert pg.url=='http://localhost:8872/' and pg.evaluate("performance.getEntriesByType('navigation').length")==1
 print('Chat navigation reused document',errors);assert not errors

 # Both mobile entry points mount the shared CRM and expose the admin queue.
 for path in ('/', '/connect-preview/'):
  admin_context=b.new_context(viewport={'width':390,'height':844},service_workers='block')
  page=admin_context.new_page(); page_errors=[]; page.on('pageerror',lambda err:page_errors.append(str(err)))
  pending=[{'opportunity_id':'op','seller':'seller','label':'Comprador QA','seller_name':'Vendedor QA','requested_at':'2026-12-01T00:00:00Z'}]
  def admin_api(route):
   url=route.request.url
   if 'grant_type' in url: value={'user':{'id':'boss','app_metadata':{'kelo_admin':True}},'access_token':'abc','refresh_token':'r','expires_at':4000000000}
   elif 'kelo_crm_requests' in url: value=pending
   elif 'kelo_crm_reject' in url:
    assert route.request.post_data_json=={'p_id':'op','p_seller':'seller'}
    pending.clear();value=None
   else: value=[]
   route.fulfill(json=value) if value is not None else route.fulfill(status=204)
  page.route('https://*.supabase.co/**',admin_api)
  page.goto('http://localhost:8872'+path+'#solicitudes-chat')
  page.locator('#email').fill('admin');page.locator('#key').fill('abcdefgh1234');page.locator('#login button.primary').click()
  if path == '/':
   page.get_by_role('button',name='Más',exact=True).click()
   page.get_by_role('button',name='Vendedores y solicitudes',exact=True).click()
  else:
   page.get_by_role('button',name='Solicitudes de chat',exact=True).click()
  page.get_by_role('button',name='Rechazar',exact=True).click()
  page.get_by_text('Sin solicitudes pendientes.',exact=True).wait_for()
  assert not pending and not page_errors,page_errors
  admin_context.close()

 # Check a real release and Cache Storage lifecycle in a separate clean browser context.
 offline=b.new_context()
 shell=offline.new_page()
 shell.goto('http://localhost:8872/')
 # Evaluate the async readiness result explicitly before disconnecting the browser.
 # wait_for_function can resolve on the Promise itself before cache staging finishes.
 for attempt in range(300):
  ready = shell.evaluate("""async () => {
   const cache=await caches.open('kelo-os-objects-v1');
   const ready=await cache.match(location.origin+'/__kelo_meta__/ready');
   return !!navigator.serviceWorker.controller && !!ready && await ready.json() ===
     document.querySelector('meta[name=kelo-build]').content;
  }""")
  if ready:
   break
  shell.wait_for_timeout(100)
 else:
  raise AssertionError('Release was not staged before the offline check')
 offline.set_offline(True)
 shell.reload(wait_until='domcontentloaded')
 shell.wait_for_selector('#login')
 shell.wait_for_function("typeof window.keloTurboMetrics === 'function'")
 assert shell.locator('#workspace').is_hidden()
 print('Verified offline shell and module boot from staged release')
