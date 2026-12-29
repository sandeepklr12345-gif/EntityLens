import { useEffect, useMemo, useState } from 'react'
import { parseView, viewSearch, visiblePage, type View } from './location.ts'
import type { Directory } from '../search/contracts.ts'

export function useView(directory: Directory, ids: ReadonlySet<string>) {
  const [view, setView] = useState(() => parseView(location.search, directory.states, ids))
  const { query, state, status } = view
  const result = useMemo(() => directory.search({ query, state, status: status || undefined }),
    [directory, query, state, status])
  const count = 'companies' in result ? result.companies.length : 0
  const page = visiblePage(view.page, count)
  const current = { ...view, page }
  const search = viewSearch(current)

  useEffect(() => {
    function restore() {
      setView(parseView(location.search, directory.states, ids))
    }
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [directory, ids])

  // Correct stale bookmarks and page numbers after the result count is known.
  useEffect(() => {
    if (location.search !== search) history.replaceState(null, '', location.pathname + search)
  }, [search])

  function update(patch: Partial<View>, replace = false) {
    const changedSearch = 'query' in patch || 'state' in patch || 'status' in patch
    const next = { ...current, page: changedSearch ? 0 : page, ...patch }
    const url = viewSearch(next)
    if (location.search !== url) {
      // Replace keystrokes so Back returns to meaningful navigation steps.
      history[replace ? 'replaceState' : 'pushState'](null, '', location.pathname + url)
    }
    setView(next)
  }
  return { view: current, update, result, count }
}
