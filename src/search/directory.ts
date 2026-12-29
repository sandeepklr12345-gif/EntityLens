import type { Company } from '../data/companies.ts'
import { distinguish } from './distinguish.ts'
import type { MatchReason } from './ranking.ts'
import { buildRetriever } from './retrieve.ts'
import { maxQueryLength, type Directory, type Search } from './contracts.ts'

// The UI handles presentation. This boundary owns browsing and recovery behavior.
// The engine supplies candidates in relevance order before state/status filters.
export function createDirectory(rows: readonly Company[], engine?: Search): Directory {
  const retriever = engine ? undefined : buildRetriever(rows)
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
      const eligible = (c: Company) => (!state || c.state === state) && (!status || c.status === status)
      const reasons = new Map<string, MatchReason>()
      let candidates = rows
      if (term && retriever) {
        candidates = retriever.matches(term).map(({ company, source, kind, edits }) => {
          if (eligible(company)) reasons.set(company.cin, { source, kind, edits })
          return company
        })
      } else if (term && engine) {
        candidates = engine(rows, { query: term })
      }
      if (!candidates.length && term && retriever) {
        const suggestions = retriever.suggest(term).filter(eligible)
        if (suggestions.length) return { kind: 'suggestions', suggestions }
      }
      const companies = state || status ? candidates.filter(eligible) : candidates
      if (!companies.length) {
        const empty = { kind: 'empty' as const, hiddenByFilters: candidates.length }
        if (!state || !status || !candidates.length) return empty
        // Count only genuine results. Never turn an unconfirmed CIN suggestion
        // into a match or ask the user to clear a filter that won't help.
        const recoveries = [
          { remove: 'state' as const, value: state, count: candidates.filter(c => c.status === status).length },
          { remove: 'status' as const, value: status, count: candidates.filter(c => c.state === state).length },
        ].filter(option => option.count > 0)
        return { ...empty, recoveries }
      }
      if (!term) return { kind: 'browse', companies }
      return { kind: 'matches', companies, reasons, differences: distinguish(companies) }
    },
  }
}
