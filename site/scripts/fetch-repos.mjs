// Snapshot of public GitHub repos for the repo city. Run: GITHUB_TOKEN=$(gh auth token) node scripts/fetch-repos.mjs
// Visitors never hit the GitHub API; the city reads src/city/repos.json.
import fs from 'node:fs'

const USER = 'oyehroonn'
const H = { Accept: 'application/vnd.github+json', 'User-Agent': 'haroons-home', ...(process.env.GITHUB_TOKEN ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN } : {}) }
const gh = async (path, raw = false) => {
  for (let i = 0; i < 6; i++) {
    const r = await fetch('https://api.github.com' + path, { headers: raw ? { ...H, Accept: 'application/vnd.github.raw' } : H })
    if (r.status === 202) { await new Promise(s => setTimeout(s, 2500)); continue } // stats still computing
    if (!r.ok) return null
    return raw ? r.text() : { body: await r.json(), link: r.headers.get('link') }
  }
  return null
}

function readmeSummary(md) {
  if (!md) return { summary: '', headings: [] }
  const clean = md.replace(/```[\s\S]*?```/g, '').replace(/<[^>]+>/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  const headings = [...clean.matchAll(/^#{1,3}\s+(.+)$/gm)].map(m => m[1].replace(/[*_`#]/g, '').trim()).filter(Boolean).slice(0, 10)
  const paras = clean.split(/\n\s*\n/).map(p => p.replace(/^#+.*$/gm, '').replace(/[*_`>|]/g, '').replace(/\s+/g, ' ').trim()).filter(p => p.length > 40 && !/^[-=\s]+$/.test(p))
  return { summary: (paras[0] || '').slice(0, 420), headings }
}

const repos = (await gh(`/users/${USER}/repos?per_page=100&type=owner&sort=pushed`)).body.filter(r => !r.fork && !r.private)
const out = []
for (const r of repos) {
  const full = `/repos/${USER}/${r.name}`
  const [langs, one, recent, act, tree, readme] = await Promise.all([
    gh(full + '/languages'),
    gh(full + '/commits?per_page=1'),
    gh(full + '/commits?per_page=6'),
    gh(full + '/stats/commit_activity'),
    gh(`${full}/git/trees/${r.default_branch}?recursive=1`),
    gh(full + '/readme', true),
  ])
  const last = one?.link?.match(/page=(\d+)>; rel="last"/)
  const commits = last ? +last[1] : one?.body?.length || 0
  const dirs = {}
  let files = 0
  for (const t of tree?.body?.tree || []) {
    if (t.type !== 'blob') continue
    files++
    const top = t.path.includes('/') ? t.path.split('/')[0] : '/'
    dirs[top] = dirs[top] || { files: 0, bytes: 0 }
    dirs[top].files++
    dirs[top].bytes += t.size || 0
  }
  const floors = Object.entries(dirs).sort((a, b) => b[1].files - a[1].files).slice(0, 8).map(([name, v]) => ({ name, ...v }))
  const { summary, headings } = readmeSummary(readme)
  out.push({
    name: r.name,
    url: r.html_url,
    homepage: r.homepage || '',
    description: r.description || '',
    topics: r.topics || [],
    language: r.language || 'Other',
    languages: langs?.body || {},
    created: r.created_at.slice(0, 10),
    pushed: r.pushed_at.slice(0, 10),
    stars: r.stargazers_count,
    sizeKb: r.size,
    commits,
    files,
    floors,
    weekly: Array.isArray(act?.body) ? act.body.map(w => w.total) : [],
    recent: (recent?.body || []).map(c => ({ sha: c.sha.slice(0, 7), msg: c.commit.message.split('\n')[0].slice(0, 90), date: c.commit.author.date.slice(0, 10) })),
    readme: { summary, headings },
  })
  console.log(r.name, commits, 'commits', files, 'files', summary ? 'readme' : 'no-readme')
}
fs.writeFileSync(new URL('../src/city/repos.json', import.meta.url), JSON.stringify({ user: USER, fetched: new Date().toISOString().slice(0, 10), repos: out }, null, 1))
