import {
  pipeline,
  env,
  TextStreamer,
} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/dist/transformers.min.js'
env.allowLocalModels = false
env.backends.onnx.wasm.numThreads = 1
const models = {
  veyra: ['veyra-ai/Veyra-30M-Instruct', 'b61422c892214ad7e1627dcb3b30ec7b49cc2192'],
  supra: ['av-codes/Supra-50M-Instruct-ONNX', '128c407cb55459c790d9c0b6787cf3df7f1ebfd9'],
  smol: ['HuggingFaceTB/SmolLM2-135M-Instruct', '12fd25f77366fa6b3b4b768ec3050bf629380bac'],
  smol360: ['HuggingFaceTB/SmolLM2-360M-Instruct', 'a10cc1512eabd3dde888204e902eca88bddb4951'],
  qwen: ['onnx-community/Qwen2.5-0.5B-Instruct-ONNX', 'aaabb83c90b732de9a0b4408002d099d92969cd1'],
}

let generate
self.onmessage = async ({ data: { model, messages } }) => {
  try {
    const [id, revision] = models[model]
    let lastPercent = -1
    generate ??= await pipeline('text-generation', id, {
      revision,
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (e) => {
        if (e.status !== 'progress' || !e.file.endsWith('.onnx') || !e.total) return
        const percent = Math.round(e.progress)
        if (percent === lastPercent) return
        lastPercent = percent
        self.postMessage({ status: 'Downloading model… ' + percent + '%' })
      },
    })
    self.postMessage({ status: 'Thinking…' })
    const streamer = new TextStreamer(generate.tokenizer, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: (text) => self.postMessage({ text }),
    })
    let prompt = messages
    const options = {}
    if (model === 'supra') {
      // Reserve 128 of Supra's 1,024 tokens for the answer.
      const tokenCount = () =>
        generate.tokenizer.apply_chat_template(messages, {
          add_generation_prompt: true,
          tokenize: true,
          return_tensor: false,
        }).length
      while (messages.length > 1 && tokenCount() > 896) messages.splice(0, 2)
    }
    if (model === 'veyra') {
      // The ONNX tokenizer lacks a built-in ChatML template.
      const tokenizer = generate.tokenizer
      const format = () =>
        messages
          .map(({ role, content }) => `<|im_start|>${role}\n${content}<|im_end|>\n`)
          .join('') + '<|im_start|>assistant\n'
      prompt = format()
      while (messages.length > 1 && tokenizer(prompt).input_ids.size > 896) {
        messages.splice(0, 2)
        prompt = format()
      }
      options.eos_token_id = [
        tokenizer.eos_token_id,
        tokenizer.encode('<|im_end|>', { add_special_tokens: false })[0],
      ]
      options.repetition_penalty = 1.12
    }
    await generate(prompt, { ...options, max_new_tokens: 128, do_sample: false, streamer })
    self.postMessage({ done: true })
  } catch (error) {
    console.error(error)
    self.postMessage({ failed: true })
  }
}
