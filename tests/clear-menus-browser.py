from playwright.sync_api import sync_playwright
import re, os, shutil
from pathlib import Path
html=Path('site/index.html').read_text()
html=re.sub(r'<script\b[^>]*>.*?</script>','',html,flags=re.S|re.I)
html=html.replace('</head>','<base href="http://localhost:8872/"></head>')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('KELO_CHROME') or shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
 for width in [320,390,1280]:
  pg=b.new_page(viewport={'width':width,'height':844})
  pg.route('http://localhost:8872/',lambda r:r.fulfill(status=200,content_type='text/html',body=html))
  pg.route('https://**/*',lambda r:r.abort())
  pg.goto('http://localhost:8872/')
  pg.evaluate("""async()=>{document.getElementById('welcome').hidden=true;document.getElementById('workspace').hidden=false;document.getElementById('homeView').hidden=false;document.getElementById('inboxView').hidden=true;
  await import('/core/home-screen.js');
  const {commercialWorkspace}=await import('/commercial.js');
  const {createNavigation}=await import('/core/navigation.js');
  const crm=commercialWorkspace({actor:()=> 'seller',admin:()=>false,team:()=>[],status:msg=>{window.msg=msg},rpc:async(name,data)=>{if(name==='queue')return [{id:'1',label:'Cliente autorizado',can_edit:true,stage:'new',attention:'pending'},{id:'2',label:'Cliente ajeno',can_edit:false,stage:'new',attention:'pending'}];if(name==='agenda')return [];if(name==='action')return {stage:'new',name:'Cliente autorizado',tags:'',products:'Perfume',claims:[],tasks:[],messages:[],events:[]};if(name==='reserve'){window.reserved=data;return {confirmation_at:new Date().toISOString(),sale_at:data.p_sale}};throw Error(name)}});
  const navigation=createNavigation({getElement:id=>document.getElementById(id),getButtons:()=>document.querySelectorAll('button[data-view]'),isAdmin:()=>false,onCRM:()=>crm.refresh(),onError:e=>{throw e}});navigation.applyRole();navigation.bind();navigation.show('home');
  document.getElementById('homeReserve').onclick=()=>{if(navigation.show('crm'))crm.startReservation()};
  }""")
  assert pg.locator('#homeReserve').is_visible()
  pg.locator('#homeBell').click();assert pg.locator('#notificationPanel').is_visible()
  assert pg.locator('#notificationEnable').is_visible()
  assert pg.locator('#notificationPanel').bounding_box()['width'] <= width
  pg.keyboard.press('Escape');assert not pg.locator('#notificationPanel').is_visible()
  pg.locator('#homeAlerts').click();pg.locator('#notificationClose').click()
  pg.locator('#homeReserve').click()
  pg.locator('#crmQueue').get_by_text('Cliente autorizado',exact=False).click()
  assert pg.locator('#crmQueue').get_by_text('Cliente ajeno',exact=False).count()==0
  assert pg.get_by_label('Producto',exact=True).is_visible()
  pg.get_by_label('Importe ($)').fill('30')
  pg.get_by_role('button',name='Guardar reserva').click()
  pg.wait_for_function('window.reserved?.p_id==="1"')
  assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
  if pg.locator('#workspaceMenu').is_visible():
   pg.locator('#workspaceMenu').click()
   assert pg.locator('#workspaceMore').is_visible()
   pg.keyboard.press('Escape')
   assert not pg.locator('#workspaceMore').is_visible()
  pg.close()
  print('PASS',width,'px: notification modal, editable buyer filter, reservation submit fixture, no horizontal page overflow')
 b.close()
