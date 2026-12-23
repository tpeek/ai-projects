import { test, expect } from '@playwright/test'
test('real model generates repeatable worlds and optional continuations', async ({ page }) => {
  await page.goto('/tiny-worlds.html?world=2654435761')
  const story = page.getByRole('status')
  const first = 'Evening in Silt is a blue bruise the size of a peninsula.'
  await expect(story).toHaveText(first)
  await page.getByText('Read on').click()
  const full = first + ' By morning it has turned yellow.'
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
  await page.route('**/fables.bin', (route) => route.abort(), { times: 1 })
  await page.goto('/tiny-worlds.html')
  await page.getByText('Retry').click()
  await expect(page.getByText('Read on')).toBeEnabled()
})

test('lookup, validation, old links and browser history use Fables', async ({ page }) => {
  const downloads = []
  page.on('request', (r) => {
    if (r.url().endsWith('.bin')) downloads.push(new URL(r.url()).pathname)
  })
  await page.goto('/tiny-worlds.html?model=worlds&world=1')
  const input = page.getByLabel('World', { exact: true })
  const story = page.getByRole('status')
  await expect(input).toHaveValue('0000000001')
  await expect(page).toHaveURL(/html[?]world=1$/)
  await expect(page.getByText('Read on')).toBeEnabled()
  const original = await story.textContent()
  for (const value of ['0', '4294967296', '2.5', 'abc', '']) {
    await input.fill(value)
    await input.press('Enter')
    await expect(page.getByRole('alert')).toContainText('whole number')
    await expect(story).toHaveText(original)
  }
  await input.fill('4294967295')
  await input.press('Enter')
  await expect(page).toHaveURL(/world=4294967295$/)
  await input.fill('2654435761')
  await page.getByRole('button', { name: 'Go' }).click()
  await expect(story).toHaveText('Evening in Silt is a blue bruise the size of a peninsula.')
  await page.goBack()
  await expect(input).toHaveValue('4294967295')
  await page.goBack()
  await expect(input).toHaveValue('0000000001')
  await expect(story).toHaveText(original)
  await input.fill('42')
  await input.press('Enter')
  await expect(input).toHaveValue('0000000042')
  await input.press('Enter')
  await expect(page).toHaveURL(/world=42$/)
  expect(downloads).toEqual(['/fables.bin'])
})

for (const width of [320, 1280]) {
  test('story length keeps controls in place at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/tiny-worlds.html?model=almanac&world=2654435761')
    const more = page.locator('#more')
    const next = page.locator('#next')
    const story = page.getByRole('status')
    await expect(more).toBeEnabled()
    const positions = () =>
      page.locator('.actions button').evaluateAll((buttons) =>
        buttons.map((button) => {
          const { x, y } = button.getBoundingClientRect()
          return [x, y]
        }),
      )
    const initial = await positions()
    const first = await story.boundingBox()
    await more.click()
    expect((await story.boundingBox()).height).toBeGreaterThan(first.height)
    expect(await positions()).toEqual(initial)
    await next.click()
    await expect(more).toHaveText('Read on')
    expect(await positions()).toEqual(initial)
  })
}
