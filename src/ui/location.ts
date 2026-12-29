import { statuses, type Status } from '../data/companies.ts'
import { maxQueryLength } from '../search/contracts.ts'

export const perPage = 10

export type View = {
  query: string
  state: string
  status: Status | ''
  page: number
  selected: string[]
  comparing: boolean
  differencesOnly: boolean
}

// URLs count from one. Components and array offsets count from zero.
export function parseView(search: string, states: readonly string[], available: ReadonlySet<string>): View {
  const params = new URLSearchParams(search)
  const page = Number(params.get('page'))
  const state = params.get('state') ?? ''
  const ids = (params.get('compare') ?? '').split(',')
  const selected = [...new Set(ids)].filter(cin => available.has(cin)).slice(0, 2)
  const comparing = selected.length === 2 && params.get('view') === 'compare'
  return {
    // Preserve the invalid-input state without passing an unbounded payload to the UI.
    query: (params.get('q') ?? '').slice(0, maxQueryLength + 1),
    state: states.includes(state) ? state : '',
    status: statuses.find(s => s === params.get('status')) ?? '',
    page: Number.isSafeInteger(page) && page > 0 ? page - 1 : 0,
    selected,
    comparing,
    differencesOnly: comparing && params.get('diff') === '1',
  }
}

export function viewSearch(view: View): string {
  const params = new URLSearchParams()
  if (view.query) params.set('q', view.query.slice(0, maxQueryLength + 1))
  if (view.state) params.set('state', view.state)
  if (view.status) params.set('status', view.status)
  if (view.page > 0) params.set('page', String(view.page + 1))
  if (view.selected.length) params.set('compare', view.selected.join(','))
  if (view.comparing && view.selected.length === 2) {
    params.set('view', 'compare')
    if (view.differencesOnly) params.set('diff', '1')
  }
  return params.size ? '?' + params.toString() : ''
}

export function visiblePage(page: number, count: number): number {
  return Math.max(0, Math.min(page, Math.ceil(count / perPage) - 1))
}

export function toggleCompany(selected: string[], cin: string): string[] {
  if (selected.includes(cin)) return selected.filter(id => id !== cin)
  return selected.length === 2 ? selected : [...selected, cin]
}
