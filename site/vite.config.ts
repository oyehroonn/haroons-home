import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { FILES, P, SITE, jsonLd, staticHtml } from './seo/profile.ts'

// Bakes the crawler-readable profile into index.html and emits the text/JSON versions.
function profile(): Plugin {
  const type = (f: string) => (f.endsWith('.json') ? 'application/json' : f.endsWith('.xml') ? 'application/xml' : f.endsWith('.md') ? 'text/markdown' : 'text/plain') + '; charset=utf-8'
  return {
    name: 'haroon-profile',
    transformIndexHtml(html, ctx) {
      if (!ctx.filename.endsWith('index.html')) return html
      return html
        .replace('<div id="root"></div>', `<div id="root">${staticHtml()}</div>`)
        .replace(
          '</head>',
          `    <link rel="canonical" href="${SITE}/" />
    <meta property="og:url" content="${SITE}/" />
    <meta property="og:type" content="profile" />
    <meta property="profile:first_name" content="Haroon" />
    <meta property="profile:last_name" content="Ajmal" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${P.name}" />
    <meta name="twitter:description" content="${P.headline}" />
    <meta name="twitter:image" content="${SITE}/img/headshot.jpg" />
    <link rel="alternate" type="text/markdown" href="/profile.md" title="Profile (Markdown)" />
    <link rel="alternate" type="application/json" href="/resume.json" title="JSON Resume" />
    <script type="application/ld+json">${JSON.stringify(jsonLd())}</script>
  </head>`,
        )
        .replace('content="/img/headshot.jpg"', `content="${SITE}/img/headshot.jpg"`)
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const f = ((req as { url?: string }).url || '').split('?')[0].slice(1)
        if (!FILES[f]) return next()
        ;(res as any).setHeader('Content-Type', type(f))
        ;(res as any).end(FILES[f]())
      })
    },
    generateBundle() {
      for (const [fileName, make] of Object.entries(FILES)) this.emitFile({ type: 'asset', fileName, source: make() })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), profile()],
  server: { proxy: { '/api': 'http://localhost:8787' } },
  build: { rollupOptions: { input: { main: 'index.html', lab: 'lab.html', terminal: 'terminal.html' } } },
})
