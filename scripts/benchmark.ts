import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { companies } from './snapshot.ts'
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
