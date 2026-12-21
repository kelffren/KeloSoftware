"""Dos navegadores independientes sobre el motor PvP local. Ejecutar desde la raíz."""
import json
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright

server_js = """
import express from 'express';
import { mountPvp } from './src/pvp/http.mjs';
import fs from 'node:fs';
const app = express();
app.use(express.json());
mountPvp(app, {corpus: JSON.parse(fs.readFileSync('site/academy/time-rush/corpus.json')).items});
app.use(express.static('site'));
const server = app.listen(0, '127.0.0.1', () => console.log(server.address().port));
"""
probe = """
window.loops = 0;
const start = AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start = function(...args) {
  if (this.loop) { loops++; this.addEventListener('ended', () => loops--); }
  return start.apply(this, args);
};
"""


def duel(origin):
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        host, guest = [browser.new_page(viewport={'width': 375, 'height': 720}, has_touch=True)
                       for _ in range(2)]
        for page in (host, guest):
            page.set_default_timeout(15000)
            page.on('pageerror', lambda exc: errors.append(str(exc)))
            page.route('**/*', lambda route: route.continue_() if
                       route.request.url.startswith(origin + '/') else route.abort())
            page.add_init_script(probe)

        api = 'pvpapi=' + origin
        host.goto(origin + '/academy/time-rush/?' + api)
        host.tap('#portadaRetar')
        assert host.is_checked('input[value=combat]')
        host.fill('#pvpName', 'Sol')
        host.tap('[data-act=create]')
        guest.goto(host.input_value('[data-link]') + '&' + api)
        guest.fill('#pvpName', 'Luna')
        guest.tap('[data-act=accept]')
        for page in (host, guest):
            page.tap('[data-act=ready]')
        for page in (host, guest):
            page.wait_for_selector('.cb-card.lang-en')
            page.wait_for_function('loops === 1')

        words = json.loads(Path('site/academy/time-rush/combat-content.json').read_text())['words']
        cards = host.locator('.cb-grid .cb-card').all_text_contents()
        assert sorted(cards) == sorted(guest.locator('.cb-grid .cb-card').all_text_contents())
        word = next(w for w in words if w['en'] in cards and w['es'] in cards)
        for key in ('en', 'es'):
            host.locator('.cb-grid').get_by_text(word[key], exact=True).tap()
        host.wait_for_selector('[data-edge=me]')
        guest.wait_for_selector('[data-edge=rival]')
        for page in (host, guest):
            page.tap('.duel-mute')
            page.wait_for_function('loops === 0')
            page.tap('.duel-mute')
            page.wait_for_function('loops === 1')
        assert not errors, errors
        browser.close()


with subprocess.Popen(['node', '--input-type=module', '-e', server_js],
                      stdout=subprocess.PIPE, text=True) as server:
    try:
        duel('http://127.0.0.1:' + str(int(server.stdout.readline())))
        print('PvP local OK · invitación, golpe, ventaja opuesta y música')
    finally:
        server.terminate()
