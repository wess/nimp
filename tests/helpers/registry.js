import { createHash } from 'node:crypto'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { engine } from '../../src/node/runtime.js'
import { manifest } from './index.js'

export async function registry(t, root) {
  const packages = new Map()
  const files = new Map()
  const published = new Map()
  const requests = []
  const server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    requests.push([request.method, path])
    if ((request.method === 'PUT' || path === '/-/whoami') &&
        request.headers.authorization !== 'Bearer nimp-fixture-token') {
      return json(response, { error: 'authentication required' }, 401)
    }
    if (request.method === 'PUT') {
      const chunks = []
      for await (const chunk of request) chunks.push(chunk)
      published.set(path.slice(1), JSON.parse(Buffer.concat(chunks)))
      return json(response, { ok: true }, 201)
    }
    if (path === '/-/ping') return json(response, {})
    if (path === '/-/whoami') return json(response, { username: 'nimp-fixture' })
    if (files.has(path)) {
      response.setHeader('Content-Type', 'application/octet-stream')
      return response.end(files.get(path))
    }

    if (packages.has(path.slice(1))) return json(response, packages.get(path.slice(1)))
    return json(response, { error: 'not found' }, 404)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const url = `http://127.0.0.1:${server.address().port}/`

  async function add(pkg, contents = {}) {
    const { name, version } = pkg
    const temp = await mkdtemp(join(root, 'tar'))
    const source = join(temp, 'package')
    await manifest(source, pkg)
    for (const [file, text] of Object.entries(contents)) {
      await writeFile(join(source, file), text, { mode: 0o755 })
    }
    const archive = join(temp, 'package.tgz')
    await engine('tar').c({ cwd: temp, gzip: true, file: archive }, ['package'])
    const bytes = await readFile(archive)
    const path = '/' + name + '/-/' + name.split('/').at(-1) + '-' + version + '.tgz'
    files.set(path, bytes)
    const digest = createHash('sha512').update(bytes).digest('base64')
    const packument = packages.get(name) ?? { name, 'dist-tags': {}, versions: {} }
    packument['dist-tags'].latest = version
    packument.versions[version] = { ...pkg, dist: { tarball: url + path.slice(1), integrity: 'sha512-' + digest } }
    packages.set(name, packument)
  }

  return { url, requests, published, add }
}

function json(response, body, status = 200) {
  response.writeHead(status, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(body))
}
