import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { parseCompanies } from '../src/data/companies.ts'
import { csv, companies } from '../scripts/snapshot.ts'

const [header, first] = csv.split('\n')
const load = (row: string) => parseCompanies(header + '\n' + row)

test('the original 600 records load without loss or replacement', () => {
  assert.equal(createHash('sha256').update(csv).digest('hex'),
    'fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09')
  assert.equal(companies.length, 600)
  assert.equal(new Set(companies.map(c => c.cin)).size, 600)
  assert.equal(companies.filter(c => c.oldName).length, 90)
  assert.equal(companies[0].paidUpCapitalInr, 14200000)
  assert.equal(companies[0].oldName, null)
  assert.deepEqual(parseCompanies('\uFEFF' + csv.replaceAll('\n', '\r\n')), companies)
})

test('name collisions survive while repeated identifiers fail with a line number', () => {
  assert.equal(companies.filter(c => c.name === 'Manthan Logistics Private Limited').length, 5)
  assert.throws(() => load(first + '\n' + first), /line 3: duplicate company number/)
})

test('reject schema drift, incomplete rows and malformed values', () => {
  assert.throws(() => parseCompanies('name\nA'), /header/)
  assert.throws(() => parseCompanies(header), /No company/)
  assert.throws(() => load(first + ',extra'), /seven columns/)
  assert.throws(() => load(first.replace('Chandika', '"Chandika, Ltd"')), /quoted/)
  for (const [before, after, reason] of [
    ['U63241', 'U6324X', /company number/],
    ['Uttar Pradesh', '  ', /missing/],
    ['2023-07-22', '2023-02-29', /date/],
    ['2023-07-22', '2024-02-29', /year/],
    ['Strike Off', 'Unknown', /status/],
    ['14200000', '-1', /capital/],
    ['14200000', '9007199254740992', /capital/],
  ] as const) {
    assert.throws(() => load(first.replace(before, after)), reason)
  }
})
