import type { Company, Status } from '../data/companies.ts'

export type SearchRequest = Readonly<{ query: string; state?: string; status?: Status }>
export type Search = (rows: readonly Company[], request: SearchRequest) => readonly Company[]

export const maxQueryLength = 128

// Fixed comparison point for later search engines. No index, fuzzy logic or ranking.
// Return candidates in CSV order and keep each matching company exactly once.
export const baseline: Search = (rows, { query, state, status }) => {
  if (query.length > maxQueryLength) return []
  const term = query.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!term || !/[a-z0-9]/.test(term)) return []
  return rows.filter(company => {
    if (state && company.state !== state) return false
    if (status && company.status !== status) return false
    return company.cin.toLowerCase().includes(term)
      || company.name.toLowerCase().includes(term)
      || Boolean(company.oldName?.toLowerCase().includes(term))
  })
}
