import { test, expect } from '@playwright/test'

test('latest singularity edition plays and archived edition remains available', async ({
  page,
}) => {
  await page.goto('/singularity.html')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(
    'The Beads That Became a Universe',
  )
  await expect(page.locator('a[data-art="fold"]')).toHaveAttribute('aria-current', 'page')
  await page.getByRole('slider').fill('38')
  await expect(page.getByRole('button')).toHaveText('Replay')
  await expect(page.locator('#caption')).toHaveText('One line became a machine of life.')

  await page.goto('/singularity.html?day=2026-12-27')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Between Two Ticks')
  await expect(page.locator('a[data-art="second"]')).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('slider')).toHaveAttribute('max', '32')
})

test('reduced motion exposes a readable paused performance', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/singularity.html?day=2026-12-28')
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible()
  await expect(page.locator('#description')).toContainText('One hundred ordinary beads')
  await expect(page.getByRole('slider')).toHaveValue('0')
})
