import assert from 'node:assert/strict'
import test from 'node:test'
import { companies } from '../scripts/snapshot.ts'
import { baseline } from '../src/search/baseline.ts'
import { scenarios } from '../evaluation/cases.ts'
import { evaluate, evaluateDirectory, evaluateTypos } from '../evaluation/score.ts'

test('each scenario has a distinct label and references real, unique identifiers', () => {
  const ids = new Set(companies.map(c => c.cin))
  assert.equal(new Set(scenarios.map(c => c.label)).size, scenarios.length)
  for (const { label, expected } of scenarios) {
    assert.equal(new Set(expected).size, expected.length, label)
    assert.ok(expected.every(cin => ids.has(cin)), label)
  }
})

test('track baseline regressions separately from planned search improvements', () => {
  const results = evaluate(companies, baseline)
  const planned = new Set([
    'current before former', 'legal abbreviation', 'missing letter', 'transposed letters',
    'parentheses omitted', 'misspelt former name',
  ])
  for (const result of results) {
    if (!planned.has(result.label)) assert.ok(result.pass, JSON.stringify(result))
  }
})

test('duplicate hits and empty engines cannot satisfy a known company lookup', () => {
  const company = companies[1]
  for (const hits of [[], [company, company]]) {
    const results = evaluate(companies, () => hits)
    assert.equal(results.find(r => r.label === 'full CIN')?.pass, false)
  }
})

test('the production directory satisfies every original hand-labelled example', () => {
  const failures = evaluateDirectory(companies).filter(result => !result.pass)
  assert.deepEqual(failures, [])
})

test('a generated typo retrieves its intended CIN within the first five at least 95% of the time', () => {
  const { trials, failures } = evaluateTypos(companies)
  assert.equal(trials, 2070)
  assert.ok(failures.length / trials <= 0.05, JSON.stringify(failures.slice(0, 5)))
})
