import { companies } from './snapshot.ts'
import { baseline } from '../src/search/baseline.ts'
import { evaluate } from '../evaluation/score.ts'

const results = evaluate(companies, baseline)
for (const result of results) {
  console.log(result.pass ? 'PASS' : 'GAP ', result.rule, result.label)
}
console.log(`Baseline: ${results.filter(r => r.pass).length}/${results.length} scenarios satisfied`)
