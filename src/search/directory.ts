import type { Company } from '../data/companies.ts'
import { buildRetriever } from './retrieve.ts'
import { maxQueryLength, type Directory, type Search } from './contracts.ts'

// The UI handles presentation. This boundary owns browsing and recovery behavior.
// The engine supplies candidates in relevance order before state/status filters.
export function createDirectory(rows: readonly Company[], engine?: Search): Directory {
  const retriever = engine
    ? { find: (query: string) => engine(rows, { query }), suggest: () => [] }
    : buildRetriever(rows)
  return {
    states: [...new Set(rows.map(c => c.state))].sort(),
    count: rows.length,
    search({ query, state, status }) {
      if (query.length > maxQueryLength) {
        return { kind: 'invalid', message: `Use ${maxQueryLength} characters or fewer.` }
      }
      const term = query.trim()
      if (term && !/[a-z0-9]/i.test(term.normalize('NFKC'))) {
        return { kind: 'invalid', message: 'Include a letter or number in your search.' }
      }
      const candidates = term ? retriever.find(term) : rows
      const eligible = (c: Company) => (!state || c.state === state) && (!status || c.status === status)
      if (!candidates.length && term) {
        const suggestions = retriever.suggest(term).filter(eligible)
        if (suggestions.length) return { kind: 'suggestions', suggestions }
      }
      const companies = state || status ? candidates.filter(eligible) : candidates
      if (!companies.length) return { kind: 'empty', hiddenByFilters: candidates.length }
      return { kind: term ? 'matches' : 'browse', companies }
    },
  }
}
