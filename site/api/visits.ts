/**
 * Read back logged visits: GET /api/visits?token=ADMIN_TOKEN&n=200
 * Returns the newest batches first. Requires ADMIN_TOKEN plus the Upstash env vars.
 */
export default async function handler(req: any, res: any) {
  const admin = process.env.ADMIN_TOKEN
  if (!admin || req.query.token !== admin) {
    res.status(401).json({ error: 'unauthorised' })
    return
  }
  const url = process.env.UPSTASH_REDIS_REST_URL,
    token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) {
    res.status(501).json({ error: 'storage not configured' })
    return
  }
  const n = Math.min(1000, Math.max(1, parseInt(req.query.n || '200', 10)))
  const r = await fetch(`${url}/lrange/visits/0/${n - 1}`, { headers: { Authorization: `Bearer ${token}` } })
  const j = await r.json()
  res.status(200).json((j.result || []).map((s: string) => JSON.parse(s)))
}
