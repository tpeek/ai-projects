import {
  pipeline,
  env,
  TextStreamer,
} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/dist/transformers.min.js'
env.allowLocalModels = false
env.backends.onnx.wasm.numThreads = 1
let generate
self.onmessage = async ({ data }) => {
  try {
    generate ??= await pipeline('text-generation', 'HuggingFaceTB/SmolLM2-135M-Instruct', {
      revision: '12fd25f77366fa6b3b4b768ec3050bf629380bac',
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
    await generate(data, { max_new_tokens: 128, do_sample: false, streamer })
    self.postMessage({ done: true })
  } catch (error) {
    console.error(error)
    self.postMessage({ failed: true })
  }
}
