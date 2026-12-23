import { test, expect } from '@playwright/test'
test('local chat, follow-up, stop and reset', async ({ page }) => {
  await page.route('**/model.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `self.onmessage=({data})=>{
if(data.at(-1).content==='wait')return
self.postMessage({text:'Messages '+data.length})
self.postMessage({done:true})
}`,
    }),
  )
  await page.goto('/tiny-chat.html')
  const input = page.getByRole('textbox')
  for (const n of [1, 3]) {
    await input.fill('Hello')
    await input.press('Enter')
    await expect(page.getByRole('log')).toContainText('Messages ' + n)
  }
  await input.fill('wait')
  await input.press('Enter')
  await page.getByText('Stop').click()
  await expect(input).toHaveValue('wait')
  await page.getByText('New chat').click()
  await expect(page.getByRole('log')).toBeEmpty()
})
