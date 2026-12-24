import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { pages } from '../pages.js'

const read = (name) => readFileSync('public/' + name, 'utf8')
const origin = 'https://ai.tylerpeek.com'
const script = read('analytics.js')

test('every public page has a canonical URL, sitemap entry and page counter', () => {
  assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'))
  assert.match(read('index.html'), /name="google-site-verification" content="[^"]+"/)
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  assert.deepEqual(urls.sort(), pages.map((path) => origin + path).sort())
  for (const path of pages) {
    const html = read(path === '/' ? 'index.html' : path.slice(1))
    assert.ok(html.includes(`rel="canonical" href="${origin + path}"`))
    assert.equal(html.split('src="./analytics.js"').length, 2)
  }
})

function count({ host = origin, embedded = false, ...navigator } = {}) {
  const window = {}
  window.top = embedded ? {} : window
  const pixels = []
  class Image {
    constructor() {
      pixels.push(this)
    }
  }
  runInNewContext(script, {
    location: { origin: host, search: '?world=1234&full' },
    document: { querySelector: () => ({ href: origin + '/tiny-worlds.html' }) },
    navigator,
    window,
    Image,
    URL,
    URLSearchParams,
  })
  return pixels
}

test('count a production load without the referrer or world number', () => {
  const pixels = count()
  assert.equal(pixels.length, 1)
  assert.equal(pixels[0].referrerPolicy, 'no-referrer')
  const url = new URL(pixels[0].src)
  assert.equal(url.origin + url.pathname, 'https://tpeek-ai.goatcounter.com/count')
  assert.deepEqual([...url.searchParams.keys()], ['p', 'rnd'])
  assert.equal(url.searchParams.get('p'), '/tiny-worlds.html')
})

test('skip previews, frames and privacy opt-outs', () => {
  assert.deepEqual(count({ host: 'http://localhost' }), [])
  assert.deepEqual(count({ embedded: true }), [])
  assert.deepEqual(count({ globalPrivacyControl: true }), [])
  assert.deepEqual(count({ doNotTrack: '1' }), [])
})
