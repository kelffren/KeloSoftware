# Sistema de Facturación No Forzoso KELO — llaves de acceso

Guía rápida (60 segundos). Diseño del fundador, 2026-12-11/12: nadie está
obligado a pagar. La llave se **gana jugando**, se **compra con oro** o se
**compra con dólares desde $1**; la suscripción ($30/mes) solo quita la
ración. **Invitar amigos NO da ninguna recompensa** (cuentas dobles).

## Dónde vive

| Pieza | Ruta | Qué hace |
|---|---|---|
| Configuración | `src/llaves/config.mjs` | 7 llaves (5/10/20/30/60 min, 1 día, 1 semana), precios en oro (400→25.000) y dólares ($1,00→$14,99), curva de encarecimiento, punto de activación Stripe (vacío) |
| Motor | `src/llaves/engine.mjs` | Puro, sin dependencias; todo el tiempo entra por parámetro |
| UI | `site/llaves/` | Barra «🔑 X/Y min», inventario, tienda, aviso de presión, cuenta atrás, paywall con ancla |
| Gancho juego | `site/llaves/hook-time-rush.mjs` | Observa la partida real en Time Rush y reporta minutos con aciertos al motor |
| Tests | `tests/llaves.test.mjs` | `node --test tests/llaves.test.mjs` (14 tests) |

La UI lleva copias de `config.mjs`/`engine.mjs` para servirse estática,
igual que otros módulos del sitio. Entrada desde Time Rush: botón
«🔑 MIS LLAVES» en `site/academy/time-rush/index.html`.

## Reglas que implementa el motor

- **Presión interna:** al activar una llave el reloj corre en tiempo real,
  sin pausa — o juegas o la pierdes. Activación solo manual con aviso
  («empieza ahora, no se pausa · la próxima costará Y min»), una sola
  llave a la vez, cuenta atrás visible. Corte amable al agotarse.
- **Prueba inicial:** corte alrededor del minuto 12 por evento (tras
  victoria, al pulsar seguir), techo 15 terminando la pelea en curso.
- **Llave ganada:** minutos activos de calidad (≥2 aciertos/min; AFK no
  cuenta) llenan la barra; al completarla, Llave de Bronce de 5 min.
  Máx. 2 ganadas/día, caduca a las 24 h, no transferible.
- **Encarecimiento por uso:** la siguiente llave ganada cuesta
  10/12/15/20/25/30/40/50/60 min según llaves ya usadas; el precio en oro
  se multiplica ×1→×3 (tope). Al principio juegas casi a diario; después
  acumulas días… o pagas. Simulación verificada: llaves los días 1, 2, 4,
  7, 11. Válvulas: pagar un mes reinicia el nivel, guerra de clan ganada
  −1, 14 días sin entrar −2.
- **Entrada diaria gratis:** 5 min en modo trabajo (lecciones + peleas vs
  IA) para que quien no tiene llave pueda ganar la siguiente.
- **Oro quemado** al acuñar; llave de oro transferible una vez antes de
  activar; llave de dólares ligada a la cuenta, no transferible.
- **Paywall con ancla:** llave 5 min $1 junto a «7 días por $1» destacado
  como lo más inteligente, mes $30 y opción $0 ganarla jugando.

## Estado honesto y límites

- **Cobro en dólares apagado a propósito.** Sin enlaces de Stripe del
  fundador (`checkout.stripeLinks` en config, vacío), comprar con dólares
  NO acuña llaves y la UI lo dice. Activación: crear los enlaces en Stripe
  (7 llaves + paquete 5 Bronce $3,99 + prueba + suscripción), pegarlos en
  config y acuñar solo en el retorno con pago verificado. Nunca simular
  un pago exitoso.
- **Persistencia local (localStorage `kelo-llaves-v1`), sin autoridad de
  servidor.** Un jugador técnico puede editar su estado: sirve para probar
  el sistema, no como seguridad. Producción exige el motor en servidor
  (Render/Supabase, como PvP/RPG) con ledger autoritativo de oro y llaves;
  el motor ya es puro y portable tal cual. La reposición por caída de
  servidor queda para esa fase.
- El oro de la UI es el del estado local de llaves (inicial 100); unirlo al
  oro real del RPG es parte de la fase servidor.

## Monetización y constitución

- Comprador: alumno/jugador que quiere más tiempo de app completa sin
  comprometerse a una suscripción. Valor: minutos de acceso inmediato.
  Hipótesis: el $1 de llave hace que la prueba $1/7 días parezca la opción
  lógica (ancla) y captura al que jamás aceptará suscripción; la curva de
  encarecimiento convierte hábito en pago o en días de trabajo. Costes:
  comisiones de tarjeta en micropagos (se empuja paquete $3,99). KPI:
  conversión a prueba $1, llaves compradas/activadas, retorno día 7,
  minutos de calidad por día. Estado: implementado en rama/PR borrador,
  cobro apagado, pendiente veredicto del fundador.
- Compatibilidad: nadie está forzado a pagar; hay vía gratuita permanente
  (modo trabajo diario + llaves ganadas) y la llave no da ventaja en
  combate, solo tiempo de acceso. Tensión declarada con la regla
  constitucional 80% gratuito/20% pago de Academy: este sistema nace de
  orden expresa del fundador (2026-12-12, facturación no forzosa) y se
  entrega en PR borrador para su veredicto antes de producción.
