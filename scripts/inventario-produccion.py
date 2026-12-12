"""Inventario estático reproducible. Ejecutar desde la raíz con Python 3."""
import csv
from html.parser import HTMLParser
from pathlib import Path
import re

rows = []
class Page(HTMLParser):
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ('a','button','dialog','form','iframe','select','input','textarea') or a.get('role') in ('tab','button','dialog','alert'):
            dest = a.get('href') or a.get('action') or a.get('src') or a.get('data-act') or ''
            if re.search(r'^(?:[a-z]+:|//)|@', dest, re.I):
                dest = '[externo o incrustado]'
            dest=dest.split('?')[0]
            rows.append([route, path, self.getpos()[0],tag,a.get('id') or a.get('aria-label') or a.get('name'),dest,'sin probar'])

for path in sorted(Path('site').rglob('*.html')):
    if 'oficina' in path.parts or 'vendor' in path.parts:
        continue
    route='/KeloSoftware/'+str(path.relative_to('site')).removesuffix('index.html')
    rows.append([route,path,1,'ruta','','','sin probar'])
    Page().feed(path.read_text(encoding='utf8'))
path=Path('site/academy/app.mjs')
for n,line in enumerate(path.read_text().splitlines(),1):
    match=re.search(r"\{id:'(\w+)',label:'([^']+)',icon:",line)
    if match:
        key,label=match.groups()
        rows.append(['/KeloSoftware/academy/?view='+key,path,n,'vista',label,key,'sin probar'])
with open('docs/inventario-produccion.tsv','w',encoding='utf8') as f:
    out=csv.writer(f,delimiter='\t',lineterminator='\n')
    out.writerow(['ruta','archivo','línea','tipo','id o nombre','destino declarado','estado estático'])
    out.writerows(rows)
from collections import Counter
print(Counter(row[3] for row in rows),len(rows))
