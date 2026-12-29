// Keep a literal form: two companies can differ only in the spelling of a suffix.
export function literalName(input: string): string {
  return input.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ')
}

export function nameTokens(input: string): string[] {
  return literalName(input)
    .replace(/\bp\.?\s*v\.?\s*t\.?\b/g, 'private')
    .replace(/\bl\.?\s*t\.?\s*d\.?\b/g, 'limited')
    .match(/[a-z0-9]+/g) ?? []
}

// Only accept separators that commonly occur in a formatted company number.
// A single digit in an otherwise ordinary name should not trigger CIN correction.
export function identifier(input: string): string | undefined {
  const key = input.normalize('NFKC').replace(/[\s-]/g, '').toUpperCase()
  if (!/^[A-Z0-9]+$/.test(key)) return
  if (/^\d+$/.test(key) || /^[A-Z]\d/.test(key) || /\d{2}/.test(key)) return key
}
