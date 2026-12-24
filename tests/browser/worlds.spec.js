import { test, expect } from '@playwright/test'
test('real model generates repeatable worlds and optional continuations', async ({ page }) => {
  await page.goto('/tiny-worlds.html?world=2654435761')
  const story = page.getByRole('status')
  const first = 'Each Monday the barbers compete to carry water in a net.'
  await expect(story).toHaveText(first)
  await page.getByText('Read on').click()
  const full = first + ' The record stands at zero.'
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
  await page.route('**/fables2/80-9420.bin', (route) => route.abort(), { times: 1 })
  await page.goto('/tiny-worlds.html')
  await page.getByText('Retry').click()
  await expect(page.getByText('Read on')).toBeEnabled()
})

test('lookup, validation, old links and browser history use Fables 2 Small', async ({ page }) => {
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
  await expect(story).toHaveText('Each Monday the barbers compete to carry water in a net.')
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
  expect(downloads).toEqual(['/fables2/80-9420.bin'])
})

for (const width of [320, 1280]) {
  test('story length keeps controls in place at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/tiny-worlds.html?world=2235381253')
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

test('random visits skip prior premises and hidden endings, direct visits still work', async ({
  page,
}) => {
  await page.goto('/tiny-worlds.html?world=2197316426')
  const story = page.getByRole('status')
  await expect(story).toHaveText('My granddaughter in Lumen keeps a sunrise under the butter dish.')
  await page.reload()
  await expect(page.locator('#next')).toBeEnabled()
  await page.evaluate(() => {
    // Same seed, same premise with other names, same ending with another premise, fresh.
    const queue = [2197316426, 1592270566, 2522227326, 2654435761]
    crypto.getRandomValues = (target) => {
      target[0] = queue.shift()
      return target
    }
  })
  await page.locator('#next').click()
  await expect(page).toHaveURL(/world=2654435761$/)
  await page.locator('#number').fill('2522227326')
  await page.locator('#number').press('Enter')
  await page.locator('#more').click()
  await expect(story).toHaveText(
    'My granddaughter in Gull keeps a tide pool in the kettle. It came with the house.',
  )
})

test('last 100 worlds expire in order even without storage', async ({ page }) => {
  await page.goto('/tiny-worlds.html?world=1')
  await expect(page.locator('#more')).toBeEnabled()
  const result = await page.evaluate(async () => {
    const { makeHistory } = await import('/recent.js')
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('no storage')
      },
    })
    const recent = makeHistory('tree pine|birch\nmetal iron|brass')
    const story = (n) => 'Opening ' + n + '. Ending ' + n + '.'
    recent.remember(1, 'Every pine has a bell of iron. Ring twice for autumn.')
    for (let i = 2; i <= 100; i++) recent.remember(i, story(i))
    const draw = () =>
      recent.choose(
        () => 'Every birch has a bell of brass. A new ending.',
        () => 101,
      )
    const blocked = draw()
    recent.remember(101, story(101))
    return [
      blocked,
      recent.choose(
        () => 'Every birch has a bell of brass. A new ending.',
        () => 102,
      )?.seed,
    ]
  })
  expect(result).toEqual([null, 102])
})
