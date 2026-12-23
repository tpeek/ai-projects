import { test, expect } from '@playwright/test'
import { pages } from '../pages.js'
for (const path of pages) {
  test(path + ' resources, metadata and internal links', async ({ page, baseURL }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    page.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure()?.errorText))
    await page.goto(path)
    await expect(page).toHaveTitle(/\S/)
    await expect(page.locator('html')).toHaveAttribute('lang', /\S/)
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /\S/)
    await expect(page.locator('meta[name=viewport]')).toHaveAttribute(
      'content',
      /width=device-width/,
    )
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const links = await page.locator('a[href]').evaluateAll((nodes) => nodes.map((n) => n.href))
    for (const link of new Set(links)) {
      const url = new URL(link)
      if (url.origin !== baseURL) continue
      const response = await page.request.get(link)
      expect.soft(response.ok(), link).toBe(true)
      if (url.hash && response.headers()['content-type']?.includes('text/html')) {
        const html = await response.text()
        expect
          .soft(
            await page.evaluate(
              ([body, id]) =>
                !!new DOMParser().parseFromString(body, 'text/html').getElementById(id),
              [html, decodeURIComponent(url.hash.slice(1))],
            ),
            link,
          )
          .toBe(true)
      }
    }
    expect(errors).toEqual([])
  })
  test(path + ' first keyboard target', async ({ page, browserName }) => {
    await page.goto(path)
    if (
      !(await page
        .locator(
          'a[href]:visible,button:enabled:visible,summary:visible,input:enabled:visible,[tabindex="0"]:visible',
        )
        .count())
    )
      return
    await page.keyboard.press(
      browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab',
    )
    const target = page.locator(':focus-visible')
    await expect(target).toBeInViewport()
    expect(
      await target.evaluate((el) => {
        const s = getComputedStyle(el)
        return (
          (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'
        )
      }),
    ).toBe(true)
  })
}
