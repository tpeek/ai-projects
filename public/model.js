import {
  pipeline,
  env,
  TextStreamer,
} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js'
env.allowLocalModels = false
env.backends.onnx.wasm.numThreads = 1
const models = {
  supra: ['av-codes/Supra-50M-Instruct-ONNX', '128c407cb55459c790d9c0b6787cf3df7f1ebfd9'],
  falcon: ['tpeek/Falcon-H1-Tiny-90M-Instruct-web', '0f6f293e8f49c4b4664252e6a5bb29d2de6f1229'],
  smol: ['HuggingFaceTB/SmolLM2-135M-Instruct', '12fd25f77366fa6b3b4b768ec3050bf629380bac'],
  smol360: ['HuggingFaceTB/SmolLM2-360M-Instruct', 'a10cc1512eabd3dde888204e902eca88bddb4951'],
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
    if (model === 'supra') {
      // Reserve 128 of Supra's 1,024 tokens for the answer.
      const tokenCount = () =>
        generate.tokenizer.apply_chat_template(messages, {
          add_generation_prompt: true,
          tokenize: true,
          return_tensor: false,
          return_dict: false,
        }).length
      while (messages.length > 1 && tokenCount() > 896) messages.splice(0, 2)
    }
    await generate(messages, {
      max_new_tokens: 128,
      do_sample: false,
      // Without a mild penalty Supra often repeats itself until the token limit.
      repetition_penalty: model === 'supra' ? 1.1 : 1,
      streamer,
    })
    self.postMessage({ done: true })
  } catch (error) {
    console.error(error)
    self.postMessage({ failed: true })
  }
}
