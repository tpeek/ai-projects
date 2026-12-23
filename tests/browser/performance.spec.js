import { test, expect } from '@playwright/test'
import { pages } from '../pages.js'
const budgets = { requests: 30, bytes: 1024 * 1024, scriptBytes: 200 * 1024 }
for (const path of pages)
  test(path + ' initial load budget', async ({ page, browserName }, info) => {
    test.skip(browserName !== 'chromium', 'Measure once in Chromium')
    await page.coverage.startJSCoverage()
    const responses = []
    page.on('response', (r) => responses.push(r))
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const scripts = await page.coverage.stopJSCoverage()
    const coverage = scripts
      .filter((s) => s.url.startsWith(new URL(page.url()).origin + '/'))
      .map(({ url, source, functions }) => ({
        url,
        characters: source?.length,
        functions: functions.map((f) => ({
          name: f.functionName,
          executed: f.ranges[0].count > 0,
        })),
      }))
    await info.attach('Initial JavaScript coverage', {
      body: JSON.stringify(coverage),
      contentType: 'application/json',
    })
    const totals = { requests: responses.length, bytes: 0, scriptBytes: 0 }
    for (const r of responses) {
      if (r.status() >= 300 && r.status() < 400) continue
      const size = (await r.body()).length
      totals.bytes += size
      if (r.request().resourceType() === 'script') totals.scriptBytes += size
    }
    await info.attach('initial load', {
      body: JSON.stringify({ path, totals, budgets }),
      contentType: 'application/json',
    })
    for (const key of Object.keys(budgets))
      expect.soft(totals[key], key).toBeLessThanOrEqual(budgets[key])
  })
