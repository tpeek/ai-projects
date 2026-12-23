import test from 'node:test'
import assert from 'node:assert/strict'
import { server } from '../../tools/serve.js'

test('serve the site and keep repository files private', async (t) => {
  server.listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => server.close())
  const get = (path) => fetch('http://127.0.0.1:' + server.address().port + path)
  assert.equal((await get('/')).status, 200)
  for (const path of ['/.git/config', '/package.json', '/tools/serve.js', '/..%2ftools/serve.js']) {
    assert.equal((await get(path)).status, 404)
  }
})

import { mkdtemp, writeFile, symlink, rm, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeServer } from '../../tools/serve.js'

test('serve binary assets and directory indexes while confining requests to public', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'static-'))
  const root = join(dir, 'public')
  await mkdir(root)
  const app = makeServer(root)
  t.after(async () => {
    app.close()
    await rm(dir, { recursive: true, force: true })
  })
  await writeFile(join(dir, 'outside.js'), 'private')
  await symlink(join(dir, 'outside.js'), join(root, 'outside.js'))
  await writeFile(join(root, 'icon.2 x.png'), Buffer.from([0, 255]))
  await mkdir(join(root, 'about'))
  await symlink(join(root, 'about'), join(root, 'linked'), 'dir')
  await writeFile(join(root, 'about/index.html'), 'About')
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
  const get = (path, method = 'GET') =>
    fetch('http://127.0.0.1:' + app.address().port + path, { method })
  const img = await get('/icon.2%20x.png?v=1')
  assert.equal(img.headers.get('content-type'), 'image/png')
  assert.deepEqual([...new Uint8Array(await img.arrayBuffer())], [0, 255])
  assert.equal((await get('/outside.js')).status, 404)
  assert.equal((await get('/linked/')).status, 404)
  assert.equal((await get('/about/', 'POST')).status, 405)
  assert.equal(await (await get('/about/')).text(), 'About')
  assert.match(
    (await get('/about/', 'HEAD')).headers.get('content-security-policy'),
    /default-src 'self'/,
  )
})
