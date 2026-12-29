import type { Company } from '../data/companies.ts'

export const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
})
export const capital = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

const fields = [
  ['cin', 'CIN'],
  ['state', 'State'],
  ['status', 'Status'],
  ['incorporated', 'Incorporated'],
  ['paidUpCapitalInr', 'Paid-up capital'],
  ['oldName', 'Former name'],
] as const

type Field = typeof fields[number][0]

function display(company: Company, field: Field): string {
  if (field === 'incorporated') return date.format(new Date(company.incorporated))
  if (field === 'paidUpCapitalInr') return '₹' + capital.format(company.paidUpCapitalInr)
  return company[field] ?? 'None listed'
}

// The table headers carry the registered names, even when they are identical.
// Compare raw fields before formatting so presentation cannot hide a difference.
export function compareCompanies(a: Company, b: Company) {
  return fields.map(([field, label]) => ({
    field, label, differs: a[field] !== b[field],
    left: display(a, field), right: display(b, field),
  }))
}
