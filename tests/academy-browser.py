from playwright.sync_api import sync_playwright
import os
import shutil

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('KELO_CHROME') or shutil.which('google-chrome') or shutil.which('chromium'), args=['--no-sandbox'])
    try:
        page = b.new_page(viewport={'width': 390, 'height': 844})
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto('http://localhost:8872/academy/')
        page.get_by_text('7 rutas gratuitas', exact=False).wait_for()
        page.get_by_role('button', name='Empezar').first.click()
        page.get_by_role('button', name='Descubrir la necesidad').click()
        page.get_by_role('radio', name='Preguntar por la necesidad').check()
        page.get_by_role('button', name='Comprobar respuesta').click()
        page.get_by_text('Correcto.', exact=False).wait_for()
        page.get_by_role('textbox', name='Apuntes').fill('Prueba local')
        page.get_by_role('button', name='Guardar marcador').click()
        page.reload()
        page.get_by_role('button', name='Continuar última lección').click()
        assert page.get_by_role('textbox', name='Apuntes').input_value() == 'Prueba local'
        assert page.get_by_role('button', name='Quitar marcador').is_visible()
        page.get_by_role('button', name='Mi aprendizaje').click()
        page.get_by_text('10 XP', exact=False).wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.get_by_role('button', name='Explorar').click()
        page.get_by_role('textbox', name='Buscar cursos').fill('JavaScript')
        page.get_by_role('button', name='Empezar').click()
        page.get_by_role('button', name='Tipos de datos').click()
        page.get_by_text('Autoría y licencia MIT').wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors
        assert page.url.endswith('/academy/')
        print('PASS Academy Chromium 390px: navegación, evaluación, persistencia, idioma/licencia, sin overflow')
    finally:
        b.close()
