export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function sample<T>(arr: readonly T[], n: number): T[] {
  return shuffle(arr).slice(0, n)
}

export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/** Pick an element that differs from `not` (used to avoid accidental repeats) */
export function pickOther<T>(arr: readonly T[], not: T): T {
  if (arr.length < 2) return arr[0]
  let v = pick(arr)
  while (v === not) v = pick(arr)
  return v
}

/**
 * Build a stimulus sequence with a controlled number of n-back matches.
 * Standard for n-back training: ~6 targets per ~20+n trials, rest non-targets.
 */
export function nBackSequence<T>(pool: readonly T[], length: number, n: number, targets: number): T[] {
  const seq: T[] = []
  // Choose target positions among indices that can be matches (i >= n)
  const candidates: number[] = []
  for (let i = n; i < length; i++) candidates.push(i)
  const targetSet = new Set(sample(candidates, Math.min(targets, candidates.length)))
  for (let i = 0; i < length; i++) {
    if (targetSet.has(i)) {
      seq.push(seq[i - n])
    } else {
      // Avoid accidental matches so scoring stays unambiguous
      let v = pick(pool)
      while (i >= n && v === seq[i - n]) v = pick(pool)
      seq.push(v)
    }
  }
  return seq
}
