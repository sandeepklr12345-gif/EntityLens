import type { Company } from './companies.ts'

export type ExactField = 'cin' | 'name' | 'oldName'
const fields: ExactField[] = ['cin', 'name', 'oldName']

// Keep current and historical hits separate so a later ranker can explain them.
export function buildExactIndex(rows: readonly Company[]) {
  const index: Record<ExactField, Map<string, Company[]>> = {
    cin: new Map(), name: new Map(), oldName: new Map(),
  }
  for (const company of rows) {
    for (const field of fields) {
      const key = company[field]?.toLowerCase()
      if (!key) continue
      const bucket = index[field].get(key)
      if (bucket) bucket.push(company)
      else index[field].set(key, [company])
    }
  }
  return (field: ExactField, value: string): readonly Company[] =>
    index[field].get(value.trim().toLowerCase()) ?? []
}
