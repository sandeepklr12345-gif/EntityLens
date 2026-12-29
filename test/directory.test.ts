import assert from 'node:assert/strict'
import test from 'node:test'
import { companies } from '../scripts/snapshot.ts'
import { createDirectory } from '../src/search/directory.ts'

const directory = createDirectory(companies)

test('browse works before typing and supports filter-only queries', () => {
  assert.equal(directory.count, 600)
  assert.equal(directory.states.length, 10)
  const all = directory.search({ query: '  ' })
  assert.ok(all.kind === 'browse')
  assert.equal(all.companies.length, 600)
  const filtered = directory.search({ query: '', status: 'Amalgamated' })
  assert.ok(filtered.kind === 'browse')
  assert.equal(filtered.companies.length, 91)
})

test('malformed queries never reach the search engine', () => {
  const guarded = createDirectory(companies, () => assert.fail('unexpected search'))
  for (const query of ['(!)', 'a'.repeat(129)]) {
    assert.equal(guarded.search({ query }).kind, 'invalid')
  }
})

test('tell a filter conflict apart from an unknown query', () => {
  const query = 'Manthan Logistics Private Limited'
  assert.deepEqual(directory.search({ query, state: 'Kerala' }), { kind: 'empty', hiddenByFilters: 5 })
  assert.deepEqual(directory.search({ query: 'Xyz987Nonexistent' }), { kind: 'empty', hiddenByFilters: 0 })
  const twins = directory.search({ query, state: 'Telangana', status: 'Active' })
  assert.ok(twins.kind === 'matches')
  assert.equal(twins.companies.length, 2)
})

test('a replacement search engine controls order without depending on React', () => {
  const ranked = createDirectory(companies, rows => [rows[1], rows[0]])
  const response = ranked.search({ query: 'example' })
  assert.ok(response.kind === 'matches')
  assert.deepEqual(response.companies, [companies[1], companies[0]])
})
