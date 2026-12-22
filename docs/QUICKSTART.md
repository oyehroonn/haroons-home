# Quick start and fork checklist

## Run the complete application

Use Node.js 24+ and npm. From the repository root:

```sh
cd site
npm ci
cp .env.example .env
npm run build
npm run start:local
```

The app is at `http://127.0.0.1:8787/`, the plain page at `/static/`, and the internal dashboard at `/terminal`. `start:local` binds to localhost and uses non-secure cookies for local HTTP. SQLite data is created in `site/data/` and is ignored by Git.

## Enable your private dashboard

From `site/`, run:

```sh
node server/index.mjs --hash-password
```

Choose your own password of at least 12 characters. Put the generated `TERMINAL_PASSWORD_HASH=...` line into `.env`. Restart `npm run start:local` and log in at `/terminal`.

For local Node/systemd environments, use single dollar signs in the hash. Docker Compose needs doubled dollar signs in `.env`; the server also accepts the doubled form. Never put the real password or hash in a committed example file.

The Studio tab manages notes and photos. The Endorsements tab approves or declines visitor submissions. Pending notes are visible only to their submitting browser and to the admin; approved notes appear publicly.

## Develop with hot reload

Keep the Node backend running in one terminal:

```sh
cd site
npm run start:local
```

In a second terminal:

```sh
cd site
npm run dev
```

Open Vite's printed URL, normally `http://localhost:5173/`. Its `/api` proxy forwards to the backend on port 8787. Use the Node URL for the built `/terminal` page. Rebuild after changing the admin page to update the Node-served version.

## Make it yours

| Change | File or directory |
| --- | --- |
| Name, résumé facts, links, search profile | `site/seo/data.ts` |
| Public domain and generated metadata | `SITE_URL` at build time; `site/seo/profile.ts` default |
| Hero copy and staff badge | `site/src/hero/Hero.tsx`, `site/src/hero/textures.ts` |
| Journey and skills | `site/src/wallet/cards.tsx`, `site/src/skills/Skills.tsx` |
| Contact details and fork link | `site/src/shell/Footer.tsx`, `site/src/visit/TapOut.tsx` |
| Plain résumé and contact card | `site/public/static/index.html`, `site/public/hi/` |
| Sandbox files | `site/src/sandbox/os-store.ts` |
| Studio defaults and gallery clips | `site/src/studio/store.ts`, `site/src/studio/Gallery.tsx` |
| Repository city | `site/src/city/repos.json`, `site/src/city/layout.ts`, `site/scripts/fetch-repos.mjs` |

The résumé facts appear in multiple views; update the plain page and interactive copy as well as `seo/data.ts`. Change the GitHub username in `src/lib/contrib.ts` and `scripts/fetch-repos.mjs` before refreshing repository data.

Add your own images under `site/public/img/`: `headshot.jpg`, `headshot-sm.jpg`, `headshot-card.jpg`, `cutout.png`, `copenhagen.jpg`, and `offduty.jpg`. Replace `site/public/docs/Haroon-Ajmal-Resume.pdf` and update its links. Photos and videos are ignored by default; explicitly choose your own asset-distribution policy for your fork. Gallery videos and posters live under `public/reel/`, with experimental clips under `public/lab/clips/`; edit the gallery/clip lists to match your media.

Build for your own public domain:

```sh
SITE_URL=https://portfolio.example.com npm run build
```

`SITE_URL` is a build-time shell variable. It affects generated canonical links and crawler files, so rebuild after changing it.

## Reuse the deployment starter

See [`site/starter/`](../site/starter/README.md) for a production environment example and a hardened systemd unit. The application needs persistent storage for SQLite and uploads, Node 24+, and a proxy that forwards all paths to its port. See [DEPLOY.md](../site/DEPLOY.md) for backups and release operations.
