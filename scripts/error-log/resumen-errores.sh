#!/usr/bin/env bash
# Resumen de errores KELO sin tokens: últimos N o buscar un código dictado.
# Uso: resumen-errores.sh [N] | resumen-errores.sh KELO-ERR-XXXXXX
ARCHIVO="${ERRORES_FILE:-/opt/kelo/errores/errores.jsonl}"
[ -f "$ARCHIVO" ] || { echo "Sin archivo de errores todavía: $ARCHIVO"; exit 0; }
if [[ "$1" == KELO-ERR-* ]]; then
  grep -i "\"codigo\":\"$1\"" "$ARCHIVO" | tail -1 | python3 -m json.tool 2>/dev/null || echo "Código no encontrado: $1"
else
  N="${1:-20}"
  tail -n "$N" "$ARCHIVO" | python3 -c "
import sys, json
for l in sys.stdin:
    try: e = json.loads(l)
    except: continue
    print(f\"{e.get('codigo')} | {e.get('fechaET') or e.get('recibidoET')} | {e.get('modulo')} | {e.get('tipo')} | {e.get('mensaje','')[:140]}\")
"
fi
