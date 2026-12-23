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
  await page.route('**/almanac.bin', (route) => route.abort(), { times: 1 })
  await page.goto('/tiny-worlds.html')
  await page.getByText('Retry').click()
  await expect(page.getByText('Read on')).toBeEnabled()
})

test('switch models without losing the landscape, story length or permalink', async ({ page }) => {
  const downloads = []
  page.on('request', (request) => {
    if (request.url().endsWith('.bin')) downloads.push(new URL(request.url()).pathname)
  })
  await page.goto('/tiny-worlds.html?model=almanac&world=2654435761&full=1')
  const picker = page.getByLabel('Model')
  const story = page.getByRole('status')
  const text =
    'Every Saturday the bathhouse walks down to the pier. It always comes home with wet feet.'
  await expect(story).toHaveText(text)
  expect(downloads).toEqual(['/almanac.bin'])
  const image = () => page.locator('canvas').evaluate((c) => c.toDataURL())
  const scene = await image()
  await picker.selectOption('worlds')
  await expect(story).toHaveText(
    'Nobody knows who built the city of tiny shells. On Sundays the ghosts collect songs in teacups.',
  )
  expect(await image()).toBe(scene)
  await picker.selectOption('almanac')
  await expect(story).toHaveText(text)
  expect(downloads).toEqual(['/almanac.bin', '/worlds.bin'])
  await page.reload()
  await expect(story).toHaveText(text)
  await page.getByText('Next world →').click()
  await expect(picker).toHaveValue('almanac')
  await expect(page.getByText('Read on')).toBeEnabled()
})
