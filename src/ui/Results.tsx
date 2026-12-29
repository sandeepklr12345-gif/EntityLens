import type { ReactNode } from 'react'
import type { SearchResponse } from '../search/contracts.ts'
import type { DifferenceField, Differences } from '../search/distinguish.ts'
import { perPage } from './location.ts'
import type { MatchReason } from '../search/ranking.ts'

import { capital, date } from './comparison.ts'

type Listings = Extract<SearchResponse, { kind: 'matches' | 'browse' }>

function explain(reason: MatchReason): string {
  if (reason.source === 'cin') return reason.kind === 'exact' ? 'Exact CIN' : 'Partial CIN'
  const field = reason.source === 'oldName' ? 'former name' : 'current name'
  switch (reason.kind) {
    case 'exact': return `Exact ${field}`
    case 'normalized': return `Equivalent ${field}`
    case 'words': return `Words in ${field}`
    case 'prefix': return `Word prefix in ${field}`
    case 'fragment': return `Partial ${field}`
    case 'spelling': return `Close spelling of ${field}`
  }
}

const labels = {
  state: 'state', status: 'status', incorporated: 'incorporation date', cin: 'CIN',
}
const plurals = {
  state: 'states', status: 'statuses', incorporated: 'incorporation dates', cin: 'CINs',
}
const list = new Intl.ListFormat('en', { type: 'conjunction' })

function DifferenceGuide({ differences }: { differences: Differences }) {
  if (!differences.size) return null
  const present = new Set([...differences.values()].flat())
  const fields = (Object.keys(labels) as DifferenceField[]).filter(f => present.has(f))
  return <div className="guide" role="status">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 4H4v16h5m6-16h5v16h-5M12 2v20" />
    </svg>
    <span><b>{differences.size} companies have matching names.</b>{' '}
      Compare the highlighted {list.format(fields.map(f => plurals[f]))}.</span>
  </div>
}

function difference(fields: readonly DifferenceField[], field: DifferenceField, value: ReactNode) {
  return fields.includes(field)
    ? <mark><span className="sr-only">Distinguishing {labels[field]} </span>{value}</mark>
    : value
}

type ResultsProps = {
  result: Listings
  start: number
  selected: readonly string[]
  onToggle: (cin: string) => void
}

export function Results({ result, start, selected, onToggle }: ResultsProps) {
  const matches = result.kind === 'matches' ? result : undefined
  return <>
    {matches && <DifferenceGuide differences={matches.differences} />}
    <table className="directory" aria-label="Companies">
      <thead><tr>
        <th scope="col">Company / CIN</th>
        <th scope="col">State</th>
        <th scope="col">Status</th>
        <th scope="col">Incorporated</th>
        <th scope="col" className="capital">Paid-up capital</th>
        <th scope="col" className="choose">Compare</th>
      </tr></thead>
      <tbody>{result.companies.slice(start, start + perPage).map(c => {
        const reason = matches?.reasons.get(c.cin)
        const fields = matches?.differences.get(c.cin) ?? []
        const checked = selected.includes(c.cin)
        const full = !checked && selected.length >= 2
        return <tr key={c.cin} data-selected={checked}>
          <th scope="row">
            <strong>{c.name}</strong>
            <code>{difference(fields, 'cin', c.cin)}</code>
            {c.oldName && <span className="former" data-match={reason?.source === 'oldName'}>Formerly <span>{c.oldName}</span></span>}
            {reason && <span className="reason" data-kind={reason.kind}>{explain(reason)}</span>}
          </th>
          <td data-label="State">{difference(fields, 'state', c.state)}</td>
          <td data-label="Status">{difference(fields, 'status', <span className="badge" data-status={c.status}>{c.status}</span>)}</td>
          <td data-label="Incorporated">{difference(fields, 'incorporated', date.format(new Date(c.incorporated)))}</td>
          <td className="capital" data-label="Paid-up capital">₹{capital.format(c.paidUpCapitalInr)}</td>
          <td className="choose">
            <label title={full ? 'Remove a selection to choose another company' : undefined}>
              <input id={`choose-${c.cin}`} type="checkbox" checked={checked} disabled={full}
                aria-label={`Compare ${c.name}, CIN ${c.cin}`}
                onChange={() => onToggle(c.cin)} />
              <span>{checked ? 'Selected' : 'Compare'}</span>
            </label>
          </td>
        </tr>
      })}</tbody>
    </table>
  </>
}
