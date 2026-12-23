import { test, expect } from '@playwright/test'
test('real model generates repeatable worlds and optional continuations', async ({ page }) => {
  await page.goto('/tiny-worlds.html?world=2654435761')
  const story = page.getByRole('status')
  const first = 'Nobody knows who built the city of tiny shells.'
  await expect(story).toHaveText(first)
  await page.getByText('Read on').click()
  const full = first + ' On Sundays the ghosts collect songs in teacups.'
  await expect(story).toHaveText(full)
  await page.reload()
  await expect(story).toHaveText(full)
  await page.getByText('Next world →').click()
  await expect(story).toHaveText(/^[^.]+\.$/)
  await page.goBack()
  await expect(story).toHaveText(full)
  await page.getByText('First line').click()
  await expect(story).toHaveText(first)
})

test('retry after a failed model download', async ({ page }) => {
  await page.route('**/worlds.bin', (route) => route.abort(), { times: 1 })
  await page.goto('/tiny-worlds.html')
  await page.getByText('Retry').click()
  await expect(page.getByText('Read on')).toBeEnabled()
})
