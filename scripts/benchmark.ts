import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { companies } from './snapshot.ts'
import { createDirectory } from '../src/search/directory.ts'
import { scenarios } from '../evaluation/cases.ts'
import { buildExactIndex } from '../src/data/exactIndex.ts'

const start = performance.now()
const lookup = buildExactIndex(companies)
console.log(`Index build (one run): ${(performance.now() - start).toFixed(3)} ms`)

// Compare equality against equality. Substring search is a different workload.
function measure(queries: string[], count: (query: string) => number) {
  const samples: number[] = []
  let hits = 0
  for (let round = 0; round < 12; round++) {
    const begin = performance.now()
    hits = 0
    for (const query of queries) hits += count(query)
    if (round >= 3) samples.push(performance.now() - begin)
  }
  samples.sort((a, b) => a - b)
  return { hits, medianMsPerBatch: samples[4].toFixed(3) }
}

for (const field of ['cin', 'name', 'oldName'] as const) {
  const queries = [...new Set(companies.map(c => c[field]?.toLowerCase()).filter(
    (key): key is string => Boolean(key),
  ))]
  const normalized = companies.map(c => c[field]?.toLowerCase())
  const scan = measure(queries, query => normalized.filter(value => value === query).length)
  const indexed = measure(queries, query => lookup(field, query).length)
  assert.equal(indexed.hits, scan.hits)
  console.log(field, { queries: queries.length, scan, indexed })
}

// Time the same calls the page uses, excluding React rendering and CSV parsing.
const requests = [
  ...scenarios.map(scenario => scenario.request),
  { query: 'U26441RJ1988PLC100138' }, // near miss, invokes the suggestions path
  { query: 'Private' }, // broad query
  { query: 'Manthan Logistcs Pvt Ltd' },
]
const begin = performance.now()
const directory = createDirectory(companies)
const buildMs = performance.now() - begin
console.log('Directory build (one run, ms)', buildMs.toFixed(3))

function timeSearch(label: string, cases: typeof requests) {
  const samples: number[] = []
  for (let round = 0; round < 110; round++) {
    for (const request of cases) {
      const t = performance.now()
      directory.search(request)
      if (round >= 10) samples.push(performance.now() - t)
    }
  }
  samples.sort((a, b) => a - b)
  const percentile = (p: number) => samples[Math.ceil(samples.length * p) - 1].toFixed(3)
  console.log(label, {
    requests: samples.length,
    p50Ms: percentile(0.50), p95Ms: percentile(0.95), maxMs: percentile(1),
  })
}

timeSearch('Mixed directory search', requests)
// Report expensive paths separately so fast exact hits cannot hide slow misses.
timeSearch('Near CIN', ['U26441RJ1988PLC100138', 'U26441RJ1988PL100137',
  'U26441RJ1988PLLC100137', 'U26441RJ1988PLC100173'].map(query => ({ query })))
timeSearch('Broad name', [{ query: 'Private' }, { query: 'limited' }])
timeSearch('Misspelled name', [{ query: 'Bluepaek Infra India Limited' },
  { query: 'Manthan Logistcs Pvt Ltd' }, { query: 'Harbourly Electrcals Private Limited' }])
