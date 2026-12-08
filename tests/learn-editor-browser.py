# Phase 2 visual editor at 390x844: non-admin is refused; admin (KELO account with app_metadata.kelo_admin,
# Supabase /auth/v1/user answered by a test route) creates a lesson, adds a WhatsApp sim, edits fields, sees
# live validation, plays it in the real player, saves, exports and re-imports JSON, and the draft appears in
# the lesson list. Needs: python3 -m http.server 8872 -d site.  Optional KELO_SHOTS=/dir for screenshots.
import json, os, re, shutil, tempfile
from playwright.sync_api import sync_playwright
SHOTS = os.environ.get('KELO_SHOTS'); BASE = 'http://localhost:8872/academy/learn/'
def shot(page, n):
    if SHOTS: page.wait_for_timeout(500); page.screenshot(path=os.path.join(SHOTS, n))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('KELO_CHROME') or shutil.which('google-chrome') or shutil.which('chromium'), args=['--no-sandbox'])
    try:
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, accept_downloads=True)
        page = ctx.new_page(); errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        role = {'admin': False}
        page.route(re.compile(r'.*supabase\.co/auth/v1/user'), lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'id': 'test', 'app_metadata': {'kelo_admin': role['admin']}})))
        # 1. no session → refused
        page.goto(BASE + 'editor/'); page.get_by_role('heading', name='Solo administradores').wait_for()
        assert 'Inicia sesión' in page.inner_text('body')
        # 2. signed-in seller (not admin) → refused
        page.evaluate("sessionStorage.setItem('kelo.office.access', 'test-token')")
        page.reload(); page.get_by_role('heading', name='Solo administradores').wait_for()
        assert 'no tiene permiso' in page.inner_text('body')
        # 3. admin → editor
        role['admin'] = True
        page.reload(); page.get_by_role('heading', name='Editor de lecciones').wait_for()
        assert '✓ La lección es válida' in page.inner_text('#ed-errors')
        page.get_by_label('Identificador').first.fill('prueba-editor')
        page.get_by_label('Título').first.fill('Lección creada en el editor')
        page.get_by_label('Tipo de ejercicio').select_option('chat-sim')
        page.get_by_role('button', name='Añadir ejercicio').click()
        card = page.locator('section.ed-card.open'); card.wait_for()
        card.get_by_label('Instrucción').fill('Contesta a Sarah por WhatsApp.')
        shot(page, 'learn-editor.png')
        # break the lesson → readable error, then fix it
        card.get_by_label('Explicación al corregir').fill('')
        assert 'falta explain' in page.inner_text('#ed-errors')
        card.get_by_label('Explicación al corregir').fill('Responde con información completa.')
        assert '✓' in page.inner_text('#ed-errors')
        page.get_by_role('button', name='Bajar ejercicio 1').click()
        assert page.locator('section.ed-card').nth(0).get_attribute('data-ex').startswith('chat-sim')
        page.get_by_role('button', name='Guardar').click()
        page.get_by_text('Guardado en este dispositivo').wait_for()
        # preview in the real player
        page.get_by_role('button', name='Probar').click()
        page.locator('.ed-preview .kl-card-main').wait_for()
        assert page.locator('.ed-preview .kl-card-main').get_attribute('data-type') == 'chat-sim'
        page.get_by_role('button', name='Respuesta buena').first.click()
        page.get_by_role('button', name='Respuesta buena').click()
        page.get_by_role('button', name='Comprobar').click()
        page.locator('.ed-preview .kl-sheet.ok').wait_for()
        shot(page, 'learn-editor-preview.png')
        page.get_by_role('button', name='Salir de la lección').click()
        assert page.locator('.ed-preview').count() == 0
        # export → import
        with page.expect_download() as d: page.get_by_role('button', name='Exportar JSON').click()
        path = d.value.path(); data = json.load(open(path))
        assert data['id'] == 'prueba-editor' and data['exercises'][0]['type'] == 'chat-sim'
        data['id'] = 'importada'; data['title'] = 'Lección importada'
        tmp = os.path.join(tempfile.mkdtemp(), 'importada.json'); json.dump(data, open(tmp, 'w'), ensure_ascii=False)
        page.set_input_files('input[type=file]', tmp)
        page.get_by_text('Importadas 1 lecciones').wait_for()
        assert page.get_by_label('Identificador').first.input_value() == 'importada'
        # drafts appear in the learner list (this device), with the admin editor link
        page.goto(BASE); page.get_by_role('heading', name='Entrenamiento').wait_for()
        txt = page.locator('.kl-lessons').inner_text()
        assert 'Lección creada en el editor' in txt and 'Lección importada' in txt and 'Borrador' in txt, txt
        page.get_by_role('link', name='Editor de lecciones ›').wait_for()
        assert not errors, errors
        print('PASS editor 390x844: gate (no session, seller, admin), add/edit/reorder, live validation, real preview, save, export/import, drafts in list')
    finally:
        b.close()
