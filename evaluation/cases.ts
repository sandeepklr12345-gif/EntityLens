import type { SearchRequest } from '../src/search/contracts.ts'

export type Scenario = {
  label: string
  request: SearchRequest
  rule: 'set' | 'top5' | 'first'
  expected: readonly string[]
}

// Hand-checked identifiers, independent of the search implementation.
const twins = ['U16488TG1997PTC100685', 'U98736TG2000PTC157129']
const manthan = [...twins, 'U41667KA1994PTC104110', 'U36240MH2012PTC125756', 'U10578RJ2006PTC147813']
const bluepeak = 'U26441RJ1988PLC100137'
const harbourly = 'Harbourly Electricals Private Limited'
const fullName = 'Manthan Logistics Private Limited'

function exact(label: string, request: SearchRequest, ...expected: string[]): Scenario {
  return { label, request, expected, rule: 'set' }
}
function top5(label: string, query: string, cin: string): Scenario {
  return { label, request: { query }, expected: [cin], rule: 'top5' }
}

export const scenarios: Scenario[] = [
  exact('full CIN', { query: bluepeak.toLowerCase() }, bluepeak),
  exact('CIN suffix', { query: '100137' }, bluepeak),
  exact('five namesakes', { query: fullName }, ...manthan),
  exact('mixed case and whitespace', { query: '  MANTHAN    Logistics private LIMITED ' }, ...manthan),
  exact('partial name includes legal variants', { query: 'Manthan Logistics' },
    ...manthan, 'U10105KL2018PLC137675', 'U42931RJ2008PTC175761'),
  exact('state filter', { query: fullName, state: 'Karnataka' }, 'U41667KA1994PTC104110'),
  exact('status filter', { query: fullName, status: 'Amalgamated' }, 'U36240MH2012PTC125756'),
  exact('same state and status', { query: fullName, state: 'Telangana', status: 'Active' }, ...twins),
  exact('filters exclude all', { query: fullName, state: 'Kerala', status: 'Active' }),
  exact('shared former name', { query: 'Lotusfield Healthcare Pvt Ltd' },
    'U95186RJ1992PTC115207', 'U60065GJ2012PTC149868'),
  exact('current and former overlap', { query: harbourly }, 'U78609RJ2019PTC145210', twins[0]),
  exact('unrelated text', { query: 'zzzzqxy420' }),
  exact('blank input', { query: '  ' }),
  exact('oversized input', { query: 'Manthan '.repeat(1000) }),
  { label: 'current before former', request: { query: harbourly }, rule: 'first',
    expected: ['U78609RJ2019PTC145210'] },
  exact('legal abbreviation', { query: 'Manthan Logistics Pvt Ltd' }, ...manthan),
  top5('missing letter', 'Bluepek Infra India Limited', bluepeak),
  top5('transposed letters', 'Bluepaek Infra India Limited', bluepeak),
  top5('parentheses omitted', 'Girnar Infra India Limited', 'U75355DL2019PLC103562'),
  top5('misspelt former name', 'Harbourly Electrcals Private Limited', twins[0]),
]
