import {
  pipeline,
  env,
  TextStreamer,
} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/dist/transformers.min.js'
env.allowLocalModels = false
env.backends.onnx.wasm.numThreads = 1
let generate
self.onmessage = async ({ data: { model, messages } }) => {
  try {
    const small = model === 'veyra'
    const id = small ? 'veyra-ai/Veyra-30M-Instruct' : 'HuggingFaceTB/SmolLM2-135M-Instruct'
    generate ??= await pipeline('text-generation', id, {
      revision: small
        ? 'b61422c892214ad7e1627dcb3b30ec7b49cc2192'
        : '12fd25f77366fa6b3b4b768ec3050bf629380bac',
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (e) => {
        if (e.status === 'progress' && e.file.endsWith('.onnx') && e.total)
          self.postMessage({ status: 'Downloading model… ' + Math.round(e.progress) + '%' })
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
    if (small) {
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
