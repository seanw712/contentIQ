/**
 * Adaptive difficulty. Span-type tasks use a 1-up / 1-down staircase on
 * round outcomes, which converges on ~50% success — the "edge of ability"
 * zone that adaptive-training studies target. N-back uses accuracy
 * thresholds per block (raise n at >=80%, lower below 50%), following the
 * Jaeggi / Brain Workshop convention.
 */

export interface StaircaseBounds {
  min: number
  max: number
}

export function stepLevel(level: number, success: boolean, bounds: StaircaseBounds): number {
  const next = success ? level + 1 : level - 1
  return Math.max(bounds.min, Math.min(bounds.max, next))
}

export function nBackNext(n: number, accuracy: number, bounds: StaircaseBounds): number {
  if (accuracy >= 0.8) return Math.min(bounds.max, n + 1)
  if (accuracy < 0.5) return Math.max(bounds.min, n - 1)
  return n
}

/**
 * Where to start the next block: resume at the consolidated level, dropping
 * one step after a long gap (>7 days) so re-entry after a break feels fair
 * rather than punishing — an adherence principle for ADHD users.
 */
export function resumeLevel(
  level: number,
  lastPlayedAt: number | null,
  now: number,
  bounds: StaircaseBounds,
): number {
  if (lastPlayedAt !== null && now - lastPlayedAt > 7 * 24 * 3600 * 1000) {
    return Math.max(bounds.min, level - 1)
  }
  return Math.max(bounds.min, Math.min(bounds.max, level))
}
