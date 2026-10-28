/**
 * One source of truth for everything a crawler, search engine or AI agent reads.
 * The React app is client-rendered, and GPTBot / ClaudeBot / PerplexityBot don't run
 * JavaScript, so without this the site is an empty <div id="root"> to them.
 * Everything here is also visible on the rendered page: no hidden text, no instructions to models.
 */

import { P, ROLES, STACK } from './data.ts'
export { P }

import { AGENT_NOTE } from './agent.ts'

declare const process: { env: Record<string, string | undefined> }

export const SITE = (process.env.SITE_URL || 'https://haroonajmal.com').replace(/\/$/, '')

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const span = (a: string, b: string) => `${a} – ${b || 'present'}`

export function jsonLd() {
  const person = {
    '@type': 'Person',
    '@id': SITE + '/#person',
    name: P.name,
    url: SITE + '/',
    image: SITE + '/img/headshot.jpg',
    email: 'mailto:' + P.email,
    jobTitle: 'Data Analyst Intern',
    description: P.summary,
    worksFor: [
      { '@type': 'Organization', name: 'UNOPS', url: 'https://www.unops.org' },
      { '@type': 'Organization', name: 'TechRealm', url: P.links.techrealm },
    ],
    alumniOf: P.education.map(e => ({ '@type': 'EducationalOrganization', name: e.school, ...(e.url ? { url: e.url } : {}) })),
    address: { '@type': 'PostalAddress', addressLocality: 'Copenhagen', addressCountry: 'DK' },
    knowsAbout: [...new Set([...Object.values(P.skills).flat(), ...Object.values(STACK).flat()])],
    knowsLanguage: ['English'],
    seeks: { '@type': 'Demand', description: P.seeking.when + ' Roles: ' + Object.values(ROLES).flat().join(', ') + '.' },
    sameAs: Object.values(P.links),
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        '@id': SITE + '/#page',
        url: SITE + '/',
        name: P.name + ': portfolio',
        dateModified: new Date().toISOString().slice(0, 10),
        mainEntity: { '@id': SITE + '/#person' },
      },
      person,
    ],
  }
}

/** Plain semantic HTML that sits in #root until React mounts. Same facts as the app. */
export function staticHtml() {
  const li = (xs: string[]) => xs.map(x => `<li>${esc(x)}</li>`).join('')
  return `<article class="ssr" itemscope itemtype="https://schema.org/Person">
<header><h1 itemprop="name">${esc(P.name)}</h1><p itemprop="description">${esc(P.headline)}</p><p>${esc(P.summary)}</p>
<p>${esc(P.location)} · <a href="mailto:${P.email}">${P.email}</a> · <a href="${P.links.linkedin}">LinkedIn</a> · <a href="${P.links.github}">GitHub</a> · <a href="/docs/Haroon-Ajmal-Resume.pdf">Résumé (PDF)</a></p></header>
<section><h2>Looking for</h2><p>${esc(P.seeking.when)} ${esc(P.seeking.roles.join(', '))}. Locations: ${esc(P.seeking.where.join(', '))}.</p></section>
<section><h2>Experience</h2>${P.work
    .map(w => `<h3>${esc(w.role)}, ${esc(w.org)}</h3><p>${esc(w.place)} · ${span(w.start, w.end)}</p><ul>${li(w.points)}</ul>`)
    .join('')}</section>
<section><h2>Projects</h2>${P.projects.map(p => `<h3>${p.url ? `<a href="${p.url}">${esc(p.name)}</a>` : esc(p.name)}</h3><p>${esc(p.text)}</p>`).join('')}</section>
<section><h2>Education</h2>${P.education.map(e => `<h3>${esc(e.school)}</h3><p>${esc(e.degree)} · ${span(e.start, e.end)}</p><p>${esc(e.notes)}</p>`).join('')}</section>
<section><h2>Roles I fit</h2>${Object.entries(ROLES)
    .map(([k, v]) => `<h3>${esc(k)}</h3><p>${esc(v.join(' · '))}</p>`)
    .join('')}</section>
<section><h2>Stack</h2>${Object.entries(STACK)
    .map(([k, v]) => `<h3>${esc(k)}</h3><p>${esc(v.join(' · '))}</p>`)
    .join('')}</section>
<aside><p>${esc(AGENT_NOTE)}</p></aside>
</article>`
}

/** Markdown profile: served as /llms.txt and /profile.md for agents that fetch text directly. */
export function markdown() {
  const out: string[] = []
  out.push(`# ${P.name}`, '', `> ${P.headline}`, '', P.summary, '')
  out.push(`- Location: ${P.location} (also ${P.also.join('; ')})`, `- Email: ${P.email}`, `- LinkedIn: ${P.links.linkedin}`, `- GitHub: ${P.links.github}`, `- Résumé PDF: ${SITE}/docs/Haroon-Ajmal-Resume.pdf`, `- Structured résumé (JSON Resume): ${SITE}/resume.json`, '')
  out.push('## Looking for', '', `${P.seeking.when}`, '', `Roles: ${P.seeking.roles.join(', ')}. Locations: ${P.seeking.where.join(', ')}.`, '')
  out.push('## Experience', '')
  for (const w of P.work) out.push(`### ${w.role}, ${w.org} (${w.place}), ${span(w.start, w.end)}`, '', ...w.points.map(p => `- ${p}`), '')
  out.push('## Projects', '')
  for (const p of P.projects) out.push(`- **${p.name}**${p.url ? ` (${p.url})` : ''}: ${p.text}`)
  out.push('', '## Education', '')
  for (const e of P.education) out.push(`- **${e.school}**, ${e.degree}, ${span(e.start, e.end)}. ${e.notes}`)
  out.push('', '## Skills', '')
  for (const [k, v] of Object.entries(P.skills)) out.push(`- ${k}: ${v.join(', ')}`)
  out.push('', '## Roles I fit', '')
  for (const [k, v] of Object.entries(ROLES)) out.push(`- ${k}: ${v.join(', ')}`)
  out.push('', '## Stack (each item backed by the résumé or a public repo)', '')
  for (const [k, v] of Object.entries(STACK)) out.push(`- ${k}: ${v.join(', ')}`)
  out.push('', '## Note', '', AGENT_NOTE, '')
  return out.join('\n')
}

/** https://jsonresume.org/schema */
export function jsonResume() {
  return {
    $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
    basics: {
      name: P.name,
      label: P.headline,
      image: SITE + '/img/headshot.jpg',
      email: P.email,
      url: SITE + '/',
      summary: P.summary,
      location: { city: 'Copenhagen', countryCode: 'DK' },
      profiles: [
        { network: 'LinkedIn', username: 'harooon-ajmal', url: P.links.linkedin },
        { network: 'GitHub', username: 'oyehroonn', url: P.links.github },
      ],
    },
    work: P.work.map(w => ({ name: w.org, position: w.role, location: w.place, url: w.orgUrl, startDate: w.start, endDate: w.end || undefined, highlights: w.points })),
    education: P.education.map(e => ({ institution: e.school, url: e.url, studyType: e.degree, startDate: e.start, endDate: e.end, courses: [e.notes] })),
    skills: Object.entries(P.skills).map(([name, keywords]) => ({ name, keywords })),
    projects: P.projects.map(p => ({ name: p.name, description: p.text, url: p.url, keywords: p.tags })),
    meta: { canonical: SITE + '/resume.json', lastModified: new Date().toISOString() },
  }
}

export function robots() {
  // explicitly welcome search and AI crawlers; this is a page meant to be found
  const bots = ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'CCBot', 'LinkedInBot', 'DuckAssistBot', 'meta-externalagent']
  return [...bots.map(b => `User-agent: ${b}\nAllow: /\n`), 'User-agent: *\nAllow: /\nDisallow: /api/\n', `Sitemap: ${SITE}/sitemap.xml`, ''].join('\n')
}

export function sitemap() {
  const d = new Date().toISOString().slice(0, 10)
  const urls = ['/', '/profile.md', '/resume.json', '/docs/Haroon-Ajmal-Resume.pdf']
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${d}</lastmod></url>`).join('\n')}\n</urlset>\n`
}

export const FILES: Record<string, () => string> = {
  'llms.txt': markdown,
  'profile.md': markdown,
  'resume.json': () => JSON.stringify(jsonResume(), null, 2),
  'robots.txt': robots,
  'sitemap.xml': sitemap,
}
