# Deployment starter

These templates run the public website and private dashboard as one Node service. Copy and adapt them for your own server; they contain no credentials.

1. Build with Node 24+: `npm ci`, `npm test`, `npm run typecheck`, then `SITE_URL=https://portfolio.example.com npm run build`.
2. Create a dedicated system account called `haroons-home`, a release directory under `/opt/apps/haroons-home/releases/`, a protected `/etc/haroons-home/` directory, and a writable `/var/lib/haroons-home/uploads/` directory owned by the service account.
3. Copy the repository release, including `site/dist/` and `site/server/`, into the release directory. Point `/opt/apps/haroons-home/current` at it. Do not include your local `.env`, database, keys, or `node_modules` in the code release.
4. Copy [the production environment example](.env.production.example) to `/etc/haroons-home/haroons-home.env`, mode `0600`, owned by root. Set your own password hash. Keep single dollar signs for systemd.
5. Copy [the systemd unit](haroons-home.service) to `/etc/systemd/system/haroons-home.service`. Its default `ExecStart` uses `/usr/bin/node`; ensure that binary is Node 24+ or change it to your app-specific runtime path.
6. Run `systemctl daemon-reload` and `systemctl enable --now haroons-home`. Check `curl -I http://127.0.0.1:8787/` and `systemctl status haroons-home`.
7. Configure your reverse proxy or dedicated tunnel to forward every path to `http://127.0.0.1:8787`. Use HTTPS before setting public traffic loose; the production cookie setting requires it.

Keep database and upload paths outside the release. Back up the current code, environment, database, and uploads before updates. Test a new release before switching `current`, and keep the preceding release available for rollback.

For hot reload and customization, use the [quick-start guide](../../docs/QUICKSTART.md). For this project's real deployment, use [DEPLOY.md](../DEPLOY.md).
