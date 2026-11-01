# Deploying to Proxmox

One Node process serves the site, collects visits and hosts `/terminal`. It needs Node 24+ or Docker. There are no npm packages at runtime and data lives in one SQLite file.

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
| `PORT` | `8787` | Listen port |

Back up the `analytics` volume. Your own browsing is excluded while you are logged in to the terminal.
