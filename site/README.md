# Portfolio application

This directory contains the React/Vite frontend and Node/SQLite backend for Haroon's Home.

Start with the [project README](../README.md) and [quick-start guide](../docs/QUICKSTART.md). The [architecture guide](../docs/ARCHITECTURE.md) maps the code and APIs. Production settings and operations are in [DEPLOY.md](DEPLOY.md), with reusable [starter templates](starter/README.md).

```sh
npm ci
cp .env.example .env
npm run build
npm run start:local
```

Open `http://127.0.0.1:8787/`. Configure `TERMINAL_PASSWORD_HASH` in the ignored `.env` file to enable `/terminal`.

```sh
npm test
npm run typecheck
SITE_URL=https://haroon.techrealm.online npm run build
```
