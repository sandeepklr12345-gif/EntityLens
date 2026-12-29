import { Component, useRef, useState, type ReactNode } from 'react'
import csv from '../../data/companies.csv?raw'
import { parseCompanies, statuses, type Company, type Status } from '../data/companies.ts'
import { createDirectory } from '../search/directory.ts'
import mark from './mark.svg'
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

const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
})
const capital = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const perPage = 10

function Results({ companies }: { companies: readonly Company[] }) {
  return <table aria-label="Companies">
    <thead><tr><th>Company / CIN</th><th>State</th><th>Status</th><th>Incorporated</th><th>Paid-up capital</th></tr></thead>
    <tbody>{companies.map(c => <tr key={c.cin}>
      <th scope="row">
        <strong>{c.name}</strong>
        {c.oldName && <span className="former">Formerly {c.oldName}</span>}
        <code>{c.cin}</code>
      </th>
      <td>{c.state}</td>
      <td><span className="badge" data-status={c.status}>{c.status}</span></td>
      <td data-label="Incorporated">{date.format(new Date(c.incorporated))}</td>
      <td data-label="Paid-up capital">₹{capital.format(c.paidUpCapitalInr)}</td>
    </tr>)}</tbody>
  </table>
}

export function App() {
  const [directory] = useState(() => createDirectory(parseCompanies(csv)))
  const [query, setQuery] = useState('')
  const [state, setState] = useState('')
  const [status, setStatus] = useState<Status | ''>('')
  const [page, setPage] = useState(0)
  const about = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const result = directory.search({ query, state, status: status || undefined })
  const hits = 'companies' in result ? result.companies : []
  const start = page * perPage
  const end = Math.min(start + perPage, hits.length)
  function clearFilters() {
    setState('')
    setStatus('')
    setPage(0)
  }
  function clearQuery() {
    setQuery('')
    setPage(0)
    field.current?.focus()
  }
  return <>
    <header><div className="wrap bar">
      <div className="brand"><img alt="" width="34" height="34" src={mark} />EntityLens</div>
      <button className="about" onClick={() => about.current?.showModal()}><Icon name="info" />About the data</button>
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
          <Skyline />
          <h1 id="title">Company search</h1>
          <p>Find a company by its current name, former name or CIN.</p>
          <div className="controls" role="search">
            <div className="field query">
              <Icon name="search" />
              <input ref={field} aria-label="Search companies" autoComplete="off" placeholder="Search by name or CIN"
                value={query} aria-invalid={result.kind === 'invalid'}
                aria-describedby={result.kind === 'invalid' ? 'hint' : undefined}
                onChange={e => { setQuery(e.target.value); setPage(0) }}
                onKeyDown={e => { if (e.key === 'Escape') clearQuery() }} />
              {query && <button aria-label="Clear search" onClick={clearQuery}><Icon name="close" /></button>}
            </div>
            <div className="field">
              <Icon name="state" />
              <select aria-label="State" value={state} onChange={e => { setState(e.target.value); setPage(0) }}>
                <option value="">All states</option>
                {directory.states.map(s => <option key={s}>{s}</option>)}
              </select><Icon name="down" />
            </div>
            <div className="field">
              <Icon name="status" />
              <select aria-label="Status" value={status} onChange={e => { setStatus(e.target.value as Status | ''); setPage(0) }}>
                <option value="">All statuses</option>
                {statuses.map(s => <option key={s}>{s}</option>)}
              </select><Icon name="down" />
            </div>
          </div>
        </div>
      </section>
      <section className="wrap results" aria-label="Search results">
        <div className="bar">
          <h2 aria-live="polite">{hits.length} {hits.length === 1 ? 'company' : 'companies'}</h2>
          {(state || status) && <button className="clear" onClick={clearFilters}>Clear filters</button>}
          {hits.length > 0 && <nav aria-label="Results pages">
            <span aria-live="polite">{start + 1}–{end} of {hits.length}</span>
            <button aria-label="Previous page" disabled={!page} onClick={() => setPage(page - 1)}><Icon name="back" /></button>
            <button aria-label="Next page" disabled={end === hits.length} onClick={() => setPage(page + 1)}><Icon name="next" /></button>
          </nav>}
        </div>
        {result.kind === 'invalid' ? <div className="notice" id="hint" role="alert">{result.message}</div>
          : result.kind === 'suggestions' ? <div className="notice suggestions">
            <h2 role="status">No exact CIN match</h2>
            <p>Check the number before selecting a similar CIN.</p>
            {result.suggestions.map(company =>
              <button key={company.cin} onClick={() => {
                setQuery(company.cin)
                setPage(0)
                field.current?.focus()
              }}>
                <strong>{company.name}</strong>
                <code>{company.cin}</code>
              </button>
            )}
          </div>
          : result.kind === 'empty' ? <div role="status" className="notice">
            {result.hiddenByFilters ? <>
              <h2>No matches with these filters</h2>
              <button onClick={clearFilters}>Show all {result.hiddenByFilters} matching {result.hiddenByFilters === 1 ? 'company' : 'companies'}</button>
            </> : <>
              <h2>No companies found</h2>
              <p>Check the spelling, try a shorter name or enter the CIN.</p>
              <button onClick={clearQuery}>Clear search</button>
            </>}
          </div> : <Results companies={hits.slice(start, end)} />}
      </section>
    </main>
    <footer className="wrap">EntityLens · Fictional company records for demonstration</footer>
  </>
}
