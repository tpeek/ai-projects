import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { makeGenerator } from '../../public/worlds.js'
import { unpack } from '../../public/fables2/unpack.js'

const folder = 'public/fables2/'
for (const width of [80, 112]) {
  test('Fables 2 width ' + width + ' is compact and repeatable', () => {
    const file = readFileSync(
      (width === 80 ? folder : 'tools/worlds/fables2/models/') + width + '-9420.bin',
    )
    const vocab = readFileSync(folder + 'vocab.json')
    assert.ok(file.length + vocab.length <= 1500000)
    const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.length)
    const generate = makeGenerator(unpack(buffer, width), JSON.parse(vocab), width)
    const first = generate(2654435761, 1)
    assert.match(first, /^[A-Z][^.]+\.$/)
    const full = generate(2654435761)
    assert.ok(full.startsWith(first + ' '))
    assert.equal(generate(2654435761), full)
    assert.notEqual(generate(1013904226), full)
    assert.throws(() => unpack(buffer.slice(1), width), /Incomplete/)
  })
}
