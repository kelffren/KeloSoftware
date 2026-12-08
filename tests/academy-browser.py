from playwright.sync_api import sync_playwright
import os
import shutil
import io
import wave
import time

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('KELO_CHROME') or shutil.which('google-chrome') or shutil.which('chromium'), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    try:
        page = b.new_page(viewport={'width': 390, 'height': 844})
        errors = []
        def tool(name):
            page.get_by_role('button', name='Perfil y herramientas').click()
            page.get_by_role('button', name=name, exact=True).click()
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto('http://localhost:8872/academy/')
        page.get_by_text('Explora cursos', exact=True).wait_for()
        page.locator('.ac-grid').get_by_role('button', name='Empezar').first.click()
        page.get_by_role('button', name='Descubrir la necesidad').click()
        page.get_by_role('radio', name='Preguntar por la necesidad').check()
        page.get_by_role('button', name='Comprobar respuesta').click()
        page.get_by_text('Correcto.', exact=False).wait_for()
        page.get_by_role('textbox', name='Apuntes').fill('Prueba local')
        page.get_by_role('button', name='Guardar marcador').click()
        page.reload()
        # since t66u Explorar has one English course card; this Ventas lesson is resumed from its own tile (Continuar → its lesson row)
        page.get_by_role('button', name='Continuar', exact=True).first.click()
        page.get_by_role('button', name='Descubrir la necesidad').click()
        assert page.get_by_role('textbox', name='Apuntes').input_value() == 'Prueba local'
        assert page.get_by_role('button', name='Quitar marcador').is_visible()
        page.get_by_role('button', name='Mi aprendizaje').click()
        page.get_by_text('10 XP · Nivel 1', exact=False).wait_for()
        page.get_by_text('10 XP de Academy y series + 0 XP de Entrenamiento', exact=False).wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        tool('Logros')
        page.get_by_text('Primer paso').wait_for()
        page.get_by_text('Conseguido', exact=True).first.wait_for()
        page.get_by_role('button', name='Explorar').click()
        page.get_by_role('button', name='Continuar', exact=True).first.click()
        page.get_by_role('button', name='Examen de práctica').click()
        page.get_by_role('radio', name='Preguntar por la necesidad').check()
        page.get_by_role('radio', name='Acordar fecha y respetar preferencias').check()
        page.get_by_role('button', name='Calificar examen').click()
        page.get_by_text('100% · Aprobado', exact=True).wait_for()
        page.get_by_role('button', name='Volver al temario').click()
        page.get_by_role('button', name='Retomar ruta').click()
        page.get_by_text('Autoevaluación de mi competencia').click()
        page.get_by_label('Comprendo el concepto').select_option('2')
        page.get_by_role('button', name='Guardar autoevaluación').click()
        page.get_by_text('Autoevaluación guardada: 33%').wait_for()
        page.get_by_role('radio', name='Acordar fecha y respetar preferencias').check()
        page.get_by_role('button', name='Comprobar respuesta').click()
        page.get_by_text('Correcto.', exact=False).wait_for()
        tool('Logros')
        with page.expect_download() as info:
            page.get_by_role('button', name='Descargar constancia personal').click()
        assert info.value.suggested_filename.endswith('.txt')
        tool('Crear curso')
        page.get_by_role('textbox', name='Título del curso', exact=True).fill('Mi curso propio')
        page.get_by_role('textbox', name='Descripción', exact=True).fill('Un curso de prueba')
        page.get_by_role('textbox', name='Categoría del curso', exact=True).fill('Ventas')
        page.get_by_role('textbox', name='Título de lección 1', exact=True).fill('Primera lección')
        page.get_by_role('textbox', name='Contenido 1', exact=True).fill('Contenido educativo original. ' * 5)
        page.get_by_role('textbox', name='Pregunta 1', exact=True).fill('¿Cuál es la respuesta?')
        for i in range(1, 4):
            page.get_by_role('textbox', name=f'Opción {i} · lección 1', exact=True).fill(f'Respuesta {i}')
        page.get_by_role('textbox', name='Explicación 1', exact=True).fill('Explicación original')
        page.reload()
        tool('Crear curso')
        assert page.get_by_role('textbox', name='Título del curso', exact=True).input_value() == 'Mi curso propio'
        page.get_by_role('button', name='Vista previa y exportación').click()
        page.get_by_text('Borrador completo. No se ha publicado.').wait_for()
        with page.expect_download() as info:
            page.get_by_role('button', name='Exportar curso JSON').click()
        assert info.value.suggested_filename.endswith('.json')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.get_by_role('button', name='Explorar').click()
        page.get_by_role('textbox', name='Buscar cursos').fill('JavaScript')
        page.locator('.ac-grid').get_by_role('button', name='Empezar').click()
        page.get_by_role('button', name='Tipos de datos').click()
        page.get_by_text('Autoría y licencia MIT').wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        tool('Multimedia')
        audio = io.BytesIO()
        with wave.open(audio, 'wb') as f:
            f.setnchannels(1)
            f.setsampwidth(2)
            f.setframerate(8000)
            f.writeframes(b'\0\0' * 8000 * 6)
        payload = dict(name='prueba-academy.wav', mimeType='audio/wav', buffer=audio.getvalue())
        page.get_by_label('Seleccionar material multimedia').set_input_files(payload)
        page.get_by_text('Archivo local listo', exact=False).wait_for()
        page.locator('audio').evaluate('(a) => a.play()')
        page.wait_for_function('document.querySelector("audio").currentTime > 1.1')
        page.locator('audio').evaluate('(a) => {a.pause(); a.currentTime=5}')
        page.wait_for_function('document.querySelector("audio").currentTime >= 4.9 && !document.querySelector("audio").seeking')
        assert int(page.get_by_role('progressbar', name='Contenido reproducido').get_attribute('value')) < 50
        page.reload()
        tool('Multimedia')
        page.get_by_label('Seleccionar material multimedia').set_input_files(payload)
        page.wait_for_function('document.querySelector("audio")?.currentTime >= 4.9')
        tool('Tutor')
        page.get_by_role('heading', name='Guía gratuita · Descubrir la necesidad').wait_for()
        page.get_by_label('Tipo de ayuda').select_option('practice')
        # Only controlled, synthetic credentials in this test; no public AI request.
        requests = []
        def fake_api(route):
            url = route.request.url
            requests.append((route.request.method, url))
            headers = {'access-control-allow-origin':'*', 'access-control-allow-headers':'*', 'access-control-allow-methods':'GET,POST,OPTIONS'}
            if route.request.method == 'OPTIONS':
                return route.fulfill(status=204, headers=headers)
            if '/auth/v1/token' in url:
                return route.fulfill(status=200, headers=headers, json={'access_token':'test-only', 'refresh_token':'test-refresh', 'expires_at':int(time.time())+3600, 'user':{'id':'00000000-0000-4000-8000-000000000001','app_metadata':{'kelo_admin':True},'email':'test@example.invalid'}})
            return route.fulfill(status=503, headers=headers, json={'error':'test only'})
        page.route('https://**/*', fake_api)
        page.evaluate("localStorage.setItem('kelo.auth.v1', JSON.stringify({refresh_token:'test-refresh'}))")
        page.get_by_role('button', name='Abrir consulta en KELO AI').click()
        page.get_by_text('Consulta preparada. Revisa y pulsa Enviar en KELO AI.', exact=True).wait_for(timeout=15000)
        frame = page.frame_locator('iframe[title="Chat KELO AI para la lección"]')
        draft = frame.locator('textarea[aria-label="Mensaje"]').input_value()
        assert 'Propón un ejercicio original' in draft and 'Descubrir la necesidad' in draft
        assert not any('/coach-api/free-chat' in url or '/coach-api/personal-chat' in url for _,url in requests)
        page.get_by_role('button', name='Cerrar chat IA').click()
        assert page.locator('iframe[title="Chat KELO AI para la lección"]').count() == 0
        assert not errors, errors
        assert page.url.endswith('/academy/')
        print('PASS Academy Chromium 390px: navegación, examen, autoevaluación, constancia, autoría/exportación, persistencia, licencia, audio con reanudación y tutor contextual sin envío')
    finally:
        b.close()

# Run the cinematic integration after the existing browser suite.
import subprocess, sys
subprocess.run([sys.executable, "tests/academy-cinematic-browser.py"], check=True)
