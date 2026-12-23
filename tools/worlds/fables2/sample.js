// Run from the repository root. Each shard uses disjoint, deterministic seeds.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { unpack } from '../../../public/fables2/unpack.js'
import { makeGenerator } from '../../../public/worlds.js'

const [folder, model, temperature = '1', count = '200', shard = '0', workers = '1'] =
  process.argv.slice(2)
const baseline = model === 'fables'
const width = baseline ? 72 : Number(model.split('-')[0])
const vocab = JSON.parse(
  readFileSync(baseline ? 'tools/worlds/archive/fables.json' : join(folder, 'vocab.json')),
)
const bytes = readFileSync(baseline ? 'tools/worlds/archive/fables.bin' : join(folder, model))
const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)
const params =
  baseline || model.endsWith('.float') ? new Float32Array(buffer) : unpack(buffer, width)
const generate = makeGenerator(params, vocab, width)
const output = []
for (let i = Number(shard); i < Number(count); i += Number(workers)) {
  const seed = Math.imul(i + 1, 2654435761) >>> 0
  const start = performance.now()
  const story = generate(seed, 2, Number(temperature))
  output.push(JSON.stringify({ seed, story, ms: performance.now() - start }))
}
writeFileSync(
  join(folder, [model, temperature, count, shard, 'jsonl'].join('.')),
  output.join('\n') + '\n',
)
