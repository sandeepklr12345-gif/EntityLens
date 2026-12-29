import { companies } from './snapshot.ts'
import { baseline } from '../src/search/baseline.ts'
import { evaluate, evaluateDirectory, evaluateTypos } from '../evaluation/score.ts'

const results = evaluate(companies, baseline)
for (const result of results) {
  console.log('Baseline', result.pass ? 'PASS' : 'GAP ', result.rule, result.label)
}
console.log(`Baseline: ${results.filter(r => r.pass).length}/${results.length} scenarios satisfied`)

const current = evaluateDirectory(companies)
const typos = evaluateTypos(companies)
console.log(`Directory: ${current.filter(r => r.pass).length}/${current.length} scenarios satisfied`)
for (const result of current.filter(r => !r.pass)) console.log('GAP', result)
console.log(`Generated typo trials, target CIN in first five: ${typos.trials - typos.failures.length}/${typos.trials}`)
if (typos.failures.length) console.log('Example misses', typos.failures.slice(0, 5))
