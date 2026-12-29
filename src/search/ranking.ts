import type { Company } from '../data/companies.ts'

// Ordered categories make the explanation and the sort agree. A rank is
// relative to this query, never a probability that a company is the right one.
const priority = { exact: 0, normalized: 1, words: 2, prefix: 3, fragment: 4, spelling: 5 }

export type MatchReason = {
  source: 'name' | 'oldName' | 'cin'
  kind: keyof typeof priority
  edits: number
}

export type RankedMatch = MatchReason & {
  company: Company
  extraWords: number
  aligned?: boolean
}

type Entry = { company: Company; words: string[]; former: boolean }

export function rankName(
  entry: Entry, terms: string[], options: Map<string, number>[],
): RankedMatch | undefined {
  const { company, words, former } = entry
  let edits = 0
  let partial: 'words' | 'prefix' | 'fragment' = 'words'
  for (const [i, choices] of options.entries()) {
    const distance = Math.min(...words.map(word => choices.get(word) ?? Infinity))
    edits += distance
    if (edits > 2) return
    if (distance || words.includes(terms[i])) continue
    if (!words.some(word => word.startsWith(terms[i]))) partial = 'fragment'
    else if (partial === 'words') partial = 'prefix'
  }
  const aligned = words.length === terms.length && options.every((choices, i) => choices.has(words[i]))
  const same = aligned && terms.every((term, i) => words[i] === term)
  return {
    company, source: former ? 'oldName' : 'name', edits, aligned,
    kind: edits ? 'spelling' : same ? 'normalized' : partial,
    extraWords: Math.max(0, words.length - terms.length),
  }
}

function compare(a: RankedMatch, b: RankedMatch): number {
  return priority[a.kind] - priority[b.kind]
    || a.edits - b.edits
    || Number(a.source === 'oldName') - Number(b.source === 'oldName')
    || a.extraWords - b.extraWords
    || a.company.name.localeCompare(b.company.name, 'en')
    || a.company.cin.localeCompare(b.company.cin, 'en')
}

export function orderedUnique(hits: RankedMatch[]): RankedMatch[] {
  const best = new Map<string, RankedMatch>()
  for (const hit of hits) {
    const previous = best.get(hit.company.cin)
    if (!previous || compare(hit, previous) < 0) best.set(hit.company.cin, hit)
  }
  return [...best.values()].sort(compare)
}
