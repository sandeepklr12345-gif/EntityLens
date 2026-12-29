import type { Company } from './companies.ts'

function collisions(rows: readonly Company[], key: (company: Company) => string) {
  const counts = new Map<string, number>()
  for (const row of rows) {
    const value = key(row)
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  const shared = [...counts.values()].filter(count => count > 1)
  return {
    distinct: counts.size,
    sharedGroups: shared.length,
    affectedRecords: shared.reduce((sum, count) => sum + count, 0),
  }
}

// Count groups and records separately. Five namesakes represent one shared group.
export function profile(rows: readonly Company[]) {
  const current = new Set(rows.map(c => c.name))
  const renamed = rows.filter(c => c.oldName !== null)
  const former = new Set(renamed.map(c => c.oldName!))
  const byStatus: Record<string, number> = {}
  for (const { status } of rows) byStatus[status] = (byStatus[status] ?? 0) + 1
  return {
    records: rows.length,
    uniqueNumbers: new Set(rows.map(c => c.cin)).size,
    states: new Set(rows.map(c => c.state)).size,
    byStatus,
    renamedRecords: renamed.length,
    distinctFormerNames: former.size,
    namesUsedBothWays: [...former].filter(name => current.has(name)).sort(),
    byName: collisions(rows, c => c.name),
    byNameState: collisions(rows, c => JSON.stringify([c.name, c.state])),
    byNameStateStatus: collisions(rows, c => JSON.stringify([c.name, c.state, c.status])),
    withDate: collisions(rows, c => JSON.stringify([c.name, c.state, c.status, c.incorporated])),
  }
}
