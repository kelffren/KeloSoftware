"""Exercise the real AI lesson inside Academy using a mobile viewport."""
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto('http://localhost:8872/academy/')
    page.get_by_text('Explora cursos',exact=True).wait_for()
    page.get_by_text('Fundamentos de inteligencia artificial',exact=True).first.click()
    page.get_by_role('button',name='Introducción a IA').click()
    page.get_by_role('button',name='Encender sensor').click()
    page.get_by_role('button',name='Siguiente escena').click()
    page.get_by_role('button',name='IA general',exact=True).click()
    page.get_by_text('Prueba otra opción.',exact=False).wait_for()
    for choice in ['IA estrecha','Aprender tareas muy distintas','Frenar']:
        page.get_by_role('button',name=choice,exact=True).click()
        page.get_by_role('button',name='Siguiente escena').click()
    slider=page.get_by_role('slider',name='Entrada de neurona')
    slider.focus();slider.press('End')
    page.get_by_role('button',name='Comprobar señal').click()
    page.get_by_role('button',name='Siguiente escena').click()
    page.get_by_role('button',name='Los pesos de la red').click()
    page.get_by_role('button',name='Siguiente escena').click()
    page.get_by_role('button',name='Resuelve tareas específicas').click()
    page.get_by_role('button',name='Ver resultado').click()
    page.get_by_text('Misión completada',exact=True).wait_for()
    page.get_by_role('button',name='Volver a la lección').click()
    assert page.locator('.md-table-wrap table').count()>=2
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    page.get_by_role('button',name='Temario').click()
    assert page.locator('.lesson-row.done').count()>=1
    browser.close()
print('Academy cinematic mobile journey PASS')
