import { useEffect, useRef } from 'react'
import type { Company } from '../data/companies.ts'
import { compareCompanies } from './comparison.ts'
import type { View } from './location.ts'
import { CopyLink } from './CopyLink.tsx'

type Props = {
  selected: Company[]
  onRemove: (cin: string) => void
  view: View
  update: (patch: Partial<View>, replace?: boolean) => void
}

export function Comparison({ selected, onRemove, view, update }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const open = view.comparing && selected.length === 2
  useEffect(() => {
    const modal = dialog.current
    if (!modal || !open) return
    modal.showModal()
    return () => modal.close()
  }, [open])

  function close() {
    update({ comparing: false, differencesOnly: false }, true)
  }

  if (!selected.length) return null
  const fields = selected.length === 2 ? compareCompanies(selected[0], selected[1]) : []
  return <>
    <aside className="tray" aria-label="Comparison selection">
      <div className="wrap bar">
        <div className="selection">
          <strong role="status">{selected.length === 1 ? 'Select one more' : '2 selected'}</strong>
          {selected.map(c => <button className="picked" key={c.cin}
            aria-label={`Remove ${c.name}, CIN ${c.cin}`} title={`${c.name} · ${c.cin}`}
            onClick={() => onRemove(c.cin)}>
            <span>{c.name}</span><code>{c.cin.slice(-6)}</code><span aria-hidden="true">×</span>
          </button>)}
        </div>
        <button className="compare-action" disabled={selected.length < 2} aria-haspopup="dialog"
          onClick={() => update({ comparing: true }, true)}>Compare</button>
      </div>
    </aside>
    <dialog ref={dialog} aria-labelledby="comparison-title" className="comparison"
      onCancel={event => {
        // Escape can also come from the nested manual-copy dialog.
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        close()
      }}>
      <div className="bar">
        <h2 id="comparison-title">Compare companies</h2>
        <button className="dismiss" onClick={close} aria-label="Close comparison">×</button>
      </div>
      <div className="bar options">
        <label><input type="checkbox" checked={view.differencesOnly}
          onChange={e => update({ differencesOnly: e.target.checked }, true)} />Differences only</label>
        <CopyLink />
      </div>
      <table className="pair" aria-label="Company comparison">
        <thead><tr>
          <th scope="col">Company</th>
          {selected.map(c => <th scope="col" key={c.cin}>{c.name}</th>)}
        </tr></thead>
        <tbody>{fields.filter(row => !view.differencesOnly || row.differs).map(row =>
          <tr key={row.field} data-differs={row.differs}>
            <th scope="row">{row.label}{row.differs && <span className="sr-only"> differs</span>}</th>
            {[row.left, row.right].map((value, i) => <td key={i}>
              {row.field === 'cin'
                ? <code>{value.slice(0, 8)}<wbr />{value.slice(8, 15)}<wbr /><b>{value.slice(15)}</b></code>
                : value}
            </td>)}
          </tr>
        )}</tbody>
      </table>
    </dialog>
  </>
}
