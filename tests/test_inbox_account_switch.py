"""Run with python -m unittest discover -s tests after installing Playwright Chromium."""
import asyncio
import os
from pathlib import Path
import unittest

from playwright.async_api import async_playwright, expect


class InboxAccountSwitch(unittest.IsolatedAsyncioTestCase):
    async def test_slow_previous_account_does_not_block_or_replace_new_account(self):
        html = (Path(__file__).resolve().parents[1] / "public/index.html").read_text()
        old_refresh_started = asyncio.Event()
        release_old_refresh = asyncio.Event()
        old_request_count = 0

        async def route_request(route):
            nonlocal old_request_count
            path = route.request.url.removeprefix("http://inbox.test")
            if path == "/":
                return await route.fulfill(content_type="text/html", body=html)
            if path == "/api/accounts":
                return await route.fulfill(json=[{"id": "1", "label": "Ventas"},
                                                 {"id": "2", "label": "Soporte"}])
            if path == "/api/accounts/1/messages":
                old_request_count += 1
                if old_request_count > 1:
                    old_refresh_started.set()
                    await release_old_refresh.wait()
                return await route.fulfill(json=[{"peer": "111111", "body": "Venta A",
                                                  "direction": "in"}])
            if path == "/api/accounts/2/messages":
                return await route.fulfill(json=[{"peer": "222222", "body": "Consulta B",
                                                  "direction": "in"}])
            await route.abort()

        async with async_playwright() as pw:
            browser = await pw.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"))
            try:
                page = await browser.new_page()
                await page.clock.install()
                await page.route("**/*", route_request)
                await page.goto("http://inbox.test/")
                await page.locator("#key").fill("fixture")
                await page.get_by_role("button", name="Entrar").click()
                await expect(page.locator("#chat")).to_have_text("Venta A")
                await page.locator("#body").fill("Borrador de ventas")
                await page.clock.run_for(5000)
                await asyncio.wait_for(old_refresh_started.wait(), 3)
                await page.get_by_role("button", name="Soporte").click()
                await expect(page.locator("#chat")).to_have_text("Consulta B", timeout=1500)
                await expect(page.locator("#body")).to_have_value("")
                async with page.expect_response("**/accounts/1/messages"):
                    release_old_refresh.set()
                await expect(page.locator("#chat")).to_have_text("Consulta B")
                await expect(page.locator("#peers")).to_have_text("222222")
            finally:
                release_old_refresh.set()
                await browser.close()
