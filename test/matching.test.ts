import assert from 'node:assert/strict'
import test from 'node:test'
import { literalName, nameTokens, identifier } from '../src/search/normalize.ts'
import { editDistance } from '../src/search/distance.ts'

test('preserve literal names and expand only whole legal abbreviations', () => {
  assert.equal(literalName('  Girnar   Infra (India) LTD '), 'girnar infra (india) ltd')
  assert.deepEqual(nameTokens('Girnar-Infra (India) P.V.T. Ltd.'), ['girnar', 'infra', 'india', 'private', 'limited'])
  assert.deepEqual(nameTokens('Pvt Ltd'), ['private', 'limited'])
  assert.deepEqual(nameTokens('Pvtco Ltdware'), ['pvtco', 'ltdware'])
  assert.notDeepEqual(nameTokens('Infra Ltd'), nameTokens('Infra Pvt Ltd'))
  assert.notDeepEqual(nameTokens('Infra Ltd'), nameTokens('Infra India Ltd'))
})

test('company numbers allow spaces and hyphens but not arbitrary symbols', () => {
  assert.equal(identifier(' u26441-rj 1988 plc 100137 '), 'U26441RJ1988PLC100137')
  assert.equal(identifier('100137'), '100137')
  assert.equal(identifier('Udayan'), undefined)
  assert.equal(identifier('Bluepeak 2'), undefined)
  assert.equal(identifier('100&137'), undefined)
})

test('count transpositions as one edit and cap distant tokens', () => {
  for (const [a, b, distance] of [
    ['bluepeak', 'bluepaek', 1], ['logistics', 'logistcs', 1],
    ['agro', 'agro', 0], ['infra', 'infre', 1], ['abc', 'bacx', 2],
    ['agro', 'foods', 5], ['', 'ab', 2], ['abcdef', 'badcfe', 3],
  ] as const) {
    for (const limit of [0, 1, 2, 3, 5]) {
      assert.equal(editDistance(a, b, limit), Math.min(distance, limit + 1))
      assert.equal(editDistance(b, a, limit), Math.min(distance, limit + 1))
    }
  }
})
