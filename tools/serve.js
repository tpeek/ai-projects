import { createServer } from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { headers } from './headers.js'

const types = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  mjs: 'text/javascript',
  json: 'application/json',
  webmanifest: 'application/manifest+json',
  txt: 'text/plain',
  xml: 'application/xml',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  ico: 'image/x-icon',
  woff: 'font/woff',
  woff2: 'font/woff2',
  ttf: 'font/ttf',
  otf: 'font/otf',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  bin: 'application/octet-stream',
  wasm: 'application/wasm',
}

export function makeServer(root = fileURLToPath(new URL('../public/', import.meta.url))) {
  return createServer(async (req, res) => {
    if (!['GET', 'HEAD'].includes(req.method))
      return res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    try {
      const path = decodeURIComponent(req.url.split('?')[0])
      const parts = path.slice(1).split('/')
      if (parts.at(-1) === '') parts[parts.length - 1] = 'index.html'
      const ext = extname(parts.at(-1)).slice(1).toLowerCase()
      if (
        !path.startsWith('/') ||
        parts.some((p) => !p || p.startsWith('.') || /[\\\0]/.test(p)) ||
        !Object.hasOwn(types, ext)
      )
        throw Error()
      // Only follow names returned by the filesystem. Reject links at every level.
      let file = root
      for (const [i, part] of parts.entries()) {
        const entries = await readdir(file, { withFileTypes: true })
        const entry = entries.find((candidate) => candidate.name === part)
        if (!entry || !(i === parts.length - 1 ? entry.isFile() : entry.isDirectory()))
          throw Error()
        file = join(file, entry.name)
      }
      const data = await readFile(file)
      const type = types[ext]
      res
        .writeHead(200, {
          ...headers,
          'Content-Length': data.length,
          'Content-Type': type + (type.startsWith('text/') ? '; charset=utf-8' : ''),
        })
        .end(data)
    } catch {
      res.writeHead(404).end()
    }
  })
}
export const server = makeServer(process.env.PREVIEW_ROOT)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 48312)
  server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
}
