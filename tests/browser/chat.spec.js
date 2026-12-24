import { test, expect } from '@playwright/test'
test('local chat, follow-up, stop and reset', async ({ page }) => {
  await page.route('**/model.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `self.onmessage=({data:{model,messages:data}})=>{
if(data.at(-1).content==='wait')return
self.postMessage({text:model+' Messages '+data.length})
self.postMessage({done:true})
}`,
    }),
  )
  await page.goto('/tiny-chat.html')
  const input = page.getByRole('textbox')
  const picker = page.getByRole('combobox')
  await expect(picker).toHaveValue('veyra')
  for (const n of [1, 3]) {
    await input.fill('Hello')
    await input.press('Enter')
    await expect(page.getByRole('log')).toContainText('veyra Messages ' + n)
  }
  await expect(picker.locator('option')).toHaveCount(5)
  for (const model of ['supra', 'smol', 'smol360', 'qwen', 'veyra']) {
    const previous = await page.locator('#hint').textContent()
    await picker.selectOption(model)
    await expect(page.locator('#hint')).not.toHaveText(previous)
    await expect(page.locator('#status')).toHaveText('Model changed. Your conversation continues.')
    await input.fill('Again')
    await input.press('Enter')
    await expect(page.locator('.assistant').last()).toHaveText(model + ' Messages 5')
  }
  await input.fill('wait')
  await input.press('Enter')
  await expect(picker).toBeDisabled()
  await page.getByText('Stop').click()
  await expect(input).toHaveValue('wait')
  await page.getByText('New chat').click()
  await expect(page.getByRole('log')).toBeEmpty()
})
