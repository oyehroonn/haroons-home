# Deployment and operations

One Node process serves the site, collects visits and hosts `/terminal`. It needs Node 24+ or Docker. There are no npm packages at runtime and data lives in one SQLite file.

## Production layout (December 2026)

The current deployment target is a dedicated service on the team VPS. Both the public portfolio and the internal dashboard are built from this repository and served by the same backend.

| Item | Value |
| --- | --- |
| Primary URL | `https://haroon.techrealm.online/` |
| Internal dashboard | `https://haroon.techrealm.online/terminal` |
| Original domain | `https://heyharoon.io/` and `www.heyharoon.io` |
| App listener | `127.0.0.1:8787` |
| App service | `haroons-home.service` |
| Tunnel service | `haroons-home-tunnel.service` |
| Service account | `haroons-home` |
| Releases / active symlink | `/opt/apps/haroons-home/releases/` / `/opt/apps/haroons-home/current` |
| Dedicated Node runtime | `/opt/apps/haroons-home/runtime/node/bin/node` (Node 24) |
| Protected environment | `/etc/haroons-home/haroons-home.env` |
| Persistent database / uploads | `/var/lib/haroons-home/analytics.db` / `/var/lib/haroons-home/uploads/` |
| Private deployment backups | `/root/lp-backups/haroons-home/` |

The existing portfolio tunnel is reused for the original domains and the new hostname. Its connector credential stays in a protected file under `/etc/haroons-home/`; no Cloudflare API token is installed in the application or committed to Git. The original domain's DNS records are preserved.

On the deployment host:

```sh
sudo systemctl restart haroons-home
sudo systemctl status haroons-home haroons-home-tunnel --no-pager
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8787/
```

Check the public and internal surfaces after every release:

```sh
curl -fsS -o /dev/null -w '%{http_code}\n' https://haroon.techrealm.online/
curl -fsS -o /dev/null -w '%{http_code}\n' https://haroon.techrealm.online/terminal
curl -sS -o /dev/null -w '%{http_code}\n' https://haroon.techrealm.online/api/terminal/summary
```

Expected results are `200`, `200`, and `401` respectively; the final request is deliberately unauthenticated.

Before changing live files, compare the live checkout with Git and back up its code/configuration and data. Use SQLite's backup API for a consistent database snapshot rather than copying an open database file alone. Copy uploads with it. Keep the previous release and environment available; to roll back, restore the previous `current` symlink and restart only this application's service. Restore a database backup only when needed and without overwriting newer user data.

The initial VPS migration uses a snapshot of the local database and preserves the local admin password hash. The former T3500 host was unreachable, so its historical production database has not been imported. It remains a separate recovery task if that host becomes available.

The reusable [starter templates](starter/README.md) show the same directory and service layout without credentials. The Proxmox instructions and November deployment record below are retained for reference.

## 1. Set the terminal password

```sh
node server/index.mjs --hash-password
```

Put the printed line in `.env` next to `docker-compose.yml`. `.env` must stay out of git. The login stays disabled until this is set.

```sh
TERMINAL_PASSWORD_HASH=scrypt$...
TRUST_PROXY=1      # only behind nginx, Caddy or Cloudflare Tunnel
COOKIE_SECURE=1    # when the site is on https
```

In `.env`, write every `$` in the hash as `$$`, because Compose expands variables.

## 2. Run it

For a local preview on this Mac, run `npm run build` and then `npm run start:local` from `site/`. This starts the site and dashboard on `http://127.0.0.1:8787/` using the local database and the password hash in `.env`. Run `npm test` for the moderation tests, which use temporary databases.

For Docker deployment, run

```sh
docker compose up -d --build
```

Or in an LXC without Docker:

```sh
npm ci && npx vite build
node server/index.mjs
```

## 3. Point the proxy at port 8787

Send all traffic there, not just `/api`. Static hosting of `dist/` alone leaves analytics and `/terminal` without a backend.

```nginx
location / {
    proxy_pass http://127.0.0.1:8787;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
}
```

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `TERMINAL_PASSWORD_HASH` | none | Required for login |
| `TRUST_PROXY` | `0` | Read the client address from `X-Forwarded-For` for rate limits |
| `COOKIE_SECURE` | `0` | Force the Secure flag on the login cookie |
| `RETENTION_DAYS` | `365` | Older visits are deleted |
| `DB_FILE` | `data/analytics.db` | SQLite location |
| `UPLOAD_DIR` | next to `DB_FILE`, in `uploads/` | Photos added from the terminal |
| `PORT` | `8787` | Listen port |
| `HOST` | all interfaces | Bind address; use `127.0.0.1` behind the local proxy/tunnel |

Back up the `analytics` volume. It holds the visit log, the work-board notes, endorsements and uploaded photos. Your own browsing is excluded while you are logged in to the terminal.

## The work board

Use `/terminal#studio` to add photos to the line above the board (JPEG, PNG, WebP or GIF, checked by their bytes, under 10 MB). Notes stay on the board or on the desk until moved. Put away keeps a note private. The public site reads them from `/api/studio` and falls back to the built-in set when the server is unavailable.

Admin writes need the login cookie **and** an `X-Requested-With: terminal` header, so a form on another site cannot post as you. For a second lock, put `/terminal` and `/api/terminal/` behind Cloudflare Access or Tailscale at the proxy.

## Endorsements

Share `/#endorsements` to take visitors straight to the notes. Anyone can submit their name, position and up to 1,200 characters. The submitting browser can preview pending notes with a 90-day HttpOnly cookie. Keep `/api/endorsements` uncached because the response can include those previews.

Use `/terminal#endorsements` to review requests. The tab displays a live count. Approve publishes a note and clears its link to the browser. Decline deletes a request. Remove deletes a published note. The inbox is independent of the analytics date range.

## Site X-ray

`POST /api/xray` fetches one public page for the sandbox tool. It refuses private and link-local addresses (after DNS), non-standard ports, and anything over 2 MB or slower than 12 seconds. Twelve requests a minute per visitor, ninety overall, and reports are cached for ten minutes.

## Deployment targets and redeployment status (2026-11-20)

- Requested primary address: `https://haroon.techrealm.online/` (prepared locally; not published yet).
- Original address to preserve: `https://heyharoon.io/`; admin: `https://heyharoon.io/terminal`.
- Destination: Dell T3500 Proxmox, accessed as `appdeploy` through `t3500-ssh.waleeds.world` using the developer handoff key.
- The previous deployment record identifies dedicated unprivileged LXC `101` on `local-lvm`. Inspect and reuse it if it still belongs to this application; preserve its database, uploads, environment, service account and rollback release. If a replacement is necessary, use a dedicated unprivileged Debian/Ubuntu LXC on `local-lvm`. Do not place the application stack on the Proxmox root filesystem.
- Require a verified SSH host fingerprint and successful `sudo -n true` before server changes. Keep the application in its own working directory with a service account, protected environment file and systemd service.

The handoff README was read and all SHA256SUMS checks passed. The supplied Cloudflare token is active and can read both domain zones. The shared `RPI-Home` tunnel is healthy, but its T3500 SSH and Proxmox routes to `192.168.18.200` returned HTTP 502. SSH failed before authentication, so sudo and current container/storage state remain unverified. The separate `haroons-home` tunnel has been disconnected since 2026-11-16. No DNS record exists yet for `haroon.techrealm.online`.

Build with the intended canonical URL explicitly; the source fallback currently uses a different domain:

```sh
npm run typecheck
SITE_URL=https://haroon.techrealm.online npm run build
```

The type check and production build passed. A local smoke test using an isolated temporary database and temporary password passed public pages, all 15 bundled assets, canonical URL/sitemap, studio API, admin authentication, cookie flags, write protection, logout and X-ray private-address rejection. Vite reported the existing large 3D bundle warnings. No live browser verification or server deployment has completed.

Resume by confirming T3500 power/network connectivity and its current LAN address, then inspect the existing container and service. Verify the application from both T3500 and the Pi before publishing the new domain. Preserve the existing `heyharoon.io` DNS configuration until its intended routing has been verified.
