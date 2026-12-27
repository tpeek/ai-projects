import { readFile } from 'node:fs/promises'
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
  await expect(picker).toHaveValue('supra')
  for (const n of [1, 3]) {
    await input.fill('Hello')
    await input.press('Enter')
    await expect(page.getByRole('log')).toContainText('supra Messages ' + n)
  }
  await expect(picker.locator('option')).toHaveCount(4)
  for (const model of ['smol', 'smol360', 'qwen', 'supra']) {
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

test('only Supra uses a repetition penalty', async ({ page }) => {
  const source = await readFile('public/model.js', 'utf8')
  const library = /import \{[^}]*\} from 'https:[^']*'/
  expect(source).toMatch(library)
  // Replace the remote library with a stub that replies with the generation settings.
  const stub = `const env = { backends: { onnx: { wasm: {} } } }
class TextStreamer { constructor(tokenizer, options) { this.write = options.callback_function } }
const pipeline = async () => Object.assign(
  async (messages, options) => options.streamer.write('Penalty ' + options.repetition_penalty),
  { tokenizer: { apply_chat_template: () => [] } },
)`
  await page.route('**/model.js', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: source.replace(library, () => stub) }),
  )
  await page.goto('/tiny-chat.html')
  for (const [model, penalty] of [
    ['supra', '1.1'],
    ['smol', '1'],
  ]) {
    await page.getByRole('combobox').selectOption(model)
    await page.getByRole('textbox').fill('Hello')
    await page.getByRole('textbox').press('Enter')
    await expect(page.locator('.assistant').last()).toHaveText('Penalty ' + penalty)
    await expect(page.locator('#status')).toHaveText('Reply complete.')
  }
})
