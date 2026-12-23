// Measure Fables and both candidates sequentially under the same Chromium session.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const folder = 'tools/worlds/fables2/'
  await page.route('http://localhost/**', (route) => {
    const name = new URL(route.request().url()).pathname
    if (name === '/') return route.fulfill({ body: '<!doctype html>', contentType: 'text/html' })
    const file = name === '/worlds.js' ? 'public/worlds.js' : 'public/fables2/unpack.js'
    return route.fulfill({ path: file, contentType: 'text/javascript' })
  })
  await page.goto('http://localhost/')
  for (const width of [72, 80, 112]) {
    const binary = readFileSync(
      width === 72
        ? 'tools/worlds/archive/fables.bin'
        : (width === 80 ? 'public/fables2/' : folder + 'models/') + width + '-9420.bin',
    )
    const vocab = readFileSync(
      width === 72 ? 'tools/worlds/archive/fables.json' : 'public/fables2/vocab.json',
    )
    const stats = await page.evaluate(
      async ({ width, vocab, encoded }) => {
        const { makeGenerator } = await import('/worlds.js')
        const { unpack } = await import('/unpack.js')
        const buffer = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)).buffer
        const generate = makeGenerator(
          width === 72 ? new Float32Array(buffer) : unpack(buffer, width),
          vocab,
          width,
        )
        const samples = []
        for (let i = 1; i <= 110; i++) {
          const start = performance.now()
          const story = generate(Math.imul(i, 2654435761) >>> 0)
          if (!story) throw new Error('Empty sample')
          if (i > 10) samples.push(performance.now() - start)
        }
        samples.sort((a, b) => a - b)
        return { median: samples[50].toFixed(1), p95: samples[94].toFixed(1) }
      },
      { width, vocab: JSON.parse(vocab), encoded: binary.toString('base64') },
    )
    console.log(width, binary.length + vocab.length, stats)
  }
} finally {
  await browser.close()
}
