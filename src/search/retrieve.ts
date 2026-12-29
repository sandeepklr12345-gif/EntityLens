import type { Company } from '../data/companies.ts'
import { buildExactIndex } from '../data/exactIndex.ts'
import { maxQueryLength } from './contracts.ts'
import { editDistance } from './distance.ts'
import { identifier, literalName, nameTokens } from './normalize.ts'
import { buildVocabulary } from './vocabulary.ts'
import { rankName, orderedUnique, type RankedMatch } from './ranking.ts'

type Entry = { company: Company; words: string[]; former: boolean }

export function buildRetriever(rows: readonly Company[]) {
  const exact = buildExactIndex(rows)
  const postings = new Map<string, Entry[]>()
  const joinedPairs = new Map<string, string[]>()
  function index(company: Company, name: string, former: boolean) {
    const entry = { company, words: nameTokens(name), former }
    for (let i = 1; i < entry.words.length; i++) {
      const pair = entry.words.slice(i - 1, i + 1)
      joinedPairs.set(pair.join(''), pair)
    }
    for (const word of new Set(entry.words)) {
      if (!postings.has(word)) postings.set(word, [])
      postings.get(word)!.push(entry)
    }
  }
  for (const c of rows) {
    index(c, c.name, false)
    if (c.oldName) index(c, c.oldName, true)
  }
  const resolve = buildVocabulary(postings.keys())

  function names(term: string): RankedMatch[] {
    // Literal spelling takes priority over abbreviation expansion. For example,
    // a registered "Private Limited" and a historical "Pvt Ltd" can coexist.
    const literal: RankedMatch[] = []
    for (const source of ['name', 'oldName'] as const) {
      for (const company of exact(source, term)) {
        literal.push({ company, source, kind: 'exact', edits: 0, extraWords: 0 })
      }
    }
    if (literal.length) return orderedUnique(literal)

    const tokens = nameTokens(term).flatMap(word =>
      postings.has(word) ? [word] : joinedPairs.get(word) ?? [word])
    if (!tokens.length) return []
    const options = tokens.map(resolve)
    if (options.some(words => !words.size)) return []

    // Start with the rarest term. Match all words within one name, never
    // stitching a current name together with part of its former name.
    const size = (words: Map<string, number>) =>
      [...words.keys()].reduce((n, word) => n + postings.get(word)!.length, 0)
    const seed = options.reduce((a, b) => size(a) <= size(b) ? a : b)
    const candidates = new Set<Entry>()
    for (const word of seed.keys()) {
      for (const entry of postings.get(word)!) candidates.add(entry)
    }

    const hits: RankedMatch[] = []
    for (const entry of candidates) {
      const hit = rankName(entry, tokens, options)
      if (hit) hits.push(hit)
    }
    // Avoid adding a longer legal variant to a query for a specific full name.
    const aligned = hits.filter(hit => hit.aligned)
    return orderedUnique(tokens.at(-1) === 'limited' && aligned.length ? aligned : hits)
  }

  function matches(query: string): RankedMatch[] {
    if (query.length > maxQueryLength) return []
    const cin = identifier(query)
    if (!cin) return names(literalName(query))
    const complete = cin.length >= 21
    const records = complete ? exact('cin', cin) : rows.filter(row => row.cin.includes(cin))
    return orderedUnique(records.map(company => ({
      company, source: 'cin', kind: complete ? 'exact' : 'fragment', edits: 0, extraWords: 0,
    })))
  }

  function find(query: string): readonly Company[] {
    return matches(query).map(hit => hit.company)
  }

  // Never silently substitute one legal identifier for another. Call only
  // after a miss; near-complete identifiers need explicit user confirmation.
  function suggest(query: string): readonly Company[] {
    if (query.length > maxQueryLength) return []
    const cin = identifier(query)
    if (!cin || cin.length < 20 || cin.length > 22 || exact('cin', cin).length) return []
    return rows.filter(c => editDistance(cin, c.cin, 1) === 1)
  }

  return { find, matches, suggest }
}
