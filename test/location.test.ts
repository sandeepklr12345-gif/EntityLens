import assert from 'node:assert/strict'
import test from 'node:test'
import { companies } from '../scripts/snapshot.ts'
import { parseView, toggleCompany, viewSearch, visiblePage } from '../src/ui/location.ts'

const known = new Set(companies.map(c => c.cin))
const [a, b, c] = [...known]
const parse = (search: string) => parseView(search, ['West Bengal'], known)

test('deep links preserve punctuation, filters, page and company order', () => {
  const view = { query: 'Foods & Co. + #1', state: 'West Bengal', status: 'Under Liquidation' as const,
    page: 2, selected: [b, a], comparing: true, differencesOnly: true }
  const encoded = viewSearch(view)
  assert.match(encoded, /page=3/)
  assert.deepEqual(parse(encoded), view)
  assert.equal(viewSearch(parse('')), '')
})

test('reject unknown filters and remove invalid or duplicate comparison IDs', () => {
  assert.deepEqual(parse('?page=-8&state=invalid&status=unknown&compare=X&view=compare'), parse(''))
  const partial = parse(`?compare=${a},${a},missing&view=compare`)
  assert.deepEqual(partial.selected, [a])
  assert.equal(partial.comparing, false)
  assert.equal(parse('?view=compare&diff=1').differencesOnly, false)
  assert.deepEqual(parse(`?compare=${a},${b},${c}`).selected, [a, b])
  assert.equal(parse('?q=' + 'x'.repeat(4000)).query.length, 129)
})

test('out-of-range links land on a valid page even with empty results', () => {
  assert.equal(visiblePage(999, 25), 2)
  assert.equal(visiblePage(999, 10), 0)
  assert.equal(visiblePage(8, 0), 0)
  assert.equal(visiblePage(1, 20), 1)
})

test('a third selection cannot silently replace a company', () => {
  assert.deepEqual(toggleCompany([a], b), [a, b])
  assert.deepEqual(toggleCompany([a, b], c), [a, b])
  assert.deepEqual(toggleCompany([a, b], a), [b])
})
