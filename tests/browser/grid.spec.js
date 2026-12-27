import { test, expect } from '@playwright/test'

test('the coffee link points to Tyler’s Ko-fi page', async ({ page }) => {
  await page.goto('/')
  const coffee = page.getByRole('link', { name: 'Buy me a coffee' })
  await expect(coffee).toBeVisible()
  await expect(coffee).toHaveAttribute('href', 'https://ko-fi.com/tpeek')
})

test('filter cards by title or description, then clear the search', async ({ page }) => {
  await page.goto('/')
  const input = page.getByRole('searchbox')
  const cards = page.locator('.gallery a:visible')
  await input.fill('  TINY CHAT  ')
  await expect(cards).toHaveCount(1)
  await expect(cards).toContainText('Tiny Chat')
  await input.fill('language models')
  await expect(cards).toHaveCount(1)
  await expect(page.getByRole('status')).toHaveText('1 project')
  await input.fill('no such project')
  await expect(cards).toHaveCount(0)
  await expect(page.getByRole('status')).toContainText('No projects found')
  await input.clear()
  await expect(cards).toHaveCount(3)
})

test('theme follows the system and remembers a manual override', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const toggle = page.getByRole('button', { name: 'Dark mode' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await toggle.press('Space')
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await toggle.click()
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
})

test('open AI Pulse and compare the two rankings', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox').fill('pulse')
  await page.getByRole('link', { name: /AI Pulse/ }).click()
  await expect(page.locator('ol li')).toHaveCount(5)
  await expect(page.locator('.clock a')).toHaveAttribute('href', 'https://www.singularityclock.ai/')
  await page.locator('summary').click()
  await expect(page.locator('details p')).toBeVisible()
})
