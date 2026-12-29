export const statuses = ['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation'] as const
export type Status = typeof statuses[number]

export type Company = Readonly<{
  cin: string
  name: string
  oldName: string | null
  state: string
  incorporated: string
  status: Status
  paidUpCapitalInr: number
}>

const header = 'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr'

function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

// The fixed exercise snapshot uses seven unquoted columns. Reject a dialect change
// rather than misreading a quoted comma or a multiline name as a different record.
export function parseCompanies(csv: string): Company[] {
  const lines = csv.replace(/^\uFEFF/, '').split(/\r?\n/)
  if (lines.at(-1) === '') lines.pop()
  if (lines.shift() !== header) throw new Error('Unexpected company CSV header')
  if (!lines.length) throw new Error('No company records')
  const seen = new Set<string>()
  return lines.map((line, index) => {
    function fail(reason: string): never {
      throw new Error(`CSV line ${index + 2}: ${reason}`)
    }
    if (line.includes('"')) fail('quoted fields require a CSV parser')
    const columns = line.split(',').map(value => value.trim())
    if (columns.length !== 7) fail('expected seven columns')
    const [cin, name, oldName, state, incorporated, rawStatus, capital] = columns
    if (!/^[A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(cin)) fail('invalid company number')
    if (seen.has(cin)) fail(`duplicate company number ${cin}`)
    if (!name || !state) fail('missing name or state')
    if (!isDate(incorporated)) fail('invalid incorporation date')
    if (cin.slice(8, 12) !== incorporated.slice(0, 4)) fail('incorporation year differs from CIN')
    const status = statuses.find(value => value === rawStatus) ?? fail('unknown status')
    const paidUpCapitalInr = Number(capital)
    if (!/^\d+$/.test(capital) || !Number.isSafeInteger(paidUpCapitalInr)) fail('invalid INR capital')
    seen.add(cin)
    return { cin, name, oldName: oldName || null, state, incorporated, status, paidUpCapitalInr }
  })
}
