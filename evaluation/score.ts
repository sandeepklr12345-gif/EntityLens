import type { Company } from '../src/data/companies.ts'
import type { Search } from '../src/search/contracts.ts'
import { createDirectory } from '../src/search/directory.ts'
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

// Browsing is a separate UI state, and suggested identifiers are not hits.
export function evaluateDirectory(rows: readonly Company[]) {
  const directory = createDirectory(rows)
  return evaluate(rows, (_, request) => {
    const result = directory.search(request)
    return result.kind === 'matches' ? result.companies : []
  })
}

// Each trial targets one CIN, even if several companies share its name.
// Mutate a fixed position in the first word so results are reproducible.
export function evaluateTypos(rows: readonly Company[]) {
  const directory = createDirectory(rows)
  const failures: { query: string; expected: string }[] = []
  let trials = 0
  for (const c of rows) {
    for (const name of [c.name, c.oldName]) {
      if (!name) continue
      const i = Math.floor(name.split(' ')[0].length / 2) - 1
      if (i < 0) continue
      const before = name.slice(0, i)
      const after = name.slice(i + 1)
      const mutations = new Set([
        before + after,
        before + 'x' + after,
        before + name[i + 1] + name[i] + after.slice(1),
      ])
      mutations.delete(name)
      for (const query of mutations) {
        trials++
        const result = directory.search({ query })
        if (result.kind !== 'matches' || !result.companies.slice(0, 5).some(row => row.cin === c.cin)) {
          failures.push({ query, expected: c.cin })
        }
      }
    }
  }
  return { trials, failures }
}
