import type { Company } from '../src/data/companies.ts'
import type { Search } from '../src/search/contracts.ts'
import { scenarios } from './cases.ts'

export function evaluate(rows: readonly Company[], search: Search) {
  return scenarios.map(({ label, request, expected, rule }) => {
    const ids = search(rows, request).map(c => c.cin)
    const unique = new Set(ids)
    const limit = rule === 'first' ? 1 : 5
    const match = rule === 'set'
      ? ids.length === expected.length && expected.every(cin => unique.has(cin))
      : expected.every(cin => ids.slice(0, limit).includes(cin))
    return { label, rule, pass: match && unique.size === ids.length, expected, ids }
  })
}
