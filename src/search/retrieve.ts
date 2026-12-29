import type { Company } from '../data/companies.ts'
import { buildExactIndex } from '../data/exactIndex.ts'
import { maxQueryLength } from './contracts.ts'
import { editDistance } from './distance.ts'
import { identifier, literalName, nameTokens } from './normalize.ts'
import { buildVocabulary } from './vocabulary.ts'

type Entry = { company: Company; words: string[]; former: boolean }

function unique(records: readonly Company[]): Company[] {
  const byNumber = new Map<string, Company>()
  for (const c of records) byNumber.set(c.cin, c)
  return [...byNumber.values()]
}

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

  function names(term: string): Company[] {
    // Literal spelling takes priority over abbreviation expansion. For example,
    // a registered "Private Limited" and a historical "Pvt Ltd" can coexist.
    const literal = [...exact('name', term), ...exact('oldName', term)]
    if (literal.length) return unique(literal)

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

    const hits: { entry: Entry; edits: number; full: boolean }[] = []
    for (const entry of candidates) {
      const edits = options.reduce((total, choices) =>
        total + Math.min(...entry.words.map(word => choices.get(word) ?? Infinity)), 0)
      if (edits > 2) continue
      // A full legal name with a typo should not pull in a longer "India"
      // or "Private" variant if the supplied terms already align one-to-one.
      const full = entry.words.length === tokens.length &&
        options.every((choices, i) => choices.has(entry.words[i]))
      hits.push({ entry, edits, full })
    }
    const hasFullName = tokens.at(-1) === 'limited' && hits.some(hit => hit.full)
    const ordered = hits.filter(hit => !hasFullName || hit.full)
      .sort((a, b) => a.edits - b.edits || Number(a.entry.former) - Number(b.entry.former))
    return unique(ordered.map(hit => hit.entry.company))
  }

  function find(query: string): readonly Company[] {
    if (query.length > maxQueryLength) return []
    const cin = identifier(query)
    if (!cin) return names(literalName(query))
    if (cin.length >= 21) return exact('cin', cin)
    return rows.filter(row => row.cin.includes(cin))
  }

  // Never silently substitute one legal identifier for another. Call only
  // after a miss; near-complete identifiers need explicit user confirmation.
  function suggest(query: string): readonly Company[] {
    if (query.length > maxQueryLength) return []
    const cin = identifier(query)
    if (!cin || cin.length < 20 || cin.length > 22 || exact('cin', cin).length) return []
    return rows.filter(c => editDistance(cin, c.cin, 1) === 1)
  }

  return { find, suggest }
}
