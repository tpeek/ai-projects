// Pass a directory containing width-named training runs and an optional "single" run.
import { readFileSync, existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { join } from 'node:path'
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.route('http://localhost/**', (r) =>
    r.fulfill(
      r.request().url().endsWith('.js')
        ? { path: 'public/worlds.js', contentType: 'text/javascript' }
        : { body: '<!doctype html>', contentType: 'text/html' },
    ),
  )
  await page.goto('http://localhost/')
  for (const name of ['56', '76', '96', '112', '140', 'single']) {
    const path = join(process.argv[2], name)
    if (!existsSync(join(path, 'worlds.bin'))) continue
    const data = readFileSync(join(path, 'worlds.bin'))
    const dictionary = readFileSync(join(path, 'worlds.json'))
    const single = name === 'single'
    console.log(
      name,
      data.length + dictionary.length,
      await page.evaluate(
        async ({ encoded, vocab, width, single }) => {
          const { makeGenerator } = await import('/worlds.js')
          const weights = new Float32Array(
            Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)).buffer,
          )
          const generate = makeGenerator(weights, vocab, width, single ? 24 : 40)
          const result = []
          for (const n of single ? [1] : [1, 2]) {
            for (let i = 1; i <= 10; i++) generate(i, n)
            const times = [],
              texts = []
            for (let i = 1; i <= 100; i++) {
              const start = performance.now()
              const text = generate((i * 2654435761) >>> 0, n)
              times.push(performance.now() - start)
              texts.push(text)
            }
            result.push({
              sentences: n,
              median: times.sort((a, b) => a - b)[50],
              unique: new Set(texts).size,
              complete: texts.filter((t) => t.endsWith('.') && t.split('.').length === n + 1)
                .length,
              sample: texts.slice(0, 2),
            })
          }
          return result
        },
        {
          encoded: data.toString('base64'),
          vocab: JSON.parse(dictionary),
          width: single ? 56 : Number(name),
          single,
        },
      ),
    )
  }
} finally {
  await browser.close()
}
