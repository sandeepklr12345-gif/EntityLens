import assert from 'node:assert/strict'
import test from 'node:test'
import { editDistance } from '../src/search/distance.ts'
import { companies } from '../scripts/snapshot.ts'
import { buildRetriever } from '../src/search/retrieve.ts'

// Independent, unbounded optimal string alignment oracle for small inputs.
function reference(a: string, b: string) {
  const costs = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => i + j))
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      costs[i][j] = Math.min(costs[i - 1][j] + 1, costs[i][j - 1] + 1,
        costs[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]))
      if (i >= 2 && j >= 2 && a[i - 2] === b[j - 1] && a[i - 1] === b[j - 2]) {
        costs[i][j] = Math.min(costs[i][j], costs[i - 2][j - 2] + 1)
      }
    }
  }
  return costs[a.length][b.length]
}

test('bounded distance agrees with a full matrix on all 14,641 short string pairs', () => {
  const words = ['']
  for (const word of words) {
    if (word.length < 4) for (const letter of 'abc') words.push(word + letter)
  }
  assert.equal(words.length, 121)
  for (const a of words) for (const b of words) {
    const expected = reference(a, b)
    for (const limit of [0, 1, 2]) {
      assert.equal(editDistance(a, b, limit), Math.min(expected, limit + 1), `${a} vs ${b}, limit ${limit}`)
    }
  }
})

test('an ambiguous CIN error needs a choice and an exact CIN never suggests alternatives', () => {
  const a = companies[0]
  const b = { ...a, cin: a.cin.slice(0, -1) + '1' }
  const engine = buildRetriever([a, b])
  const miss = a.cin.slice(0, -1) + '2'
  assert.deepEqual(engine.find(miss), [])
  assert.deepEqual(engine.suggest(miss), [a, b])
  assert.deepEqual(engine.find(a.cin), [a])
  assert.deepEqual(engine.suggest(a.cin), [])
})
