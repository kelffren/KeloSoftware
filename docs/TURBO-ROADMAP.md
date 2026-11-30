# TURBO-ROADMAP

Orden que sigue abierto después de la integración del 2026-11-30:

1. Verificar el deploy de este commit en Pages. Bloquea todo lo demás.
2. Cursor de CRM solo con una función que ya aplique RLS y devuelva altas, cambios y bajas.
3. Reconciliación manual de envíos `needs_reconcile` en la ficha, sin reintento ciego.
4. Prueba de navegador: dos pestañas, corte de red, archivo corrupto y arranque fallido.
5. Medir arranque desde caché antes de afirmar 500 ms.
6. No activar los chunks DDD hasta comparar bytes transferidos y reconstrucción en el navegador.
