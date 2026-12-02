import os
from playwright.sync_api import sync_playwright

url = os.getenv("REGISTRATION_URL", "http://localhost:8872/registro/")
with sync_playwright() as app:
    browser = app.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.goto(url)
    page.get_by_role("heading", name="Conviértete en vendedor").wait_for()
    page.locator('[name=email]').fill("incorrecto")
    assert not page.locator('[name=email]').evaluate("e=>e.validity.valid")
    page.locator('[name=email]').fill("qa@example.invalid")
    page.locator('[name=password]').fill("test-password-123")
    page.locator('[name=confirmation]').fill("test-password-456")
    page.get_by_role("button", name="Mostrar contraseña").click()
    assert page.locator('[name=password]').get_attribute('type') == 'text'
    page.get_by_role("button", name="Solicitar acceso").click()
    assert page.locator('[name=confirmation]').evaluate("e=>e.validity.customError")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.get_by_role("link", name="Ya tengo cuenta · Iniciar sesión").click()
    assert page.locator("[name=confirmation]").is_hidden()
    print("PASS · registro móvil, validación, visibilidad y recuperación de solicitud")
    browser.close()
