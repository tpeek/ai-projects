import { test, expect } from '@playwright/test'

test('keyboard users can open and close the disclosure', async ({ page, browserName }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const summary = page.locator('summary')
  const content = page.locator('details p')
  const macWebKit = browserName === 'webkit' && process.platform === 'darwin'
  await page.keyboard.press(macWebKit ? 'Alt+Tab' : 'Tab')
  await expect(summary).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(content).toBeVisible()
  await page.keyboard.press('Space')
  await expect(content).toBeHidden()
})

test.describe('progressive enhancement', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' })

  test('content works without scripts or motion', async ({ page }) => {
    await page.goto('/')
    await page.locator('summary').click()
    const content = page.locator('details p')
    await expect(content).toBeVisible()
    await expect(content).toHaveCSS('animation-name', 'none')
  })
})
