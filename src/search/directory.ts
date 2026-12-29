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
      const reasons = new Map<string, MatchReason>()
      let candidates = rows
      if (term && retriever) {
        candidates = retriever.matches(term).map(({ company, source, kind, edits }) => {
          reasons.set(company.cin, { source, kind, edits })
          return company
        })
      } else if (term && engine) {
        candidates = engine(rows, { query: term })
      }
      const eligible = (c: Company) => (!state || c.state === state) && (!status || c.status === status)
      if (!candidates.length && term && retriever) {
        const suggestions = retriever.suggest(term).filter(eligible)
        if (suggestions.length) return { kind: 'suggestions', suggestions }
      }
      const companies = state || status ? candidates.filter(eligible) : candidates
      if (!companies.length) return { kind: 'empty', hiddenByFilters: candidates.length }
      if (!term) return { kind: 'browse', companies }
      const visible = new Map<string, MatchReason>()
      for (const c of companies) {
        const reason = reasons.get(c.cin)
        if (reason) visible.set(c.cin, reason)
      }
      return { kind: 'matches', companies, reasons: visible, differences: distinguish(companies) }
    },
  }
}
