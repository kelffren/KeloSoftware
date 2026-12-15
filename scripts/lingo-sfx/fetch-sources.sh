#!/bin/bash
# Descarga y descomprime los packs CC0 de Kenney en ./src (flujo público de descarga de kenney.nl: enlace firmado tras cargar la página).
cd "$(dirname "$0")"; mkdir -p src; cd src
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36"
for p in interface-sounds ui-audio digital-audio impact-sounds casino-audio music-jingles; do
  [ -d "$p/Audio" ] && continue
  rm -f cj; curl -s -m 30 -A "$UA" -c cj -b cj https://kenney.nl/assets/$p -o /dev/null
  id=$(printf "assets/$p" | od -An -tx1 | tr -d ' \n')
  u=$(curl -s -m 30 -A "$UA" -c cj -b cj -H "Referer: https://kenney.nl/assets/$p" -H "Accept: application/json" https://kenney.nl/download-link/$id | python3 -c "import sys,json; print(json.load(sys.stdin).get('url',''))")
  [ -n "$u" ] && curl -sL -m 180 -A "$UA" -b cj "$u" -o $p.zip && mkdir -p $p && unzip -qo $p.zip -d $p && rm -f $p.zip || echo "FALLO $p"
done; rm -f cj
