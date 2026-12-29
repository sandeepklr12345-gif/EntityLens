import { editDistance } from './distance.ts'

function add(index: Map<string, Set<string>>, key: string, word: string) {
  if (!index.has(key)) index.set(key, new Set())
  index.get(key)!.add(word)
}

function trigrams(word: string): string[] {
  const grams: string[] = []
  for (let i = 0; i + 3 <= word.length; i++) grams.push(word.slice(i, i + 3))
  return grams
}

// Resolve spelling once per distinct word, not once per company.
export function buildVocabulary(words: Iterable<string>) {
  const prefixes = new Map<string, Set<string>>()
  const grams = new Map<string, Set<string>>()
  const lengths = new Map<string, Set<string>>()
  for (const word of words) {
    add(lengths, String(word.length), word)
    for (let i = 1; i <= word.length; i++) add(prefixes, word.slice(0, i), word)
    for (const gram of trigrams(word)) add(grams, gram, word)
  }

  return function resolve(term: string): Map<string, number> {
    const matches = new Map<string, number>()
    for (const word of prefixes.get(term) ?? []) matches.set(word, 0)
    if (term.length < 3) return matches

    const candidates = new Set<string>()
    const pieces = trigrams(term)
    for (const gram of pieces) {
      for (const word of grams.get(gram) ?? []) candidates.add(word)
    }
    const limit = term.length < 4 ? 0 : term.length < 9 ? 1 : 2
    // One adjacent swap can disrupt four trigrams. Short tokens may share
    // none after a valid edit, so include their nearby length buckets too.
    if (limit && pieces.length <= 4 * limit) {
      for (let n = term.length - limit; n <= term.length + limit; n++) {
        for (const word of lengths.get(String(n)) ?? []) candidates.add(word)
      }
    }
    for (const word of candidates) {
      if (matches.has(word)) continue
      if (word.includes(term)) {
        matches.set(word, 0)
      } else if (limit && Math.abs(word.length - term.length) <= limit) {
        const distance = editDistance(term, word, limit)
        if (distance <= limit) matches.set(word, distance)
      }
    }
    return matches
  }
}
