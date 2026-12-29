import assert from 'node:assert/strict'
import test from 'node:test'
import { companies } from '../scripts/snapshot.ts'
import { compareCompanies } from '../src/ui/comparison.ts'

test('the two active Telangana namesakes have four different comparison fields', () => {
  const [a, b] = companies.filter(c => c.name === 'Manthan Logistics Private Limited'
    && c.status === 'Active' && c.state === 'Telangana')
  const rows = compareCompanies(a, b)
  assert.deepEqual(rows.filter(r => r.differs).map(r => r.field), ['cin', 'incorporated', 'paidUpCapitalInr', 'oldName'])
  assert.equal(rows[0].left, 'U16488TG1997PTC100685')
  assert.equal(rows[0].right, 'U98736TG2000PTC157129')
  assert.equal(rows[3].left, '23 Oct 1997')
  assert.equal(rows[4].right, '₹3,28,00,000')
})

test('missing history and zero capital are distinct from populated fields', () => {
  const a = { ...companies[0], oldName: null, paidUpCapitalInr: 0 }
  const b = { ...companies[1], oldName: 'Original Limited' }
  const forward = compareCompanies(a, b)
  const reverse = compareCompanies(b, a)
  assert.equal(forward[4].left, '₹0')
  assert.equal(forward[5].left, 'None listed')
  assert.equal(forward[5].differs, true)
  assert.deepEqual(forward.map(r => r.left), reverse.map(r => r.right))
  assert.deepEqual(forward.map(r => r.differs), reverse.map(r => r.differs))
})
