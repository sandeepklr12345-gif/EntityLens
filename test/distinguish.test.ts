import assert from 'node:assert/strict'
import test from 'node:test'
import { companies } from '../scripts/snapshot.ts'
import { distinguish } from '../src/search/distinguish.ts'
import { createDirectory } from '../src/search/directory.ts'

const directory = createDirectory(companies)
const query = 'Manthan Logistics Private Limited'

test('narrow the highlighted fields after filtering, before slicing a page', () => {
  const all = directory.search({ query })
  assert.ok(all.kind === 'matches')
  assert.equal(all.differences.size, 5)
  assert.deepEqual(all.differences.get('U41667KA1994PTC104110'), ['state'])
  assert.deepEqual(all.differences.get('U16488TG1997PTC100685'), ['state', 'incorporated'])
  const pair = directory.search({ query, state: 'Telangana', status: 'Active' })
  assert.ok(pair.kind === 'matches')
  assert.deepEqual([...pair.differences.values()], [['incorporated'], ['incorporated']])
  assert.equal(pair.reasons.size, 2)
  const single = directory.search({ query, state: 'Karnataka' })
  assert.ok(single.kind === 'matches')
  assert.equal(single.differences.size, 0)
})

test('every identical name is flagged and all eight remaining pairs use dates', () => {
  const differences = distinguish(companies)
  assert.equal(differences.size, 308)
  assert.equal([...differences.values()].filter(fields => fields.includes('incorporated')).length, 16)
  const result = directory.search({ query: 'Manthan' })
  assert.ok(result.kind === 'matches')
  assert.ok(result.companies.length > 10)
  assert.ok(result.companies.slice(10).some(c => result.differences.has(c.cin)))
})

test('fall back to the full CIN when status and date are shared too', () => {
  const first = companies[0]
  const second = { ...first, cin: companies[1].cin }
  const third = { ...first, cin: companies[2].cin, status: 'Active' as const }
  const result = distinguish([first, second, third])
  assert.deepEqual(result.get(first.cin), ['status', 'cin'])
  assert.deepEqual(result.get(third.cin), ['status'])
})

test('shared historical names have explanations without false current-name collisions', () => {
  const result = directory.search({ query: 'Lotusfield Healthcare Pvt Ltd' })
  assert.ok(result.kind === 'matches')
  assert.equal(result.differences.size, 0)
  for (const c of result.companies) assert.equal(result.reasons.get(c.cin)?.source, 'oldName')
})
