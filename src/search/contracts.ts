import type { MatchReason } from './ranking.ts'
import type { Differences } from './distinguish.ts'
import type { Company, Status } from '../data/companies.ts'

export type SearchRequest = Readonly<{ query: string; state?: string; status?: Status }>
export type Search = (rows: readonly Company[], request: SearchRequest) => readonly Company[]
export const maxQueryLength = 128

export type SearchResponse =
  | { kind: 'invalid'; message: string }
  | { kind: 'suggestions'; suggestions: readonly Company[] }
  | {
      kind: 'empty'
      hiddenByFilters: number
      recoveries?: { remove: 'state' | 'status'; value: string; count: number }[]
    }
  | { kind: 'browse'; companies: readonly Company[] }
  | {
      kind: 'matches'
      companies: readonly Company[]
      reasons: ReadonlyMap<string, MatchReason>
      differences: Differences
    }

export type Directory = Readonly<{
  states: readonly string[]
  count: number
  search: (request: SearchRequest) => SearchResponse
}>
