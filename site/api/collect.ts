/**
 * Vercel serverless function: receives batched visit events from the site.
 * Stores each batch in Upstash Redis (list "visits") when UPSTASH_REDIS_REST_URL and
 * UPSTASH_REDIS_REST_TOKEN are set; otherwise it only logs to the function console.
 * Enable on the client with VITE_COLLECT_URL=/api/collect.
 */
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).end()
    return
  }
  let body: any = req.body
  try {
    if (typeof body === 'string') body = JSON.parse(body)
  } catch {
    res.status(400).end()
    return
  }
  if (!body || !Array.isArray(body.events) || body.events.length > 200) {
    res.status(400).end()
    return
  }
  const rec = {
    at: new Date().toISOString(),
    visitorId: String(body.visitorId || '').slice(0, 64),
    sessionId: String(body.sessionId || '').slice(0, 64),
    visitor: body.visitor ? { name: String(body.visitor.name || '').slice(0, 40), org: body.visitor.org ? String(body.visitor.org).slice(0, 60) : null, no: String(body.visitor.no || '') } : null,
    country: req.headers['x-vercel-ip-country'] || null,
    city: req.headers['x-vercel-ip-city'] ? decodeURIComponent(req.headers['x-vercel-ip-city']) : null,
    events: body.events,
  }
  const url = process.env.UPSTASH_REDIS_REST_URL,
    token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (url && token) {
    await fetch(`${url}/lpush/visits`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(rec) }).catch(() => null)
  } else console.log(JSON.stringify(rec))
  res.status(204).end()
}
