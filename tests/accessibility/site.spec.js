import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { pages } from '../pages.js'
for (const path of pages) {
  for (const colorScheme of ['light', 'dark']) {
    test(path + ' ' + colorScheme, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.goto(path)
      const scan = async (state) => {
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()
        await info.attach(state, { body: JSON.stringify(results), contentType: 'application/json' })
        expect.soft(results.violations).toEqual([])
        expect
          .soft(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
          .toBe(true)
      }
      await scan('initial')
      if (path.includes('singularity')) {
        await expect(page.getByRole('button', { name: 'Play' })).toBeVisible()
        await page.getByRole('slider').press('End')
        await scan('end of performance')
      }
      if (path.includes('tiny-worlds')) {
        await page.getByText('Read on').click()
        await scan('two sentences')
        await page.fill('#number', '0')
        await page.getByText('Go', { exact: true }).click()
        await scan('invalid world')
      }
      if (path.includes('tiny-chat')) {
        await page.route('**/model.js', (r) =>
          r.fulfill({
            contentType: 'text/javascript',
            body: 'self.onmessage=()=>self.postMessage({failed:true})',
          }),
        )
        await page.selectOption('select', 'smol')
        await scan('larger model')
        await page.fill('input', 'hello')
        await page.click('button[type=submit]')
        await expect(page.getByRole('status')).toContainText('Couldn’t')
        await scan('load error')
      }
      if (path === '/') {
        await page.getByRole('button', { name: 'Dark mode' }).click()
        await page.getByRole('searchbox').fill('no matches')
        await scan('empty grid after toggling dark mode')
      }
      for (const item of await page.locator('details > summary:visible').all()) {
        await item.click()
        await scan('toggled')
        await item.click()
      }
    })
  }
  test(path + ' text scaling and forced colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.goto(path)
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    await expect(page.locator('main')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
