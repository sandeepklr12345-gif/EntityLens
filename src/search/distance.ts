// For different strings at most one character apart in length, the first
// mismatch must be the edit. Check its suffix without allocating DP rows.
function oneEdit(a: string, b: string): boolean {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length !== b.length) {
    const longer = a.length > b.length ? a : b
    const shorter = a.length > b.length ? b : a
    for (; i < shorter.length; i++) if (longer[i + 1] !== shorter[i]) return false
    return true
  }
  if (a[i] === b[i + 1] && a[i + 1] === b[i]) i++ // adjacent swap
  for (i++; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

// Bounded optimal string alignment. Insertion, deletion, replacement and
// swapping adjacent characters each cost one. Above the limit return limit + 1.
export function editDistance(a: string, b: string, limit: number): number {
  if (a === b) return 0
  const outside = limit + 1
  if (Math.abs(a.length - b.length) > limit) return outside
  if (!a.length || !b.length) return Math.max(a.length, b.length)

  if (limit === 1) return oneEdit(a, b) ? 1 : outside

  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  let older = new Array<number>(b.length + 1).fill(outside)
  let current = older.slice()
  for (let i = 1; i <= a.length; i++) {
    // Any alignment within budget stays inside this diagonal band.
    const from = Math.max(1, i - limit)
    const to = Math.min(b.length, i + limit)
    current[from - 1] = from === 1 ? i : outside
    if (to < b.length) current[to + 1] = outside
    let best = outside
    for (let j = from; j <= to; j++) {
      let cost = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + Number(a[i - 1] !== b[j - 1]),
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cost = Math.min(cost, older[j - 2] + 1)
      }
      current[j] = cost
      best = Math.min(best, cost)
    }
    if (best > limit) return outside
    const spare = older
    older = previous
    previous = current
    current = spare
  }
  return Math.min(outside, previous[b.length])
}
