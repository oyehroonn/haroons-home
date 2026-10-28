/**
 * One source of truth for everything a crawler, search engine or AI agent reads.
 * The React app is client-rendered, and GPTBot / ClaudeBot / PerplexityBot don't run
 * JavaScript, so without this the site is an empty <div id="root"> to them.
 * Everything here is also visible on the rendered page: no hidden text, no instructions to models.
 */

declare const process: { env: Record<string, string | undefined> }

export const SITE = (process.env.SITE_URL || 'https://haroonajmal.com').replace(/\/$/, '')

export const P = {
  name: 'Haroon Ajmal',
  headline: 'Data Scientist & Product Builder · Data Analyst Intern at UNOPS (UN City, Copenhagen) · B.S. Data Science, UW–Madison · Co-founder, TechRealm',
  summary:
    'Data scientist who builds forecasting and ML systems end to end, from SQL and feature engineering to deployed dashboards. At UNOPS I built a procurement early-warning system covering 180+ country offices. I co-founded TechRealm in 2021 and have shipped 8+ AI products there. Open to 2027 new-grad roles and internships in data science, ML engineering, analytics and AI product.',
  location: 'Copenhagen, Denmark',
  also: ['Madison, WI, USA', 'Lahore, Pakistan'],
  email: 'hajmal@wisc.edu',
  links: {
    linkedin: 'https://www.linkedin.com/in/harooon-ajmal',
    github: 'https://github.com/oyehroonn',
    techrealm: 'https://techrealm.online',
  },
  seeking: {
    roles: ['Data Scientist', 'Machine Learning Engineer', 'Data Analyst', 'AI Product Manager', 'Forecasting / Applied ML'],
    when: 'Graduating May 2027. Open to summer 2027 internships and 2027 full-time roles.',
    where: ['Copenhagen / Denmark', 'EU', 'United States', 'Remote'],
  },
  skills: {
    'Machine learning': ['Gradient boosting (XGBoost, LightGBM)', 'scikit-learn', 'PyTorch', 'TensorFlow', 'Time-series forecasting', 'Transfer learning (DenseNet121, Xception)', 'Grad-CAM', 'Hyperparameter tuning', 'Cross-validation', 'Feature engineering'],
    Statistics: ['Regression', 'Experimental design', 'A/B testing', 'Survival / right-censoring', "Duan's smearing estimator", 'Probability'],
    'Data & engineering': ['SQL (PostgreSQL, MySQL, BigQuery)', 'Python (pandas, NumPy)', 'ETL pipelines', 'Data validation', 'Playwright / Selenium / BeautifulSoup', 'Docker', 'Git', 'Google Cloud Platform'],
    'BI & product': ['Looker Studio', 'Tableau', 'Power BI', 'Salesforce', 'Dashboard design', 'Product roadmaps', 'Go-to-market'],
    Languages: ['Python', 'SQL', 'R', 'TypeScript / JavaScript', 'Java'],
  } as Record<string, string[]>,
  work: [
    {
      role: 'Data Analyst Intern',
      org: 'UNOPS Procurement Group',
      orgUrl: 'https://www.unops.org',
      place: 'UN City, Copenhagen, Denmark',
      start: '2026-06',
      end: '',
      points: [
        'Built a procurement early-warning system for 180+ country offices: 7 gradient-boosted regressors over 50K+ rows of tender data forecast stage-wise duration and schedule drift, flagging 70% of at-risk tenders two stages early (20-day average lead time).',
        'Fixed right-censoring in open tenders, designed splits around observed duration distributions, and corrected log-target retransformation bias with Duan’s smearing estimator, raising held-out accuracy by 20%.',
        'Built a competitive-award classifier from peer-benchmark features so supplier capacity-building starts 40% earlier in the cycle.',
        'Co-authored the CY2025 Enhancing Procurement of Medicines report (Looker Studio), which informed a revised supplier-performance policy.',
      ],
    },
    {
      role: 'Strategic Growth Intern',
      org: 'Levy Consulting',
      place: 'Barcelona, Spain',
      start: '2026-01',
      end: '2026-04',
      points: ['Built a 350–400 organisation prospect dataset and a sponsor-tier scoring model that turned qualitative fit into a repeatable ranking for outreach.'],
    },
    {
      role: 'Sales Operations & Analytics Intern',
      org: 'Nestosh',
      place: 'Chicago, IL',
      start: '2024-06',
      end: '2024-08',
      points: ['Owned the Salesforce analytics pipeline behind 25+ stakeholder presentations; automations for 100+ users cut manual processing 40% and entry errors 25%.'],
    },
    {
      role: 'Co-Founder',
      org: 'TechRealm',
      orgUrl: 'https://techrealm.online',
      place: 'Madison, WI',
      start: '2021-09',
      end: '',
      points: [
        'Led product strategy and architecture across 8+ AI software products with a 10-person team.',
        'Built a lead scraping, enrichment and scoring pipeline (Python, Playwright, PostgreSQL) with 80%+ conversion and 30% lower acquisition cost.',
        'Shipped LogicPacks (AI-native modular code generation marketplace) and RealmAI (voice-agent automation for healthcare operations).',
      ],
    },
  ],
  education: [
    {
      school: 'University of Wisconsin–Madison',
      url: 'https://www.wisc.edu',
      degree: 'B.S. Data Science, Minor in Business; Consulting certificate',
      start: '2023-08',
      end: '2027-05',
      notes: "GPA 3.71. Dean's List Spring 2024, Fall 2024, Spring 2025. Founder & Social Chair, Desi Student Association (300+ members); Finance Chair, State Street Eats (600+ members); DoData.",
    },
    {
      school: 'Barcelona Business & Culture Program',
      degree: 'Study abroad: strategic management, organisational behaviour, international HRM, startup creation',
      start: '2026-01',
      end: '2026-04',
      notes: 'Attended MWC and Talent Arena 2026 workshops (NVIDIA × VIAVI AI-RAN, Qualcomm on-device AI).',
    },
    {
      school: 'Lahore Grammar School (JT Senior Boys)',
      degree: 'Cambridge A Levels (Mathematics, Further Mathematics, Computer Science, Physics, Chemistry); O Levels: 10 A*',
      start: '2018',
      end: '2023',
      notes: 'School Prefect, Volleyball Captain, Music Society President. Winning team, Parakration robot sumo.',
    },
  ],
  projects: [
    {
      name: 'Brain Tumor Detection: Multimodal LLMs vs. CNNs',
      url: 'https://github.com/oyehroonn/Brain-Tumour-Detection-Using-ML',
      text: 'Found train–test leakage affecting 69.6% of a 7K-image MRI benchmark, rebuilt the split to 0% leakage, and trained DenseNet121 / Xception to 95.86% accuracy (0.96 macro-F1), verified with Grad-CAM. Benchmarked zero-shot multimodal LLMs against it: a 30%+ gap.',
      tags: ['Computer vision', 'PyTorch / TensorFlow', 'Evaluation'],
    },
    {
      name: 'UNOPS procurement early-warning system',
      text: 'Stage-wise duration forecasting with rolling re-forecasts for 180+ country offices.',
      tags: ['Forecasting', 'Gradient boosting', 'SQL'],
    },
  ],
}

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
    knowsAbout: Object.values(P.skills).flat(),
    knowsLanguage: ['English'],
    seeks: { '@type': 'Demand', description: P.seeking.when + ' Roles: ' + P.seeking.roles.join(', ') + '.' },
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
<section><h2>Skills</h2>${Object.entries(P.skills)
    .map(([k, v]) => `<h3>${esc(k)}</h3><p>${esc(v.join(', '))}</p>`)
    .join('')}</section>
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
  out.push('')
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
