import assert from 'node:assert/strict'
import test from 'node:test'
import { companies } from '../scripts/snapshot.ts'
import { buildRetriever } from '../src/search/retrieve.ts'

const engine = buildRetriever(companies)

test('the displayed reason follows the winning current or former match', () => {
  const hits = engine.matches('Harbourly Electricals Private Limited')
  assert.deepEqual(hits.map(h => [h.company.cin, h.source, h.kind]), [
    ['U78609RJ2019PTC145210', 'name', 'exact'],
    ['U16488TG1997PTC100685', 'oldName', 'exact'],
  ])
  const typo = engine.matches('Harbourly Electrcals Private Limited')
  const old = typo.find(h => h.company.cin === 'U16488TG1997PTC100685')
  assert.equal(old?.kind, 'spelling')
  assert.equal(old.source, 'oldName')
  assert.equal(old.edits, 1)
})

test('distinguish normalization, whole terms, prefixes, fragments and CIN matches', () => {
  for (const [query, source, kind] of [
    ['Manthan Logistics Pvt Ltd', 'name', 'normalized'],
    ['manthanlogistics', 'name', 'words'],
    ['manthan logi', 'name', 'prefix'],
    ['manthan gisti', 'name', 'fragment'],
    ['u26441-rj1988plc100137', 'cin', 'exact'],
    ['100137', 'cin', 'fragment'],
  ]) {
    const first = engine.matches(query)[0]
    assert.deepEqual([first.source, first.kind], [source, kind], query)
  }
})

test('complete terms outrank prefixes, inner fragments and edits regardless of input order', () => {
  const names = ['Bluepeak Foods', 'Bluepeak Foodsafe', 'Bluepeak Seafoods', 'Bluepeak Foocs']
  const rows = names.map((name, i) => ({ ...companies[i], name, oldName: null }))
  assert.deepEqual(buildRetriever(rows.reverse()).find('foods').map(c => c.name), names)
  const both = { ...rows[0], oldName: 'Sky Foods' }
  const hits = buildRetriever([both]).matches('foods')
  assert.equal(hits.length, 1)
  assert.equal(hits[0].source, 'oldName')
})

test('ties are stable across CSV order, company status and capital changes', () => {
  const reversed = buildRetriever([...companies].reverse().map(c =>
    ({ ...c, status: 'Active', paidUpCapitalInr: 1 })))
  for (const query of ['Manthan Logistics', 'manthan logi', 'manthan logistcs', '100']) {
    assert.deepEqual(reversed.find(query).map(c => c.cin), engine.find(query).map(c => c.cin))
  }
})
