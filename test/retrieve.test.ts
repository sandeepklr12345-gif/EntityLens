import assert from 'node:assert/strict'
import test from 'node:test'
import { companies } from '../scripts/snapshot.ts'
import { buildRetriever } from '../src/search/retrieve.ts'

const { find, suggest } = buildRetriever(companies)

test('all CINs, names and historical spellings resolve to their owners', () => {
  for (const company of companies) {
    assert.deepEqual(find(company.cin), [company])
    assert.ok(find(company.name).includes(company))
    if (company.oldName) assert.ok(find(company.oldName).includes(company))
  }
})

test('literal spelling separates a shared abbreviation from another registered name', () => {
  const short = 'Lotusfield Healthcare Pvt Ltd'
  const long = 'Lotusfield Healthcare Private Limited'
  assert.deepEqual(find(short).map(c => c.cin).sort(), ['U60065GJ2012PTC149868', 'U95186RJ1992PTC115207'])
  assert.deepEqual(find(long).map(c => c.cin), ['U90022DL2017PTC126578'])
  assert.equal(find('Manthan Logistics Pvt. Ltd.').length, 5)
  assert.equal(find('Manthan Logistics').length, 7)
})

test('require every term in one name and deduplicate by CIN after matching', () => {
  const c = { ...companies[0], name: 'Bluepeak Trading', oldName: 'Bluepeak Chemicals' }
  const engine = buildRetriever([c])
  assert.deepEqual(engine.find('Bluepeak'), [c])
  assert.deepEqual(engine.find('Trading Chemicals'), [])
  assert.deepEqual(engine.find('Chemicls Bluepeak'), [c])
  assert.deepEqual(engine.find('Bluepeak unrelated'), [])
  assert.deepEqual(engine.find(''), [])
  assert.deepEqual(engine.find('!'.repeat(10000)), [])
})

test('a typo in a CIN can only give a suggestion, never an automatic replacement', () => {
  const c = companies[1]
  assert.deepEqual(find('U26441-RJ 1988 plc 100137'), [c])
  assert.deepEqual(find('100137'), [c])
  assert.deepEqual(suggest(c.cin), [])
  assert.deepEqual(suggest('100138'), [])
  for (const input of ['U26441RJ1988PLC100138', 'U26441RJ1988PLC100173',
    'U26441RJ1988PL100137', 'U26441RJ1988PLLC100137']) {
    assert.deepEqual(find(input), [])
    assert.deepEqual(suggest(input), [c])
  }
  assert.deepEqual(suggest('U26441RJ1988PLC100999'), [])
})

test('lost spaces and spelling errors preserve the intended legal variant', () => {
  const five = find('Manthan Logistics Private Limited')
  const ids = (rows: ReturnType<typeof find>) => rows.map(c => c.cin).sort()
  assert.deepEqual(ids(find('manthanlogistics')), ids(find('Manthan Logistics')))
  assert.deepEqual(ids(find('Manthan Logistcs Pvt Ltd')), ids(five))
  assert.deepEqual(ids(find('Manthan LogisticsPrivate Limited')), ids(five))
  assert.deepEqual(ids(find('Bluepek Infra India Limited')), ['U26441RJ1988PLC100137'])
  assert.equal(find('Manthan Logistcs').length, 7)
})
