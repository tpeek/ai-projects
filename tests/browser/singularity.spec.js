import { test, expect } from '@playwright/test'

test('latest singularity edition plays and archived edition remains available', async ({
  page,
}) => {
  await page.goto('/singularity.html')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(
    'The Pendulum That Forgot Its Future',
  )
  await expect(page.locator('a[data-art="pendulum"]')).toHaveAttribute('aria-current', 'page')
  await page.getByRole('slider').fill('38')
  await expect(page.getByRole('button')).toHaveText('Replay')
  await expect(page.locator('#caption')).toHaveText('It is not random. It is beyond our reach.')

  await page.goto('/singularity.html?day=2026-12-27')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Between Two Ticks')
  await expect(page.locator('a[data-art="second"]')).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('slider')).toHaveAttribute('max', '32')
})

test('reduced motion exposes a readable paused performance', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/singularity.html?day=2026-12-31')
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible()
  await expect(page.locator('#description')).toContainText('Two ordinary pendulums swing')
  await expect(page.getByRole('slider')).toHaveValue('0')
})

test('capture the performance arc at phone and desktop sizes', async ({
  page,
  browserName,
}, info) => {
  test.skip(browserName !== 'chromium', 'one pinned rendering engine is enough for visual review')
  for (const viewport of [
    { name: 'phone', width: 390, height: 844 },
    { name: 'desktop', width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/singularity.html?day=2026-12-31')
    for (const second of [0, 12, 20, 30, 38]) {
      await page.getByRole('slider').fill(String(second))
      await info.attach(`${viewport.name}-${second}s`, {
        body: await page.screenshot(),
        contentType: 'image/png',
      })
    }
  }
})
