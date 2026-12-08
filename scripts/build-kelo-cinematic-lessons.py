#!/usr/bin/env python3
"""Convierte los episodios de KELO Cinematic English (site/academy/cinematic-english/episodio-NN.json) en lecciones
jugables de kelo-learn con el tipo `cinematic-scene` (una escena = una decisión con cuenta atrás y consecuencias).

Datos reales: nada se inventa; textos, consecuencias, significados y frases ganadas salen del JSON del episodio.
Uso:  python3 scripts/build-kelo-cinematic-lessons.py           (escribe site/academy/learn/lessons/en-cine-epNN.json)
      python3 scripts/build-kelo-cinematic-lessons.py --check   (falla si no coinciden)
Después: node scripts/visual/collect-speech.mjs && python3 scripts/visual/generate-speech.py
"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'site/academy/cinematic-english'
OUT = ROOT / 'site/academy/learn/lessons'

def scene(ep, s):
    d = s['decision']; opts = d['opciones']; best = [i for i, o in enumerate(opts) if o.get('correcta')]
    assert len(best) == 1, (ep['id'], s['id'])
    a = best[0]
    ex = {'id': s['id'], 'type': 'cinematic-scene', 'scene': 'SERIE · EPISODIO %d' % ep['episodio'], 'title': ep['titulo'],
          'place': ep['historia'].get('lugar', '') if s is ep['escenas'][0] else None,
          'narration': s.get('narracion_es'), 'prompt': d['pregunta_es'], 'seconds': int(max(3, min(10, d.get('segundos', 6)))),
          'options': [o['texto_en'] for o in opts], 'meanings': [o.get('significado_es') for o in opts], 'consequences': [o['consecuencia_es'] for o in opts],
          'answer': a}
    if s.get('dialogo'): dl = s['dialogo']; ex['dialogue'] = {'who': dl['quien'], 'en': dl['texto_en'], 'es': dl['texto_es']}
    if s.get('frase_ganada'): ex['phrase'] = {'en': s['frase_ganada']['en'], 'es': s['frase_ganada']['es']}
    if all(ex['meanings']): ex['speak'] = True  # every English option gets its audio
    else: del ex['meanings']  # micro scenes (type «micro»: numbers) have no translation per option
    ex['explain'] = opts[a]['consecuencia_es'] + (' «' + opts[a]['texto_en'] + '» = ' + opts[a]['significado_es'] if opts[a].get('significado_es') else '')
    return {k: v for k, v in ex.items() if v not in (None, '')}

def build(ep):
    return {'schema': 'kelo-learn/lesson@1', 'id': 'en-cine-ep%02d' % ep['episodio'], 'course': 'KELO English', 'section': 'Serie · Episodio %d' % ep['episodio'],
            'title': ep['titulo'], 'goal': ep['historia']['objetivo'], 'lang': 'en-US', 'minutes': ep['duracion_min'], 'hearts': ep['mecanica']['corazones'],
            'passMastery': 0.8, 'pace': 'rapid', 'chapter': {'n': 100 + ep['episodio'], 'id': ep['id'], 'situation': ep['historia']['lugar'], 'next': 'Próximo: Episodio %d' % (ep['episodio'] + 1), 'source': 'site/academy/cinematic-english/episodio-%02d.json' % ep['episodio']},
            'exercises': [scene(ep, s) for s in ep['escenas']]}

def main():
    lessons = [build(json.loads(p.read_text())) for p in sorted(SRC.glob('episodio-*.json'))]
    bad = []
    for l in lessons:
        path = OUT / (l['id'] + '.json'); text = json.dumps(l, ensure_ascii=False, indent=2) + '\n'
        if '--check' in sys.argv:
            if not path.exists() or path.read_text() != text: bad.append(path.name)
        else: path.write_text(text)
    if '--check' in sys.argv:
        if bad: sys.exit('Desincronizado: ' + ', '.join(bad) + '. Ejecuta python3 scripts/build-kelo-cinematic-lessons.py')
        print('OK %d episodios en sincronía' % len(lessons))
    else: print('wrote ' + ', '.join(l['id'] for l in lessons))

if __name__ == '__main__': main()
