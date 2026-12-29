import assert from 'node:assert/strict'
import test from 'node:test'
import { profile } from '../src/data/profile.ts'
import { companies } from '../scripts/snapshot.ts'

const summary = profile(companies)

test('distinguish the number of shared names from the number of affected companies', () => {
  assert.deepEqual(summary.byName, { distinct: 424, sharedGroups: 132, affectedRecords: 308 })
  assert.equal(summary.byNameState.affectedRecords, 57)
  assert.deepEqual(summary.byNameStateStatus, { distinct: 592, sharedGroups: 8, affectedRecords: 16 })
  assert.equal(summary.withDate.affectedRecords, 0)
})

test('historical names can belong to several records or be current elsewhere', () => {
  assert.equal(summary.renamedRecords, 90)
  assert.equal(summary.distinctFormerNames, 86)
  assert.equal(summary.namesUsedBothWays.length, 29)
  assert.ok(summary.namesUsedBothWays.includes('Harbourly Electricals Private Limited'))
})

test('filters cover every state and status in the snapshot', () => {
  assert.equal(summary.states, 10)
  assert.deepEqual(summary.byStatus, {
    Active: 339, Amalgamated: 91, 'Strike Off': 85, 'Under Liquidation': 85,
  })
})
