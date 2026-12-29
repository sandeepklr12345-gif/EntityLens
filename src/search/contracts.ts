import type { Company, Status } from '../data/companies.ts'

export type SearchRequest = Readonly<{ query: string; state?: string; status?: Status }>
export type Search = (rows: readonly Company[], request: SearchRequest) => readonly Company[]
export const maxQueryLength = 128

export type SearchResponse =
  | { kind: 'invalid'; message: string }
  | { kind: 'suggestions'; suggestions: readonly Company[] }
  | { kind: 'empty'; hiddenByFilters: number }
  | { kind: 'browse' | 'matches'; companies: readonly Company[] }

export type Directory = Readonly<{
  states: readonly string[]
  count: number
  search: (request: SearchRequest) => SearchResponse
}>
