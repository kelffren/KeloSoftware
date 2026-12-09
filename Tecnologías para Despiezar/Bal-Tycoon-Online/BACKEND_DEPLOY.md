# Backend Deployment Guide for Bal Tycoon Online

The frontend (full UI) is deployed at:
https://kelffren.github.io/KeloSoftware/games/bal-tycoon/

**The multiplayer features (auth, real-time chat, clans, shared stock market, rivals, etc.) require the backend.**

GitHub Pages cannot run Node.js servers or databases. You must host the backend elsewhere.

## What the backend needs

- Node.js 22+
- PostgreSQL 16
- Redis 7
- Environment variables from `.env.example` (JWT secrets, DB password, etc.)

## Recommended free/cheap options

1. **Render.com** (easiest)
   - Deploy backend as a Web Service
   - Add free PostgreSQL + Redis instances
   - Set environment variables
   - Note: free tier sleeps after inactivity

2. **Railway.app**
   - Good free tier for small projects
   - Supports Docker Compose or individual services

3. **Fly.io**
   - Good for Docker

4. **Local Docker** (for testing)
   ```bash
   cd "Tecnologías para Despiezar/Bal-Tycoon-Online"
   cp .env.example .env
   # Edit .env with real secrets
   docker compose up -d
   ```

## After deploying the backend

1. Get the public URL of your backend (e.g. `https://bal-tycoon-api.onrender.com`)
2. In the GitHub repo settings → Variables (or Secrets), add:
   - `BAL_TYCOON_API_URL` = `https://tu-backend.onrender.com/api/v1`
   - `BAL_TYCOON_WS_URL` = `https://tu-backend.onrender.com`
3. Re-run the GitHub Pages workflow (or push a small commit)
4. The frontend will automatically connect to your backend

## For ChatGPT / another AI

The full backend code is in:
`Tecnologías para Despiezar/Bal-Tycoon-Online/backend/`

Use `docker-compose.yml` as reference. The frontend expects:
- REST API at `VITE_API_URL` (default `/api/v1`)
- Socket.IO at `VITE_WS_URL`

Once the backend is live and the two GitHub variables are set, the game becomes fully multiplayer.
