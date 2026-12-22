# Architecture

## Application surfaces

| Route | Purpose |
| --- | --- |
| `/` | Entry console and interactive portfolio |
| `/?view=tour` | Start the interactive entry flow |
| `/static/` | Lightweight HTML résumé |
| `/hi/` | Contact card and vCard download |
| `/terminal` | Password-protected admin dashboard |
| `/terminal#studio` | Studio content management |
| `/terminal#endorsements` | Endorsement moderation inbox |
| `/lab.html` | Separate video presentation experiments |
| `/profile.md`, `/llms.txt`, `/resume.json` | Build-generated structured profile |

Vite builds separate main, terminal, and lab entry points. `server/index.mjs` serves the build and APIs from one process. The main app loads the heavier tour after the visitor chooses it. Shared external stores in `src/lib/util.ts` coordinate the desktop, studio, and city without a state-management dependency.

## Source map

- `src/App.tsx`, `src/gate/`: entry choice and visitor pass.
- `src/Site.tsx`: main section order.
- `src/hero/`, `src/wallet/`, `src/skills/`, `src/city/`: profile, career, skills, and repository visualization.
- `src/sandbox/`: desktop shell and browser tools.
- `src/studio/`: notes, media gallery, and visitor endorsements.
- `src/terminal/`: private analytics dashboard and content editor.
- `src/lib/analytics.ts`, `server/db.mjs`: visit collection and analytics queries.
- `server/studio.mjs`: persistent studio content and endorsement moderation.
- `server/xray.mjs`: bounded public-page fetching and analysis.
- `seo/`, `vite.config.ts`: static crawler profile and build-generated metadata.

Paths above are relative to `site/`.

## APIs and data

Public routes include `/api/collect`, `/api/studio`, `/api/endorsements`, `/api/xray`, and `/api/login`. `/api/terminal/*` requires the admin session cookie; writes also require `X-Requested-With: terminal`. The terminal live feed uses server-sent events.

One SQLite database holds analytics sessions/events, login tokens, studio notes/photos, and endorsements. Image bytes are stored separately in the uploads directory. Keep both outside versioned release folders and back them up together.

An endorsement starts pending. Its author can preview it through an HttpOnly cookie; other visitors cannot see it. Admin approval publishes the note and removes its author association. The public endorsements response uses `Cache-Control: no-store` to keep previews private.

The in-browser desktop is temporary and resets on reload. Studio admin changes persist. GitHub repository geometry reads a committed snapshot; the contribution graph separately attempts a live contribution request. Static HTML and React profile copy have separate sources and must be kept consistent.

## Deployment boundary

The production app binds to localhost on port 8787. A dedicated Cloudflare tunnel forwards the public domains to that port. The app and tunnel run as separate systemd services under an application account; the Node runtime is installed specifically for this app. Configuration and state stay outside Git.

See [the deployment guide](../site/DEPLOY.md) for operational details and rollback. The Node backend is required for the internal page, uploads, analytics, and moderation; deploying only `dist/` provides the frontend without those services.
