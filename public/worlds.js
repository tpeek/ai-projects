// A single-token forward pass. Keep dimensions and weight order in sync with train.py.

function linear(matrix, x) {
  const y = new Float32Array(matrix.length / x.length)
  let offset = 0
  for (let i = 0; i < y.length; i++) {
    let sum = 0
    for (let j = 0; j < x.length; j++) sum += matrix[offset++] * x[j]
    y[i] = sum
  }
  return y
}

function norm(x) {
  const scale = 1 / Math.sqrt(x.reduce((s, a) => s + a * a, 0) / x.length + 1e-5)
  return x.map((a) => a * scale)
}

function softmax(scores) {
  const max = Math.max(...scores)
  const weights = scores.map((s) => Math.exp(s - max))
  const total = weights.reduce((a, b) => a + b)
  return weights.map((w) => w / total)
}

function attend(cache) {
  const width = cache[0].length / 3
  const head = width / 4
  const query = cache.at(-1)
  const result = new Float32Array(width)
  for (let h = 0; h < width; h += head) {
    const scores = cache.map((row) => {
      let dot = 0
      for (let j = h; j < h + head; j++) dot += query[j] * row[width + j]
      return dot / Math.sqrt(head)
    })
    softmax(scores).forEach((weight, i) => {
      for (let j = h; j < h + head; j++) result[j] += weight * cache[i][2 * width + j]
    })
  }
  return result
}

export function makeGenerator(weights, vocab, width = 56, context = 40) {
  let offset = 0
  function read(rows) {
    const start = offset
    offset += rows * width
    return weights.subarray(start, offset)
  }
  const words = read(vocab.length)
  const positions = read(context)
  const blocks = Array.from({ length: 2 }, () => ({
    qkv: read(3 * width),
    out: read(width),
    up: read(2 * width),
    down: read(2 * width),
  }))
  if (offset !== weights.length) throw new Error('Incomplete model')

  return function generate(seed, limit = 2, temperature = 1) {
    let sentences = 0
    const caches = blocks.map(() => [])
    const text = []
    let token = 1
    for (let t = 0; t < context; t++) {
      let x = words
        .subarray(token * width, (token + 1) * width)
        .map((v, i) => v + positions[t * width + i])
      for (const [index, block] of blocks.entries()) {
        const cache = caches[index]
        cache.push(linear(block.qkv, norm(x)))
        const attention = linear(block.out, attend(cache))
        x = x.map((a, i) => a + attention[i])
        const hidden = linear(block.up, norm(x)).map((a) => Math.max(0, a))
        const residual = linear(block.down, hidden)
        x = x.map((a, i) => a + residual[i])
      }
      const logits = linear(words, norm(x))
      // Drop the long tail of unlikely words before sampling.
      const cutoff = Math.max(...logits) - 4
      const probabilities = softmax(
        logits.map((v, i) => (i < 2 || v < cutoff ? -Infinity : v / temperature)),
      )
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      let draw = seed / 4294967296
      token = probabilities.findIndex((p) => (draw -= p) < 0)
      if (token < 3) break
      text.push(vocab[token])
      if (vocab[token] === '.' && ++sentences === limit) break
    }
    return text.join(' ').replaceAll(' .', '.')
  }
}
