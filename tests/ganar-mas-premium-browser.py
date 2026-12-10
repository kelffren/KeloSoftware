# «Inglés para Ganar Más» PREMIUM — ruta de 30 días en un teléfono 390×844 (Chromium/Playwright).
# Recorre de verdad: pantalla premium del curso (hero «Día 1 de 30», panel «Ya deberías saber», 30 nodos con el 2
# bloqueado) → reproductor del día 1 en el ORDEN PEDAGÓGICO del fundador (gancho+por qué → frases →
# deconstrucción pieza por pieza → plantilla → comprensión suave → VOZ → andamio → decisión → examen → resultado con
# XP) → estado guardado (kelo-ganar-mas-v2: día 1 hecho, 40 XP, 4 tarjetas SRS) → la ruta muestra el día 2 abierto.
# La voz del NAVEGADOR de prueba se simula a nivel de dispositivo (MediaRecorder + reconocimiento falsos que
# devuelven la frase exacta): el puntaje por palabras es real (ganar-mas-days.mjs, probado en ganar-mas-30.test.mjs);
# la grabación real con micrófono la prueba el fundador en su iPhone. También verifica el arreglo del solape
# título/subtítulo en la ficha de un curso (margin negativo de .ac-lead retirado).
# Necesita: python3 -m http.server 8873 -d site  ·  Opcional: KELO_SHOTS=/ruta para capturas.
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = os.environ.get('KELO_SHOTS')
BASE = 'http://localhost:8873/academy/'

FAKE_VOICE = """
window.__fakeVoice = true;
navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [] });
window.MediaRecorder = class {
  constructor(stream) { this.mimeType = 'audio/webm'; this.state = 'inactive'; }
  start() { this.state = 'recording'; }
  stop() { this.state = 'inactive';
    this.ondataavailable && this.ondataavailable({ data: new Blob(['fake-audio'], { type: 'audio/webm' }) });
    setTimeout(() => this.onstop && this.onstop(), 90); }
};
const FakeSR = class {
  start() {}
  stop() { setTimeout(() => this.onresult && this.onresult({ results: [[{ transcript: window.__fakeTranscript || 'Hello! How can I help you today?' }]] }), 20); }
};
Object.defineProperty(window, 'webkitSpeechRecognition', { value: FakeSR, configurable: true, writable: true });
Object.defineProperty(window, 'SpeechRecognition', { value: FakeSR, configurable: true, writable: true });
"""

def shot(page, name):
    if SHOTS: Path(SHOTS).mkdir(parents=True, exist_ok=True); page.screenshot(path=f'{SHOTS}/{name}.png')

def no_overflow(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'horizontal overflow'


def explain_first(page, soft_answers):
    """Explicar primero: frases → deconstrucción de las 5 → plantilla → comprensión suave → voz."""
    page.get_by_role('button', name='Ver las frases de hoy').click()
    page.get_by_role('heading', name='Las frases de hoy').wait_for()
    assert page.locator('.gm30-phrase').count() == 5
    for i in range(5):
        page.locator('.gm30-phrase .gm30-listen').nth(i).click()
    go = page.get_by_role('button', name='Ya las escuché: desarmarlas pieza por pieza')
    go.wait_for(state='visible'); assert not go.is_disabled(), 'listen gate opens after all 5 phrases'
    go.click()
    for i in range(5):
        page.get_by_text(f'Pieza por pieza · frase {i + 1} de 5', exact=False).wait_for()
        assert page.locator('.gm30-block').count() >= 2, 'bloques tocables de la frase'
        if i == 0:
            # el ejemplo del fundador: how/can/help/you explicados antes de cualquier pregunta
            for w in ['How', 'can', 'help', 'you']:
                assert page.locator('.gm30-block strong', has_text=w).first.is_visible(), w
            page.locator('.gm30-block', has_text='can').first.click()
            assert page.get_by_text('ofrecer ayuda con cortesía', exact=False).is_visible()
            shot(page, 'gm30-day1-piezas')
        page.get_by_role('button', name='Ya entiendo las piezas: la plantilla' if i == 4 else 'Siguiente frase, pieza por pieza').click()
    page.get_by_text('La plantilla de hoy', exact=False).wait_for()
    assert page.locator('.gm30-template').is_visible()
    assert page.get_by_text('Por qué va en ese orden', exact=False).is_visible()
    shot(page, 'gm30-plantilla')
    page.get_by_role('button', name='Lo tengo: comprobar sin reloj').click()
    for ans in soft_answers:
        page.get_by_role('heading', name='¿Qué significa esta frase?').wait_for()
        assert page.locator('.gm30-timer').count() == 0, 'comprensión suave SIN reloj'
        page.get_by_role('button', name=ans).click()
        page.wait_for_timeout(1500)
    page.get_by_role('heading', name='Repítelo en voz alta').wait_for(timeout=6000)

def voice_pass(page, transcript=None):
    if transcript: page.evaluate(f"window.__fakeTranscript = {transcript!r}")
    page.get_by_role('button', name='Grabar mi voz').click()
    page.get_by_text('Te escucho', exact=False).wait_for()
    page.wait_for_timeout(1800)
    page.get_by_role('button', name='Grabando… toca para parar').click()
    page.locator('.gm30-score').wait_for()
    return int(page.locator('.gm30-score strong').inner_text())

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    errors = []
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.add_init_script(FAKE_VOICE)
    page = ctx.new_page(); page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE + '?view=ganar-mas')
    page.get_by_role('heading', name='Inglés para Ganar Más', level=1).wait_for()
    # ——— pantalla premium ———
    assert page.get_by_text('Día 1 de 30', exact=True).first.is_visible()
    assert page.get_by_role('heading', name='Ya deberías saber…').is_visible()
    assert page.get_by_role('heading', name='Tu ruta · 30 conversaciones').is_visible()
    assert page.locator('.gm-node').count() == 30, 'the 30 day nodes'
    assert page.locator('.gm-node.locked').count() == 29, 'days 2-30 locked at start'
    assert page.locator('.gm-node.current').count() == 1
    page.get_by_text('Documentación de la metodología').click()
    assert page.get_by_text('NGSL-Spoken', exact=False).first.is_visible()
    assert page.get_by_text('Aquí se aprende. Fuera, se practica.').is_visible()
    no_overflow(page); shot(page, 'gm30-course')
    # ——— día 1: explicar primero, preguntar después (orden del fundador) ———
    page.locator('.gm-node.current').click()
    page.get_by_role('heading', name='Saludar y atender a un cliente').wait_for()
    assert page.get_by_text('Por qué te sirve hoy', exact=False).is_visible()
    assert page.get_by_text('Hoy te explico primero', exact=False).is_visible()
    shot(page, 'gm30-day1-hook')
    explain_first(page, ['¡Hola! ¿Cómo puedo ayudarle hoy?', '¿Podría decirme su presupuesto?', 'Déjeme mostrarle.'])
    # ——— voz guiada (dispositivo simulado, puntaje real) ———
    assert page.get_by_text('Tu voz no sale de tu teléfono', exact=False).is_visible()
    go_btn = page.get_by_role('button', name='Practicar con ayuda')
    assert go_btn.is_disabled(), 'scaffold locked until the voice passes'
    score = voice_pass(page)
    assert score >= 50, f'voice score with the exact phrase must pass, got {score}'
    assert not go_btn.is_disabled(), 'scaffold unlocks with voice >= 50'
    shot(page, 'gm30-day1-voice')
    go_btn.click()
    # ——— andamio: completar el hueco (pieza ya explicada) ———
    page.get_by_role('heading', name='¿Qué pieza falta?').wait_for()
    page.get_by_role('button', name='I', exact=True).click()
    # ——— recién ahora: decisión contra el reloj ———
    page.get_by_role('heading', name='El cliente entra y te mira. ¿Qué dices primero?').wait_for(timeout=6000)
    assert page.locator('.gm30-timer').is_visible()
    page.get_by_role('button', name='Hello! How can I help you today?').click()
    page.get_by_text('¡Eso es!', exact=False).wait_for()
    # ——— examen sin apuntes: 3 preguntas (uso + significado + recuperación), opciones barajadas ———
    page.get_by_role('heading', name='¿Cómo preguntas qué busca el cliente?').wait_for()
    page.get_by_role('button', name='What are you looking for?').click()
    page.get_by_role('heading', name='Significado · ¿qué significa «What are you looking for?»?').wait_for(timeout=6000)
    page.get_by_role('button', name='¿Qué está buscando?').click()
    page.get_by_role('heading', name='Recuperación de hoy · ¿qué significa «Could you tell me your budget?»?').wait_for(timeout=6000)
    page.get_by_role('button', name='¿Podría decirme su presupuesto?').click()
    page.get_by_role('heading', name='Hoy hablaste inglés.').wait_for(timeout=6000)
    assert page.get_by_text('XP nuevos', exact=False).is_visible()
    shot(page, 'gm30-day1-done')
    saved = json.loads(page.evaluate("localStorage.getItem('kelo-ganar-mas-v2')"))
    assert saved['days']['1']['done'] and saved['xp'] == 40 and len(saved['cards']) == 4, saved
    assert saved['days']['1']['voice'] >= 50
    # ——— vuelta a la ruta: día 1 hecho, día 2 abierto, presión actualizada ———
    page.get_by_role('button', name='Volver a la ruta').click()
    page.get_by_role('heading', name='Tu ruta · 30 conversaciones').wait_for()
    assert page.locator('.gm-node.done').count() == 1
    assert page.locator('.gm-node.locked').count() == 28
    assert page.get_by_text('ya son tuyas 5 frases', exact=False).is_visible()
    no_overflow(page); shot(page, 'gm30-course-after')
    # ——— mecánicas distintas cada 4 días: día 2 «Ordena la frase», día 4 «Escucha y elige» ———
    page.locator('.gm-node.current').click()
    page.get_by_role('heading', name='Presentarte sin miedo').wait_for()
    explain_first(page, ['Me llamo Alex.', 'Vivo en Nueva York.', 'Encantado de conocerle.'])
    assert voice_pass(page, 'My name is Alex. I am from the Dominican Republic.') >= 50
    page.get_by_role('button', name='Practicar con ayuda').click()
    page.get_by_role('heading', name='¿Qué pieza falta?').wait_for()
    page.get_by_role('button', name='name', exact=True).click()
    page.get_by_role('heading', name='Arma la frase de hoy').wait_for(timeout=6000)
    for w in ['My', 'name', 'is', 'Alex']:
        page.get_by_role('button', name=w, exact=True).click()
    page.get_by_role('heading', name='Alguien te dice «Nice to meet you». ¿Qué respondes?').wait_for(timeout=6000)
    page.get_by_role('button', name='Ruta').click()
    page.get_by_role('heading', name='Tu ruta · 30 conversaciones').wait_for()
    page.evaluate("""() => { const p = JSON.parse(localStorage.getItem('kelo-ganar-mas-v2'));
      p.days['2'] = { done: true, voice: 90 }; p.days['3'] = { done: true, voice: 88 };
      p.cards.push({ day: 2, due: 3, done: false });
      localStorage.setItem('kelo-ganar-mas-v2', JSON.stringify(p)); }""")
    page.reload()
    page.get_by_role('heading', name='Tu ruta · 30 conversaciones').wait_for()
    # regresión (auditoría de diversión R2): la etiqueta SRS nunca muestra tokens {name}/{country} sin personalizar
    srs_text = page.locator('.gm-srs').inner_text()
    assert '{' not in srs_text and 'My name is Alex' in srs_text, srs_text
    page.locator('.gm-node.current').click()
    page.get_by_role('heading', name='Pedir comida y bebida').wait_for()
    explain_first(page, ['¿Me da un café, por favor?', 'Sin hielo, por favor.', 'Eso es todo, gracias.'])
    assert voice_pass(page, 'Can I have a coffee, please?') >= 50
    page.get_by_role('button', name='Practicar con ayuda').click()
    page.get_by_role('heading', name='¿Qué pieza falta?').wait_for()
    page.get_by_role('button', name='have', exact=True).click()
    page.get_by_role('heading', name='¿Qué frase acabas de oír?').wait_for(timeout=6000)
    page.get_by_role('button', name='No ice, please.').click()
    page.get_by_role('heading', name='El cajero pregunta «For here or to go?» y te lo llevas. ¿Qué respondes?').wait_for(timeout=6000)
    shot(page, 'gm30-day4-ear')
    # ——— voz afinada v2: a los 2 fallos CON VOZ se pasa con ayuda (contexto nuevo, alumno nuevo) ———
    ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx2.add_init_script(FAKE_VOICE)
    p2 = ctx2.new_page(); p2.on('pageerror', lambda e: errors.append(str(e)))
    p2.goto(BASE + '?view=ganar-mas')
    p2.get_by_role('heading', name='Inglés para Ganar Más', level=1).wait_for()
    p2.locator('.gm-node.current').click()
    p2.get_by_role('heading', name='Saludar y atender a un cliente').wait_for()
    explain_first(p2, ['¡Hola! ¿Cómo puedo ayudarle hoy?', '¿Podría decirme su presupuesto?', 'Déjeme mostrarle.'])
    exam2 = p2.get_by_role('button', name='Practicar con ayuda')
    assert exam2.is_disabled()
    # dice OTRA frase (voz real, contenido incorrecto): puntaje bajo, intento válido, examen sigue cerrado
    p2.evaluate("window.__fakeTranscript = 'the weather is nice in new york city'")
    for intento in (1, 2):
        p2.get_by_role('button', name='Grabar mi voz' if intento == 1 else 'Grabar otra vez').click()
        p2.get_by_text('Te escucho', exact=False).wait_for()
        p2.wait_for_timeout(1200)
        p2.get_by_role('button', name='Grabando… toca para parar').click()
        p2.locator('.gm30-score').wait_for()
        sc = int(p2.locator('.gm30-score strong').inner_text())
        assert sc < 50, f'wrong phrase must score low, got {sc}'
        if intento == 1:
            assert exam2.is_disabled(), 'one failed attempt does not unlock yet'
    # tras el 2º fallo con voz: pase con ayuda, mensaje de constancia y examen abierto
    p2.get_by_text('Pasas por constancia', exact=False).wait_for(timeout=6000)
    assert not exam2.is_disabled(), 'after 2 spoken attempts the exam unlocks (assisted pass)'
    saved2 = json.loads(p2.evaluate("localStorage.getItem('kelo-ganar-mas-v2')"))
    assert saved2['days']['1'].get('voiceAssisted') is True, saved2
    assert any(c.get('priority') and c['day'] == 1 for c in saved2['cards']), saved2
    shot(p2, 'gm30-day1-voice-assisted')
    ctx2.close()
    # ——— arreglo del solape título/subtítulo en la ficha de curso ———
    page.goto(BASE)
    page.get_by_role('heading', name='Explorar', level=1).wait_for()
    page.get_by_text('Lecciones y formación', exact=True).click()
    page.get_by_role('heading', name='Cursos', level=1).wait_for()
    page.get_by_text('Inglés para atención al cliente', exact=False).first.click()
    page.get_by_role('heading', name='Inglés para atención al cliente', level=1).wait_for()
    box = page.evaluate("""() => { const h = document.querySelector('h1.ac-title').getBoundingClientRect();
      const p = document.querySelector('p.ac-lead').getBoundingClientRect(); return { hb: h.bottom, pt: p.top }; }""")
    assert box['pt'] >= box['hb'] - 1, f"title/subtitle overlap: {box}"
    shot(page, 'gm30-course-detail-fixed')
    ctx.close(); b.close()
    assert not errors, errors
print('PASS ganar-mas premium 390x844: course hero + pressure + 30 nodes, day 1 full flow (hook+why/phrases/deconstruction/template/soft check/voice gate >=50/scaffold/timed decision/exam), XP+SRS saved, day 2 unlocked, assisted voice pass after 2 spoken attempts, title overlap fixed')
