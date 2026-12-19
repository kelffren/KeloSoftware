"""Prueba móvil con Playwright. W=320 WEBKIT=1 para la variante estrecha.
El argumento opcional es un prefijo de ruta para las capturas.
"""

from playwright.sync_api import sync_playwright
import os, sys
from shutil import which
from pathlib import Path

pw = sync_playwright().start()
b = (
    pw.webkit.launch()
    if os.getenv("WEBKIT")
    else pw.chromium.launch(executable_path=which("chromium"))
)
p = b.new_page(
    viewport={"width": int(os.getenv("W", "390")), "height": 844},
    is_mobile=True,
    has_touch=True,
    ignore_https_errors=True,
    reduced_motion=os.getenv("MOTION","reduce"),
)
errors = []
p.on("pageerror", lambda e: errors.append(str(e)))
p.set_default_timeout(45000)
p.route("**/pwa-update.js*", lambda route: route.abort())
url = os.getenv("URL", "http://localhost:8872/academy/?view=ganar-mas")
p.goto(url, wait_until="domcontentloaded")


def tap(s):
    close = p.locator("#keloRelease button:visible").first
    if close.is_visible() and close.inner_text().strip() == "×":
        close.tap()
    p.locator(s).first.tap()


def shot(n):
    p.wait_for_timeout(650)
    if len(sys.argv) > 1:
        p.screenshot(path=Path(sys.argv[1] + n + ".png"))
    print(
        n,
        p.evaluate(
            """[document.querySelector('#scroll').scrollHeight,document.body.scrollWidth,document.querySelector('#scroll').scrollTop]"""
        ),
        flush=True,
    )


p.locator(".gme-episode").wait_for()
if p.locator("#keloRelease button:visible").count():
    p.locator("#keloRelease button:visible").first.tap()
shot("home")


def check():
    assert p.evaluate(
        "document.body.scrollWidth<=innerWidth && document.querySelector('#scroll').scrollWidth<=innerWidth"
    ), p.evaluate("document.body.scrollWidth")


check()


def tab(name):
    p.locator(".gme-tabbar:visible").get_by_role("button", name=name).tap()


def close_sheet():
    tap(".gme-dismiss")
    p.locator(".gme-sheet").wait_for(state="detached")


tap(".gme-top .gme-menu")
shot("menu")
check()
tap(".gme-sheet [role=switch]")
assert p.locator(".gme-sheet [role=switch]").get_attribute("aria-checked") == "false"
tap(".gme-sheet [role=switch]")
close_sheet()
tab("Ruta")
tap(".gme-week-tab:nth-child(2)")
assert p.locator(".gme-week-tab:nth-child(2)").get_attribute("aria-selected") == "true"
shot("route")
check()
tab("Método")
tap(".gme-sheet summary")
shot("guide")
close_sheet()
tab("Repaso")
shot("review")
p.locator(".gme-sheet").get_by_text("Afina el oído").tap()
p.locator(".gme-ear-controls").wait_for()
shot("direct")
assert p.locator(".gme-ear-controls").bounding_box()["y"] < 560
tap(".gme-lesson-top .gme-menu")
tab("Repaso")
p.locator(".gme-sheet").get_by_text("Une las parejas").tap()
p.locator(".gme-pair-grid").wait_for()
check()
tap(".gme-lesson-top .gme-menu")
tap(".gme-start")
shot("step")
check()
tap(".gme-practice summary")
shot("pairs")
check()
tiles = p.locator(".gme-pair")
for i in range(0, 8, 2):
    for j in range(1, 8, 2):
        if tiles.nth(j).is_disabled():
            continue
        tiles.nth(i).tap()
        tiles.nth(j).tap()
        if tiles.nth(i).is_disabled():
            break
assert p.locator(".gme-pair-meter .filled").count() == 4
assert p.locator(".matched").count() == 8
shot("done")
# Al terminar, cada fila es una traducción correcta.
translations = {
    "Hello! How can I help you today?": "¡Hola! ¿Cómo puedo ayudarle hoy?",
    "What are you looking for?": "¿Qué está buscando?",
    "Could you tell me your budget?": "¿Podría decirme su presupuesto?",
    "I am looking for a gift.": "Estoy buscando un regalo.",
    "Let me show you.": "Déjeme mostrarle.",
}
for i in range(0, 8, 2):
    assert translations[tiles.nth(i + 1).inner_text()] == tiles.nth(i).inner_text()
tap(".gme-switch")
shot("ear")
check()
tap(".gme-ear-choices button")
assert "antes de elegir" in p.locator(".gme-pair-score").inner_text()
tap(".gme-mute")
tap(".gme-ear-controls button")
assert "silenciada" in p.locator(".gme-pair-score").inner_text()
tap(".gme-mute")
for n in range(4):
    if n == 0:
        for selector, rate in [
            ("button:first-child", 0.95),
            ("button:last-child", 0.65),
        ]:
            tap(".gme-ear-controls " + selector)
            p.wait_for_function(
                """rate=>[...document.querySelectorAll('audio')].some(a=>!a.paused && !a.muted && a.currentTime>.07 && Math.abs(a.playbackRate-rate)<.02)""",
                arg=rate,
            )
    tap(".gme-hint")
    prompt = p.locator(".gme-transcript").inner_text()
    correct = translations[prompt]
    choices = p.locator(".gme-ear-choices")
    if n == 0:
        choices.locator("button").filter(has_not_text=correct).first.tap()
        assert choices.locator(".miss").count() == 1
        shot("miss")
        retry = prompt
    choices.get_by_text(correct, exact=True).tap()
    assert choices.locator(".matched").count() == 1
    if n < 3:
        tap(".gme-ear-next")
shot("earwin")
assert "3 de 4" in p.locator(".gme-pair-score").inner_text()
tap(".gme-pairs > .gme-start")
tap(".gme-hint")
assert p.locator(".gme-transcript").inner_text() == retry
tap(".gme-modes button:first-child")


assert p.locator(".matched").count() == 0
tap(".gme-continue")
shot("hook")
check()
tap(".gm-listen-giant")
p.locator(".gm-first-win-opt").filter(has_text="Hello!").first.tap()
tap(".gm-start-ep")
shot("scene")
check()
tap(".gm-obj")
p.locator(".gm-obj--open").wait_for(state="visible")
tap(".gm-lens")
assert p.locator(".gm-stage").get_attribute("data-shot") == "close"
tap(".gm-director button:last-child")
assert p.locator(".gm-director strong").inner_text() == "2 / 5"
shot("closeup")
tap(".gm-director button:nth-of-type(2)")
assert p.locator(".gm-director strong").inner_text() == "1 / 5"
tap(".gm-lens")
assert p.locator(".gm-stage").get_attribute("data-shot") == "wide"
tap(".gm-director button:nth-of-type(3)")
assert p.locator(".gm-mouth").count() <= 2
tap(".gm-lens")
assert p.locator(".gm-stage").get_attribute("data-shot") == "auto"
tap(".gm30-back")
p.locator(".gme-resume").wait_for()


def resume(n, part=0):
    # Dejar que WebKit termine las descargas de audio antes de recargar el documento.
    p.wait_for_load_state("networkidle")
    p.evaluate(
        "a=>localStorage.setItem('kelo-ganar-mas-resume-v1',JSON.stringify({day:1,step:a[0],part:a[1]}))",
        [n, part],
    )
    p.reload(wait_until="domcontentloaded")
    p.locator(".gme-resume").wait_for()
    tap(".gme-resume")
    p.locator('.gm30-player[data-step="' + str(n) + '"]').wait_for()
    check()


def turns(answers, control):
    game = p.locator(".gm-turn")
    assert p.locator(control).is_disabled()
    for i, answer in enumerate(answers):
        game.locator(".gm-turn-head").get_by_text(f"{i+1} / {len(answers)}").wait_for()
        if i == 0:
            if p.evaluate("matchMedia('(prefers-reduced-motion: no-preference)').matches"):
                assert game.locator(".active").evaluate("e=>getComputedStyle(e,'::after').animationDuration") == "2s"
            game.locator("button").filter(has_not_text=answer).first.tap()
            game.locator(".miss").wait_for()
            p.wait_for_timeout(2100)
            assert game.locator(".gm-turn-head span").inner_text().startswith("1 /")
        game.get_by_role("button", name=answer, exact=True).tap()
    p.locator(".gm-turn.complete").wait_for()
    assert p.locator(control).is_enabled()
    check()


resume(2, 1)
shot("pieces")
turns(["What", "you", "looking for"], ".gm30-card > .gm30-cta")
tap(".gm-guide summary")
p.locator(".gm-mentor-bubble").wait_for()
tap(".gm-guide summary")
tap(".gm30-block")
assert p.locator('.gm30-block[aria-pressed="true"]').count() == 1
tap(".gm-expand summary")
p.locator(".gm30-literal").wait_for()
assert "frase 2 de" in p.locator(".gm30-kicker").inner_text().lower()
tap(".gm30-card > .gm30-cta")
tap(".gm30-back")
tap(".gme-resume")
p.locator(".gm30-kicker").wait_for()
assert "frase 3 de" in p.locator(".gm30-kicker").inner_text().lower()
resume(3)
shot("structure")
turns(["help", "show"], ".gm30-card > .gm30-cta")
tap(".gm30-card > .gm30-cta")
shot("meaning")
options = p.locator(".gm30-options")
options.locator("button").filter(has_not_text="Hola").first.tap()
p.locator(".gm30-feedback.retry").wait_for()
options.get_by_text("Hola", exact=False).first.tap()
p.locator(".gm30-option.right").wait_for()
assert options.locator("button:enabled").count() == 0
tap(".gm30-feedback.ok button")
assert "2 de" in p.locator(".gm30-kicker").inner_text().lower()
resume(5)
turns(["Hello!", "I", "today?"], ".gm30-rec")
target = p.locator(".gm30-target")
original = target.inner_text()
height = target.bounding_box()["height"]
for i in range(len(original.split())):
    tap(".gm-blind-btn")
    assert p.locator(".gm-blind-word.is-hidden").count() == i + 1
    assert abs(target.bounding_box()["height"] - height) < 2
    if i == 2:
        shot("voice")
tap(".gm-blind-btn")
assert target.inner_text() == original
tap(".gm30-quiet-rescue")
assert p.locator(".gm30-card > .gm30-cta").is_enabled()
tap(".gm30-card > .gm30-cta")
p.locator(".gm-gap-slot").wait_for()
shot("gap")
tap(".gm-practice-hint")
assert p.locator(".gm-practice-hint").is_disabled()
choices = p.locator(".gm30-options")
next(b for b in choices.locator("button").all() if b.inner_text() != "I").tap()
assert choices.locator(".wrong").is_disabled()
choices.get_by_text("I", exact=True).tap()
assert p.locator(".gm-gap-slot.filled").inner_text() == "I"
tap(".gm30-feedback.ok button")
bank = p.locator(".gm30-chips")
bank.get_by_text("How", exact=True).tap()
assert bank.locator("button:disabled").count() == 1
tap(".gm30-built-word")
assert bank.locator("button:enabled").count() == 7
for word in "Hello How can I help you today".split():
    bank.get_by_text(word, exact=True).tap()
    if word == "can":
        shot("order")
p.locator(".gm30-feedback.ok button").wait_for()
resume(8)
shot("exam")
answers = p.evaluate(
    """async()=>{const {DAYS,examQuestions,personalizeDay}=await import('./ganar-mas-days.mjs');return examQuestions(personalizeDay(DAYS[0]),n=>personalizeDay(DAYS[n-1])).map(q=>q.options[q.correct])}"""
)
for a in answers:
    p.locator(".gm30-options").get_by_text(a, exact=True).first.tap()
    tap(".gm30-feedback.ok button")
shot("result")
check()
assert p.evaluate("!localStorage.getItem('kelo-ganar-mas-resume-v1')")
tap(".gm-nextscene + button")
p.locator(".gme-lesson-meta").wait_for()
assert "02" in p.locator(".gme-lesson-meta").inner_text()
assert not errors, errors
print("PASS")
b.close()
