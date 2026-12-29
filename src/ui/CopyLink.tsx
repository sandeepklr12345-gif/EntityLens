import { useEffect, useRef, useState } from 'react'

export function CopyLink() {
  const fallback = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const [copied, setCopied] = useState<{ url: string } | null>(null)
  const [pending, setPending] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(null), 2200)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy() {
    const url = location.href
    setPending(true)
    setCopied(null)
    try {
      await navigator.clipboard.writeText(url)
      setCopied({ url })
    } catch {
      if (!field.current) return
      field.current.value = url
      fallback.current?.showModal()
      field.current.select()
    } finally {
      setPending(false)
    }
  }

  const done = copied?.url === location.href
  return <>
    <button className="copy" data-copied={done} aria-disabled={pending} onClick={pending ? undefined : copy} aria-label="Copy link">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={done ? 'm5 12 4 4L19 6' : 'M10 14l4-4m-4-3 3-3a5 5 0 1 1 7 7l-3 3m-3 3-3 3a5 5 0 1 1-7-7l3-3'} />
      </svg>
      <span role="status">{pending ? 'Copying' : done ? 'Copied' : 'Copy link'}</span>
    </button>
    <dialog ref={fallback} className="copy-dialog" aria-label="Copy this link">
      <h2>Copy this link</h2>
      <p>Select and copy the address below to share this view.</p>
      <input ref={field} aria-label="Shareable URL" readOnly onFocus={e => e.target.select()} />
      <button onClick={() => fallback.current?.close()}>Close</button>
    </dialog>
  </>
}
