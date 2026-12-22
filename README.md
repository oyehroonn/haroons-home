# Haroon's Home

A fully open-source interactive portfolio with a plain HTML résumé, a 3D ID badge, a career wallet, a GitHub repository city, an in-browser desktop, and a private dashboard for analytics, studio content, and moderated endorsements.

**[Visit the portfolio](https://haroon.techrealm.online/)** · **[Plain résumé](https://haroon.techrealm.online/static/)** · **[Fork now](https://github.com/oyehroonn/haroons-home/fork)**

The original address is [heyharoon.io](https://heyharoon.io/). The internal dashboard is at [/terminal](https://haroon.techrealm.online/terminal); it requires the admin password.

## Quick start

Requires Node.js 24 or newer and npm.

```sh
git clone https://github.com/oyehroonn/haroons-home.git
cd haroons-home/site
npm ci
cp .env.example .env
npm run build
npm run start:local
```

Open **http://127.0.0.1:8787/**. The same process serves the website, `/terminal`, and `/api`; a static file server alone does not provide the dashboard or content APIs. Admin login stays disabled until you configure a password hash. See the [quick-start guide](docs/QUICKSTART.md) for that step and the development workflow.

Personal photos and videos are intentionally excluded from Git. A fresh fork can run, but its photo/video areas need your own media. The guide lists the expected files and content to replace.

## What is included

- React 19, TypeScript, and Vite; Three.js / React Three Fiber and Rapier for the 3D scenes.
- A Node.js server using built-in HTTP and SQLite modules, with no runtime npm dependencies.
- Optional visitor passes and first-party analytics with an opt-out.
- A studio editor and endorsement inbox: visitors submit, admins approve or decline.
- Forecast Lab, Site X-ray, a simulated desktop, and a separate video experiment page.
- Search-readable HTML, a Markdown profile, a JSON résumé, robots.txt, and a sitemap generated at build time.

## Documentation and starter templates

| Resource | Purpose |
| --- | --- |
| [Quick start](docs/QUICKSTART.md) | Local setup, admin login, development, and fork checklist |
| [Architecture](docs/ARCHITECTURE.md) | Pages, API boundaries, data, and source-file map |
| [Deployment guide](site/DEPLOY.md) | Runtime settings, deployment, backups, and operations |
| [Starter templates](site/starter/README.md) | Reusable systemd unit and production environment template |
| [Example local environment](site/.env.example) | Safe defaults with no credentials |

## Checks

Run from `site/`:

```sh
npm test
npm run typecheck
npm run build
```

`npm test` exercises endorsement privacy, moderation, authentication requirements, input validation, and rate limiting with temporary databases. The production build currently reports large 3D chunk warnings. `npm run lint` is available as a separate lint command.

## GitHub and upstream

The upstream project is **[oyehroonn/haroons-home](https://github.com/oyehroonn/haroons-home)**, on `main`.

If you fork the repository, keep `origin` pointing to your fork and add this project as `upstream`:

```sh
git remote add upstream https://github.com/oyehroonn/haroons-home.git
git fetch upstream
```

Do not commit `.env` files, databases, uploaded media, tunnel tokens, SSH keys, or infrastructure access files. Deployment credentials belong outside the repository.

## License

The source code is available under the [MIT License](LICENSE). Replace the résumé, contact details, personal photographs, and organization branding when adapting the project for yourself. Personal media that is not in the repository is not distributed by this template.
