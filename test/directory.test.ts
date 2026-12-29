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

test('misspellings work through the directory with both filters applied', () => {
  const result = directory.search({ query: 'Manthan Logistcs Pvt Ltd', state: 'Telangana', status: 'Active' })
  assert.ok(result.kind === 'matches')
  assert.deepEqual(result.companies.map(c => c.cin).sort(), ['U16488TG1997PTC100685', 'U98736TG2000PTC157129'])
  const former = directory.search({ query: 'Harbourly Electrcals Private Limited' })
  assert.ok(former.kind === 'matches')
  assert.ok(former.companies.some(c => c.cin === 'U16488TG1997PTC100685'))
})

test('a near CIN requires user selection and respects active filters', () => {
  const query = 'U26441RJ1988PLC100138'
  const result = directory.search({ query })
  assert.ok(result.kind === 'suggestions')
  assert.equal(result.suggestions[0].cin, 'U26441RJ1988PLC100137')
  assert.equal(directory.search({ query, state: 'Kerala' }).kind, 'empty')
  assert.equal(directory.search({ query, status: 'Strike Off' }).kind, 'empty')
  const selected = directory.search({ query: result.suggestions[0].cin })
  assert.ok(selected.kind === 'matches')
  assert.deepEqual(selected.companies, [companies[1]])
})

test('filter recovery counts agree with the results of removing just one filter', () => {
  const query = 'Manthan Logistics Private Limited'
  const result = directory.search({ query, state: 'Maharashtra', status: 'Active' })
  assert.ok(result.kind === 'empty')
  assert.equal(result.hiddenByFilters, 5)
  assert.deepEqual(result.recoveries, [
    { remove: 'state', value: 'Maharashtra', count: 4 },
    { remove: 'status', value: 'Active', count: 1 },
  ])
  for (const option of result.recoveries!) {
    const recovered = directory.search({ query, state: 'Maharashtra', status: 'Active', [option.remove]: undefined })
    assert.ok(recovered.kind === 'matches')
    assert.equal(recovered.companies.length, option.count)
  }
})

test('do not suggest a filter change that would still return zero results', () => {
  const query = 'Manthan Logistics Private Limited'
  const result = directory.search({ query, state: 'Kerala', status: 'Active' })
  assert.ok(result.kind === 'empty')
  assert.deepEqual(result.recoveries, [{ remove: 'state', value: 'Kerala', count: 4 }])
  const unknown = directory.search({ query: 'zzzzzzz', state: 'Kerala', status: 'Active' })
  assert.deepEqual(unknown, { kind: 'empty', hiddenByFilters: 0 })
})
