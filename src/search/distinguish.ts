import type { Company } from '../data/companies.ts'
import { literalName } from './normalize.ts'

const fields = ['state', 'status', 'incorporated', 'cin'] as const
export type DifferenceField = typeof fields[number]
export type Differences = ReadonlyMap<string, readonly DifferenceField[]>

function groupBy(rows: readonly Company[], key: (row: Company) => string) {
  const groups = new Map<string, Company[]>()
  for (const row of rows) {
    const value = key(row)
    if (!groups.has(value)) groups.set(value, [])
    groups.get(value)!.push(row)
  }
  return groups
}

// Run after filtering and before pagination. Highlight the next distinguishing
// field only for records that are still tied at each level.
export function distinguish(rows: readonly Company[]): Differences {
  const differences = new Map<string, DifferenceField[]>()
  function split(group: Company[], depth: number) {
    if (group.length < 2 || depth >= fields.length) return
    const field = fields[depth]
    const buckets = groupBy(group, c => c[field])
    if (buckets.size > 1) {
      for (const { cin } of group) {
        if (!differences.has(cin)) differences.set(cin, [])
        differences.get(cin)!.push(field)
      }
    }
    for (const bucket of buckets.values()) split(bucket, depth + 1)
  }
  for (const group of groupBy(rows, c => literalName(c.name)).values()) split(group, 0)
  return differences
}
