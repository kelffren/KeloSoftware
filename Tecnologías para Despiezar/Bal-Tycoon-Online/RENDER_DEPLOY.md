# Bal Tycoon Online — backend en Render (plan gratuito)

## ✅ Estado: EN VIVO (8 dic 2026)

| | |
|---|---|
| Backend | **https://bal-tycoon-api.onrender.com** (`/health` → `{"ok":true}`) |
| API REST | `https://bal-tycoon-api.onrender.com/api/v1` |
| Socket.IO | `wss://bal-tycoon-api.onrender.com/socket.io/` |
| Juego (GitHub Pages) | https://kelffren.github.io/KeloSoftware/games/bal-tycoon/ |
| Variables del repo | `BAL_TYCOON_API_URL=https://bal-tycoon-api.onrender.com/api/v1`, `BAL_TYCOON_WS_URL=https://bal-tycoon-api.onrender.com` |
| Pages | relanzado con `workflow_dispatch` (run 48225769245, éxito); el bundle publicado contiene la URL de Render |

Verificado contra el backend en vivo: CORS para `https://kelffren.github.io`, registro (201), login (200),
`/auth/me`, estado del juego, clic, compra en el mercado, bolsa (22 acciones, compra REST y por socket),
25 edificios (seed de `init.sql` → `ensure-schema` corrió), clanes (crear y unirse), ranking (snapshot cada
5 min), misiones, underworld, chat global por Socket.IO entre dos usuarios (websocket y polling).
En Chromium con viewport iPhone 13, el frontend publicado registró e inició sesión y abrió el websocket
(`Socket connected`) sin errores CORS.

El frontend ya se publica en GitHub Pages: https://kelffren.github.io/KeloSoftware/games/bal-tycoon/
Este documento prepara el **backend** (Node 22 + Express + Socket.IO + PostgreSQL + Redis) en el plan
**Free** de Render con un Blueprint (`render.yaml` en la raíz del repo). No crea cuentas ni activa pagos:
ese paso lo hace el dueño iniciando sesión en Render.

## Corrección: carpeta con tilde (Blueprint rechazado)

Render rechazó el primer Blueprint con:
`services[0].RootDir: RootDir must match re "^[A-Za-z0-9-_./ ]*$"` y lo mismo en `buildFilter.paths`
(`^[A-Za-z0-9-_./\^*? \[\]]+$`), por la «í» de `Tecnologías para Despiezar/`.

Arreglo sin renombrar la carpeta:
- Se quitó `rootDir`; el servicio se construye desde la raíz del repo.
- `buildCommand` y `startCommand` hacen `cd "Tecnologías para Despiezar/Bal-Tycoon-Online/backend" && …`
  (bash, UTF-8 entre comillas).
- `buildFilter.paths` usa `?` (un carácter cualquiera según la sintaxis glob de Render):
  `Tecnolog?as para Despiezar/Bal-Tycoon-Online/backend/**` y `…/docker/postgres/init.sql`.
- Los comentarios del `render.yaml` se pasaron a ASCII; solo los comandos conservan la tilde.
- Comprobación local: script que aplica esos dos regex a `rootDir` y `buildFilter`, y validación contra el
  esquema oficial https://render.com/schema/render.yaml.json (0 errores; ese esquema no incluye los regex de
  caracteres, por eso hace falta el script).

Si Render volviera a fallar por la tilde dentro de los comandos, la alternativa es un symlink ASCII
versionado `deploy/bal-tycoon -> "../Tecnologías para Despiezar/Bal-Tycoon-Online"` y comandos
`cd deploy/bal-tycoon/backend`. No se usa ahora porque añade otro archivo y depende de que Render conserve symlinks.

## Qué crea el Blueprint (`/render.yaml`)

| Recurso | Tipo / plan | Notas |
|---|---|---|
| `bal-tycoon-api` | Web service, runtime Node, `plan: free`, Oregon | Sin `rootDir` (se construye desde la raíz del repo); health check `GET /health` |
| `bal-tycoon-db` | Render Postgres 16, `plan: free` | BD `nexus`, usuario `nexus`, solo red privada |
| `bal-tycoon-kv` | Render Key Value (Redis), `plan: free` | Solo red privada, sin persistencia (plan free) |

- **Build:** `cd backend && npm ci --include=dev && npm run build` (esbuild es devDependency).
- **Start:** `cd backend && node scripts/ensure-schema.mjs && node dist/index.js`.
  - `ensure-schema.mjs` aplica `docker/postgres/init.sql` (tablas + seed de 25 edificios y 14 misiones)
    **solo si la BD está vacía** (no existe `users`). En reinicios no toca nada.
  - Después `migrate()` de `src/index.ts` añade columnas/tablas nuevas y los valores `cps_base`, como siempre.
  - El plan free no tiene `preDeployCommand`; por eso va en el arranque.
- **Variables de entorno** (ningún secreto en Git):

| Variable | Valor |
|---|---|
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | `generateValue: true` (Render genera 256 bits) |
| `DATABASE_URL` | `fromDatabase bal-tycoon-db connectionString` (URL interna) |
| `REDIS_URL` | `fromService bal-tycoon-kv connectionString` (URL interna) |
| `CORS_ORIGIN` | `https://kelffren.github.io` (lista separada por comas si hace falta otro origen) |
| `NODE_ENV` / `NODE_VERSION` | `production` / `22` |
| `BCRYPT_ROUNDS` | `10` (0,1 CPU: con 12 cada login tarda varios segundos) |
| `JWT_ACCESS_EXPIRES` / `JWT_REFRESH_EXPIRES` | `15m` / `30d` |

## Cambios mínimos en el código del juego

1. `backend/src/index.ts`: CORS de Express y de Socket.IO leen `CORS_ORIGIN` (antes, en producción, era
   `false`, que solo sirve detrás del nginx del mismo dominio y bloquea a GitHub Pages). Por defecto sigue
   `http://localhost:5173`, así que el desarrollo local y docker-compose no cambian.
2. `backend/scripts/ensure-schema.mjs`: nuevo, descrito arriba.
3. `backend/src/data/products.ts`: restaurado del upstream fijado (`xandru582/Bal-Tycoon-Online@a7937084`).
   El `.gitignore` raíz de KeloSoftware ignora `data/` y el backend no compilaba ni arrancaba sin él
   (`Cannot find package '@/data'`). Es idéntico byte a byte a `frontend/src/data/products.ts` del upstream.

## Pasos para desplegar (los hace el dueño)

1. Abrir **https://render.com/deploy?repo=https://github.com/kelffren/KeloSoftware** (el repo es público).
2. Iniciar sesión / crear la cuenta de Render con GitHub. No hace falta tarjeta para recursos Free.
3. Revisar que los tres recursos digan **Free** y pulsar **Deploy Blueprint**.
4. Esperar el primer deploy (build + arranque). En los logs debe verse
   `ensure-schema: schema + seed created` y `NEXUS backend listening`.
5. Copiar la URL pública del servicio, p. ej. `https://bal-tycoon-api.onrender.com`
   (si el nombre está ocupado Render añade un sufijo: usar la URL exacta que muestre el dashboard).
6. Comprobar `https://<URL>/health` → `{"ok":true,...}`.
7. Configurar las variables del repo y relanzar Pages:
   ```bash
   gh variable set BAL_TYCOON_API_URL -R kelffren/KeloSoftware --body "https://<URL>/api/v1"
   gh variable set BAL_TYCOON_WS_URL  -R kelffren/KeloSoftware --body "https://<URL>"
   gh workflow run pages.yml -R kelffren/KeloSoftware --ref main
   ```
   `pages.yml` las pasa como `VITE_API_URL` / `VITE_WS_URL` al build de Vite: `frontend/src/lib/api.ts`
   usa `VITE_API_URL` como `baseURL` de axios y `frontend/src/lib/socket.ts` conecta Socket.IO a
   `VITE_WS_URL` (ruta por defecto `/socket.io`). Se incrustan en el build: cambiar la URL exige relanzar Pages.

## Limitaciones del plan gratuito (docs de Render, dic. 2026)

- **Se duerme** tras **15 min** sin tráfico entrante (HTTP o mensajes WebSocket). La siguiente visita lo
  despierta en **~50 s – 1 min** (arranque en frío): la primera petición de login/registro puede tardar o
  agotar el timeout de 15 s del frontend; basta con reintentar.
- Al dormirse o reiniciarse se pierden las sesiones de juego en memoria y el estado de Redis (Key Value free
  no persiste). Los datos de usuario, partidas guardadas, chat, clanes y edificios están en Postgres.
- **Postgres Free caduca a los 30 días** de crearse. Luego hay 14 días de gracia para pasarla a plan de pago;
  después Render **la borra con todos los datos**. Sin backups en free. Solo 1 GB y una BD free por workspace.
- 750 horas de instancia free al mes por workspace (suficiente para un servicio 24/7).
- 0,1 CPU / 512 MB RAM. Un solo proceso: el rate limit es en memoria (correcto para 1 instancia).

## Despertarlo y reiniciarlo

- **Despertar:** abrir `https://bal-tycoon-api.onrender.com/health` (o el juego) y esperar ~1 min.
  `curl --retry 6 --retry-delay 10 --retry-all-errors https://bal-tycoon-api.onrender.com/health`
- **Mantenerlo despierto (opcional):** un monitor externo gratis (UptimeRobot, cron-job.org) que haga GET a
  `/health` cada 10–14 min. Consume horas free (un servicio 24/7 ≈ 744 h/mes, dentro de las 750).
- **Reiniciar:** Dashboard → `bal-tycoon-api` → *Manual Deploy* → *Restart service* (o *Deploy latest commit*).
- **Redeploy automático:** cada commit en `main` que toque `backend/` o `init.sql` redepliega (`autoDeployTrigger: commit`).
- **Cuando caduque la BD (día 30):** borrar `bal-tycoon-db` en el dashboard y volver a sincronizar el Blueprint
  (Blueprints → *Manual sync*) para crear una nueva vacía; `ensure-schema` recrea tablas y seed en el siguiente
  arranque. Se pierden cuentas y partidas. Alternativa: pasar la BD a un plan de pago (requiere autorización).

## Problemas conocidos (upstream, no corregidos aquí)

- Registrarse e iniciar sesión con la misma cuenta **en el mismo segundo** devuelve "Login failed": el refresh
  JWT no lleva `jti`, sale idéntico y choca con `refresh_tokens.token_hash UNIQUE`. Reintentar 1 s después funciona.
- Si el refresh falla, `frontend/src/lib/api.ts` redirige a `/login`, que en GitHub Pages es
  `https://kelffren.github.io/login` (404). Volver a abrir el enlace del juego.
- El token del socket se toma al conectar: tras un arranque en frío con el access token caducado (15 min) el
  socket puede quedar en "Invalid token" hasta recargar la página.

## Verificación local (sin Docker)

```bash
sudo apt-get install -y postgresql redis-server && sudo service postgresql start && sudo service redis-server start
sudo -u postgres psql -c "CREATE ROLE nexus LOGIN PASSWORD 'localdev'" -c "CREATE DATABASE nexus OWNER nexus"
cd "Tecnologías para Despiezar/Bal-Tycoon-Online/backend"
npm ci --include=dev && npm run build
export NODE_ENV=production PORT=3901 DATABASE_URL=postgresql://nexus:localdev@localhost:5432/nexus \
  REDIS_URL=redis://localhost:6379 JWT_SECRET=$(openssl rand -base64 32) JWT_REFRESH_SECRET=$(openssl rand -base64 32) \
  CORS_ORIGIN=https://kelffren.github.io,http://localhost:4173 BCRYPT_ROUNDS=10
node scripts/ensure-schema.mjs && node dist/index.js
# Frontend apuntando al backend local:
cd ../frontend && npm ci && VITE_API_URL=http://localhost:3901/api/v1 VITE_WS_URL=http://localhost:3901 \
  npx vite build --base /KeloSoftware/games/bal-tycoon/
```
