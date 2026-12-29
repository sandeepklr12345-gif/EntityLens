import type { Company } from '../data/companies.ts'
import { baseline } from './baseline.ts'
import { maxQueryLength, type Directory, type Search } from './contracts.ts'

// The UI handles presentation. This boundary owns browsing and recovery behavior.
// The engine supplies candidates in relevance order before state/status filters.
export function createDirectory(rows: readonly Company[], engine: Search = baseline): Directory {
  return {
    states: [...new Set(rows.map(c => c.state))].sort(),
    count: rows.length,
    search({ query, state, status }) {
      if (query.length > maxQueryLength) {
        return { kind: 'invalid', message: `Use ${maxQueryLength} characters or fewer.` }
      }
      const term = query.trim()
      if (term && !/[a-z0-9]/i.test(term)) {
        return { kind: 'invalid', message: 'Include a letter or number in your search.' }
      }
      const candidates = term ? engine(rows, { query: term }) : rows
      const companies = state || status
        ? candidates.filter(c => (!state || c.state === state) && (!status || c.status === status))
        : candidates
      if (!companies.length) return { kind: 'empty', hiddenByFilters: candidates.length }
      return { kind: term ? 'matches' : 'browse', companies }
    },
  }
}
