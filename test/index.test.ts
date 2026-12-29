import assert from 'node:assert/strict'
import test from 'node:test'
import { companies } from '../scripts/snapshot.ts'
import { buildExactIndex } from '../src/data/exactIndex.ts'

const lookup = buildExactIndex(companies)

test('every exact index bucket agrees with an independent full scan', () => {
  for (const field of ['cin', 'name', 'oldName'] as const) {
    const values = new Set(companies.map(c => c[field]))
    for (const value of values) {
      if (!value) continue
      const expected = companies.filter(c => c[field]?.toLowerCase() === value.toLowerCase())
      assert.deepEqual(lookup(field, ' ' + value.toUpperCase() + ' '), expected)
    }
    assert.deepEqual(lookup(field, ''), [])
    assert.deepEqual(lookup(field, 'no such company'), [])
  }
})

test('exact indexes preserve multiple identities and the source of the match', () => {
  const term = 'Harbourly Electricals Private Limited'
  assert.equal(lookup('name', term)[0].cin, 'U78609RJ2019PTC145210')
  assert.equal(lookup('oldName', term)[0].cin, 'U16488TG1997PTC100685')
  assert.equal(lookup('name', 'Manthan Logistics Private Limited').length, 5)
  assert.equal(lookup('oldName', 'Lotusfield Healthcare Pvt Ltd').length, 2)
})
