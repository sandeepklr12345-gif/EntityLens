import assert from 'node:assert/strict'
import test from 'node:test'
import { companies } from '../scripts/snapshot.ts'
import { nameTokens } from '../src/search/normalize.ts'
import { buildVocabulary } from '../src/search/vocabulary.ts'

const words = new Set(companies.flatMap(c => nameTokens(c.name + ' ' + (c.oldName ?? ''))))
const resolve = buildVocabulary(words)

test('prefix and inside-word matches retain the exact spelling', () => {
  assert.equal(resolve('man').get('manthan'), 0)
  assert.equal(resolve('than').get('manthan'), 0)
  assert.equal(resolve('bluepaek').get('bluepeak'), 1)
  assert.equal(resolve('logstcis').get('logistics'), undefined)
  assert.equal(resolve('agor').get('agro'), 1)
  assert.equal(resolve('xgro').get('agro'), 1)
  assert.equal(resolve('xl').size, 0)
  assert.equal(resolve('zzzzzz').size, 0)
})

test('candidate pruning retains every adjacent swap and replacement in the vocabulary', () => {
  for (const word of words) {
    for (let i = 0; i < word.length; i++) {
      const replacement = word.slice(0, i) + 'x' + word.slice(i + 1)
      assert.ok(resolve(replacement).has(word), replacement)
      if (i === 0) continue
      const swap = word.slice(0, i - 1) + word[i] + word[i - 1] + word.slice(i + 1)
      assert.ok(resolve(swap).has(word), swap)
    }
  }
})
