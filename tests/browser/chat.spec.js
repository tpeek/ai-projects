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
  await expect(picker).toHaveValue('falcon')
  await expect(page.getByRole('main')).toContainText(
    'is built using artificial intelligence technology from the Technology Innovation Institute',
  )
  for (const n of [1, 3]) {
    await input.fill('Hello')
    await input.press('Enter')
    await expect(page.getByRole('log')).toContainText('falcon Messages ' + n)
  }
  await expect(picker.locator('option')).toHaveCount(4)
  for (const model of ['smol', 'smol360', 'supra', 'falcon']) {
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

test('only Supra uses a repetition penalty and trims long chats', async ({ page }) => {
  const source = await readFile('public/model.js', 'utf8')
  const library = /import \{[^}]*\} from 'https:[^']*'/
  expect(source).toMatch(library)
  // Replace the remote library with a stub that replies with the generation settings.
  const stub = `const env = { backends: { onnx: { wasm: {} } } }
class TextStreamer { constructor(tokenizer, options) { this.write = options.callback_function } }
const pipeline = async () => Object.assign(
  async (messages, options) => options.streamer.write(messages.length + ' messages, penalty ' + options.repetition_penalty),
  {
    tokenizer: {
      // Like the library, return a plain list only when return_dict is false.
      apply_chat_template: (messages, options) => {
        const input_ids = Array(messages.length * 300)
        return options.return_dict === false ? input_ids : { input_ids }
      },
    },
  },
)`
  await page.route('**/model.js', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: source.replace(library, () => stub) }),
  )
  await page.goto('/tiny-chat.html')
  let count = 0
  // Three messages count as 900 tokens, over the 896 limit, so Supra drops the oldest exchange.
  for (const [model, reply] of [
    ['supra', '1 messages, penalty 1.1'],
    ['supra', '1 messages, penalty 1.1'],
    ['falcon', '5 messages, penalty 1'],
    ['smol', '5 messages, penalty 1'],
  ]) {
    await page.getByRole('combobox').selectOption(model)
    await page.getByRole('textbox').fill('Hello')
    await page.getByRole('textbox').press('Enter')
    await expect(page.locator('.assistant')).toHaveCount(++count)
    await expect(page.locator('.assistant').last()).toHaveText(reply)
    await expect(page.locator('#status')).toHaveText('Reply complete.')
  }
})
