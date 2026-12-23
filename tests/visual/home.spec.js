import { test, expect } from '@playwright/test'
test('home page', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveScreenshot('home.png', { fullPage: true, animations: 'disabled' })
})
