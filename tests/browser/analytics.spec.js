import { test, expect } from '@playwright/test'
import { pages } from '../pages.js'

test('send only one canonical path per page load, without a referrer', async ({
  page,
  request,
}) => {
  // Exercise the production hostname using local files. Never send test traffic to GoatCounter.
  const site = 'https://ai.tylerpeek.com'
  const views = []
  await page.route('**/*', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin === site) {
      return route.fulfill({ response: await request.get(url.pathname) })
    }
    views.push(req)
    await route.fulfill({ status: 204 })
  })
  for (const path of pages) {
    const world = path === '/tiny-worlds.html'
    await page.goto(site + path + (world ? '?world=3773174385&full' : ''))
    if (world) {
      await page.click('#next')
      await page.click('#more')
    }
  }
  expect(views).toHaveLength(pages.length)
  for (const [i, req] of views.entries()) {
    const url = new URL(req.url())
    expect(url.origin + url.pathname).toBe('https://tpeek-ai.goatcounter.com/count')
    expect([...url.searchParams.keys()]).toEqual(['p', 'rnd'])
    expect(url.searchParams.get('p')).toBe(pages[i])
    expect(await req.headerValue('referer')).toBeNull()
  }
})
