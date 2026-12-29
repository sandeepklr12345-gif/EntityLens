import assert from 'node:assert/strict'
import test from 'node:test'
import { companies } from '../scripts/snapshot.ts'
import { baseline } from '../src/search/baseline.ts'

test('each company number returns exactly its own record', () => {
  for (const company of companies) {
    const results = baseline(companies, { query: company.cin.toLowerCase() })
    assert.deepEqual(results, [company])
  }
})

test('every current and historical name retrieves its owner, including namesakes', () => {
  for (const company of companies) {
    for (const query of [company.name, company.oldName]) {
      if (!query) continue
      const results = baseline(companies, { query })
      assert.ok(results.some(c => c.cin === company.cin), company.cin)
      assert.equal(new Set(results.map(c => c.cin)).size, results.length)
    }
  }
})

test('both filters still leave two distinct Telangana companies', () => {
  const results = baseline(companies, {
    query: '  MANTHAN   Logistics private limited ', state: 'Telangana', status: 'Active',
  })
  assert.deepEqual(results.map(c => c.cin).sort(), ['U16488TG1997PTC100685', 'U98736TG2000PTC157129'])
})

test('empty, punctuation-only and excessive inputs do not return the entire dataset', () => {
  for (const query of ['', '  ', '(.)', 'Manthan' + ' '.repeat(5000)]) {
    assert.deepEqual(baseline(companies, { query }), [])
  }
})
