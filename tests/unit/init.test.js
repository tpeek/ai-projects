import test from 'node:test'
import assert from 'node:assert/strict'
import { settings } from '../../tools/init.js'
test('project metadata defaults and invalid names', () => {
  assert.equal(settings('a-site').title, 'A Site')
  for (const name of ['web-starter', '../a', 'bad name', '']) assert.throws(() => settings(name))
})
