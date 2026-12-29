import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import csv from '../../data/companies.csv?raw'
import { parseCompanies, statuses, type Status } from '../data/companies.ts'
import { createDirectory } from '../search/directory.ts'
import mark from './mark.svg'
import { useView } from './useView.ts'
import { CopyLink } from './CopyLink.tsx'
import { Comparison } from './Comparison.tsx'
import { perPage, toggleCompany } from './location.ts'
import { Results } from './Results.tsx'
import { Skyline } from './Skyline.tsx'

export class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <main className="notice" role="alert">
      <h1>Unable to open the directory</h1>
      <p>Try reloading the page. If this continues, the company data may be unavailable.</p>
      <button onClick={() => window.location.reload()}>Reload page</button>
    </main>
  }
}

const paths = {
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 6 6',
  state: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  status: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6',
  down: 'm7 10 5 5 5-5', back: 'm15 6-6 6 6 6', next: 'm9 6 6 6-6 6',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-9v.5',
  close: 'M6 6l12 12M6 18 18 6',
}
function Icon({ name }: { name: keyof typeof paths }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
}

export function App() {
  const [{ directory, ids, byCin }] = useState(() => {
    const rows = parseCompanies(csv)
    const byCin = new Map(rows.map(c => [c.cin, c]))
    return { directory: createDirectory(rows), ids: new Set(byCin.keys()), byCin }
  })
  const { view, update, result, count } = useView(directory, ids)
  const { query, state, status, page } = view
  const selected = view.selected.map(id => byCin.get(id)!)
  function toggle(cin: string) {
    update({ selected: toggleCompany(view.selected, cin) }, true)
  }
  const about = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.code !== 'KeyK' || event.isComposing || document.querySelector('dialog[open]')) return
      event.preventDefault()
      field.current?.focus()
      field.current?.select()
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  function removeSelection(cin: string) {
    toggle(cin)
    const row = document.getElementById(`choose-${cin}`)
    const target = row ?? field.current
    target?.focus()
  }

  const resultTitle = useRef<HTMLHeadingElement>(null)
  const pages = Math.ceil(count / perPage)
  function jumpToPage(next: number) {
    update({ page: next })
    resultTitle.current?.focus({ preventScroll: true })
    resultTitle.current?.scrollIntoView({ block: 'start' })
  }

  const start = page * perPage
  const end = Math.min(start + perPage, count)
  function clearFilters(filter?: 'state' | 'status') {
    update(filter === 'state' ? { state: '' } : filter === 'status' ? { status: '' } : { state: '', status: '' })
    field.current?.focus()
  }
  function clearQuery() {
    update({ query: '' })
    field.current?.focus()
  }
  return <>
    <header><div className="wrap bar">
      <div className="brand"><img alt="" width="34" height="34" src={mark} />EntityLens<span className="demo">Demo data</span></div>
      <div className="tools"><button className="about" aria-label="About the data" onClick={() => about.current?.showModal()}><Icon name="info" /><span>About the data</span></button><CopyLink /></div>
    </div></header>
    <dialog ref={about} aria-labelledby="about-title">
      <h2 id="about-title">About the data</h2>
      <p>Explore {directory.count} fictional Indian companies across {directory.states.length} states. The records are examples for a search exercise.</p>
      <p>Several businesses share a name. Check the company identification number (CIN) to tell them apart.</p>
      <button onClick={() => about.current?.close()}>Close</button>
    </dialog>
    <main>
      <section className="hero" aria-labelledby="title">
        <div className="wrap hero-inner">
          <div className="intro">
            <h1 id="title">Company search</h1>
            <p>Search by current name, former name or CIN.</p>
            <Skyline />
          </div>
          <div className="controls" role="search">
            <div className="field query">
              <Icon name="search" />
              <input ref={field} aria-label="Search companies" aria-keyshortcuts="Alt+k" autoComplete="off" spellCheck={false} enterKeyHint="search" placeholder="Search by name or CIN"
                value={query} aria-invalid={result.kind === 'invalid'}
                aria-describedby={result.kind === 'invalid' ? 'hint' : undefined}
                onChange={e => { update({ query: e.target.value }, true) }}
                onKeyDown={e => { if (!e.nativeEvent.isComposing && e.key === 'Escape') clearQuery() }} />
              {!query && <kbd aria-hidden="true">Alt + K</kbd>}
              {query && <button aria-label="Clear search" title="Clear search (Esc)" onClick={clearQuery}><Icon name="close" /></button>}
            </div>
            <div className="field" data-active={Boolean(state)}>
              <Icon name="state" />
              <select aria-label="State" value={state} onChange={e => { update({ state: e.target.value }) }}>
                <option value="">All states</option>
                {directory.states.map(s => <option key={s}>{s}</option>)}
              </select><Icon name="down" />
            </div>
            <div className="field" data-active={Boolean(status)}>
              <Icon name="status" />
              <select aria-label="Status" value={status} onChange={e => { update({ status: e.target.value as Status | '' }) }}>
                <option value="">All statuses</option>
                {statuses.map(s => <option key={s}>{s}</option>)}
              </select><Icon name="down" />
            </div>
          </div>
        </div>
      </section>
      <section className="wrap results" aria-label="Search results">
        <div className="bar">
          <h2 ref={resultTitle} tabIndex={-1} aria-live="polite">{count} {count === 1 ? 'company' : 'companies'}</h2>
          {(state || status) && <div className="filters" role="group" aria-label="Active filters">
            {state && <button aria-label={`Clear state filter, ${state}`} onClick={() => clearFilters('state')}>
              {state}<Icon name="close" />
            </button>}
            {status && <button aria-label={`Clear status filter, ${status}`} onClick={() => clearFilters('status')}>
              {status}<Icon name="close" />
            </button>}
            {state && status && <button className="clear" onClick={() => clearFilters()}>Clear filters</button>}
          </div>}
          {pages > 1 && <nav aria-label="Results pages">
            <span aria-live="polite">{start + 1}–{end} of {count}</span>
            <button aria-label="Previous page" disabled={!page} onClick={() => update({ page: page - 1 })}><Icon name="back" /></button>
            <button aria-label="Next page" disabled={end === count} onClick={() => update({ page: page + 1 })}><Icon name="next" /></button>
          </nav>}
        </div>
        {result.kind === 'invalid' ? <div className="notice" id="hint" role="alert">{result.message}</div>
          : result.kind === 'suggestions' ? <div className="notice suggestions">
            <h2 role="status">No exact CIN match</h2>
            <p>Check the company name and CIN before choosing a suggestion.</p>
            {result.suggestions.map(company =>
              <button key={company.cin} onClick={() => {
                update({ query: company.cin })
                field.current?.focus()
              }}>
                <strong>{company.name}</strong>
                <code>{company.cin}</code>
                <span>{company.state} &middot; {company.status}</span>
              </button>
            )}
          </div>
          : result.kind === 'empty' ? <div role="status" className="notice">
            {result.hiddenByFilters ? <>
              <h2>No matches with these filters</h2>
              <p>These filters hide {result.hiddenByFilters === 1 ? 'one company' : `${result.hiddenByFilters} companies`}
                {query.trim() ? ' matching your search.' : ' in the directory.'}</p>
              {result.recoveries && result.recoveries.length > 0 && <div className="recoveries">
                {result.recoveries.map(option => <button key={option.remove} onClick={() => clearFilters(option.remove)}>
                  Remove {option.value} · {option.count} {option.count === 1 ? 'match' : 'matches'}
                </button>)}
              </div>}
              <button onClick={() => clearFilters()}>{result.hiddenByFilters === 1
                ? 'Show the matching company'
                : `Show all ${result.hiddenByFilters} matching companies`}</button>
            </> : <>
              <h2>No companies found</h2>
              <p>Check the spelling, try a shorter name or enter the CIN.</p>
              <button onClick={clearQuery}>Clear search and browse</button>
            </>}
          </div> : <Results result={result} start={start} selected={view.selected} onToggle={toggle} />}
        {pages > 1 && <nav className="pager" aria-label="Jump to results page">
          <button disabled={!page} onClick={() => jumpToPage(page - 1)}><Icon name="back" />Previous</button>
          <label>
            <span>Page</span>
            <select aria-label="Page number" value={page} onChange={event => jumpToPage(Number(event.target.value))}>
              {Array.from({ length: pages }, (_, i) => <option key={i} value={i}>{i + 1}</option>)}
            </select>
            of {pages}
          </label>
          <button disabled={page + 1 === pages} onClick={() => jumpToPage(page + 1)}>Next<Icon name="next" /></button>
        </nav>}
      </section>
    </main>
    <Comparison selected={selected} onRemove={removeSelection} view={view} update={update} />
    <footer className="wrap">EntityLens · Fictional company records for demonstration</footer>
  </>
}
