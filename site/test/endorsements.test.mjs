import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes, scryptSync } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

async function start(t) {
  const dir = await mkdtemp(join(tmpdir(), 'studio-test-'))
  const password = randomBytes(24).toString('hex')
  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, 64)
  const server = spawn(process.execPath, [fileURLToPath(new URL('../server/index.mjs', import.meta.url))], {
    env: {
      PORT: '0', HOST: '127.0.0.1', DB_FILE: join(dir, 'test.db'), COOKIE_SECURE: '1',
      TERMINAL_PASSWORD_HASH: ['scrypt', salt.toString('hex'), hash.toString('hex')].join('$'),
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  t.after(async () => {
    if (server.exitCode === null && !server.killed) {
      const stopped = once(server, 'exit')
      server.kill()
      await stopped
    }
    await rm(dir, { recursive: true, force: true })
  })
  const [line] = await once(server.stdout, 'data')
  const port = line.toString().match(/:(\d+)/)[1]
  const request = (url, method = 'GET', cookie = '', body, marker = false) => fetch('http://127.0.0.1:' + port + url, {
    method,
    headers: { 'Content-Type': 'application/json', cookie, ...(marker && { 'X-Requested-With': 'terminal' }) },
    body: JSON.stringify(body),
  })
  return { request, password }
}

const url = '/api/endorsements'
const inbox = '/api/terminal/studio/endorsements'
const fields = { name: 'Test visitor', position: 'Engineer', message: 'A first line.\nA second line.' }
const cookie = response => response.headers.get('set-cookie').split(';')[0]

test('only the author can preview a note until the terminal approves it', { timeout: 15000 }, async t => {
  const { request, password } = await start(t)
  const submitted = await request(url, 'POST', '', { ...fields, approved: true, pending: false })
  assert.equal(submitted.status, 201)
  const note = await submitted.json()
  assert.deepEqual(note, { ...fields, id: note.id, pending: true })
  const author = cookie(submitted)
  assert.match(submitted.headers.get('set-cookie'), /HttpOnly; SameSite=Strict; Path=\/api\/endorsements; Max-Age=\d+; Secure/)
  const own = await request(url, 'GET', author)
  assert.match(own.headers.get('cache-control'), /no-store/)
  assert.deepEqual(await own.json(), [note])
  assert.deepEqual(await (await request(url)).json(), [])
  assert.equal((await (await request('/api/studio')).text()).includes(fields.name), false)

  const other = await request(url, 'POST', '', { ...fields, name: 'Other visitor' })
  const secondNote = await other.json()
  assert.deepEqual(await (await request(url, 'GET', cookie(other))).json(), [secondNote])
  assert.deepEqual(await (await request(url, 'GET', author)).json(), [note])
  const approve = inbox + '/' + note.id + '/approve'
  assert.equal((await request(inbox, 'GET', author)).status, 401)
  assert.equal((await request(approve, 'POST', author, {}, true)).status, 401)
  assert.equal((await request(inbox + '/' + note.id, 'DELETE', author, undefined, true)).status, 401)
  const admin = cookie(await request('/api/login', 'POST', '', { password }))
  const rows = await (await request(inbox, 'GET', admin)).json()
  assert.equal(rows.length, 2)
  assert.equal(rows.some(row => 'author_hash' in row || row.approved !== null), false)
  assert.equal((await request(approve, 'POST', admin)).status, 403)
  assert.equal((await request(approve, 'POST', admin, {}, true)).status, 200)
  const published = { ...note, pending: false }
  assert.deepEqual(await (await request(url)).json(), [published])
  assert.deepEqual(await (await request(url, 'GET', author)).json(), [published])
  assert.equal((await request(inbox + '/' + secondNote.id, 'DELETE', admin, undefined, true)).status, 200)
  assert.deepEqual(await (await request(url, 'GET', cookie(other))).json(), [published])
  assert.equal((await request(inbox + '/' + note.id, 'DELETE', admin, undefined, true)).status, 200)
  assert.deepEqual(await (await request(url)).json(), [])
})

test('invalid or excessive submissions never reach the inbox', { timeout: 15000 }, async t => {
  const { request, password } = await start(t)
  for (const invalid of [{ message: '  ' }, { position: null }, { name: ['Test'] }, { name: 'a'.repeat(81) }, { message: 'x'.repeat(1201) }]) {
    const res = await request(url, 'POST', '', { ...fields, ...invalid })
    assert.equal(res.status, 400)
    assert.equal(res.headers.get('set-cookie'), null)
  }
  assert.equal((await request(url, 'POST', '', fields)).status, 429)
  const admin = cookie(await request('/api/login', 'POST', '', { password }))
  assert.deepEqual(await (await request(inbox, 'GET', admin)).json(), [])
})
