// Use the browser sampler and the same sequence of seeds for every model.
import { readFileSync } from 'node:fs'
import { makeGenerator } from '../../public/worlds.js'

for (const [name, width] of [
  ['worlds', 56],
  ['almanac', 56],
  ['fables', 72],
]) {
  const binary = readFileSync('public/' + name + '.bin')
  const dictionary = readFileSync('public/' + name + '.json')
  const weights = new Float32Array(binary.buffer, binary.byteOffset, binary.byteLength / 4)
  const generate = makeGenerator(weights, JSON.parse(dictionary), width)
  const stories = Array.from({ length: 200 }, (_, i) => generate(((i + 1) * 2654435761) >>> 0))
  console.log(name, {
    bytes: binary.length + dictionary.length,
    openings: new Set(stories.map((text) => text.split(' ').slice(0, 3).join(' '))).size,
    firstLines: new Set(stories.map((text) => text.split('.')[0])).size,
    endings: new Set(stories.map((text) => text.split('.')[1])).size,
    complete: stories.filter((text) => /^[^.]+\. [^.]+\.$/.test(text)).length,
  })
  console.log(stories.slice(0, 5).join('\n'))
}
