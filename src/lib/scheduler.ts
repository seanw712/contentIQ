import type { AppData, Domain, ExerciseId, ExerciseMeta } from './types'

/**
 * Builds each day's session from the exercise pool with variety constraints:
 *
 * 1. No exercise twice in one session.
 * 2. At most `MAX_OVERLAP` exercises shared with the previous session, so
 *    consecutive days feel different (task-variety principle from
 *    heterogeneous-training batteries, e.g. COGITO).
 * 3. Least-recently-used exercises are strongly preferred.
 * 4. Domain coverage: a session must span at least 3 of the 4 domains
 *    (verbal / visuospatial / updating / dual) when size allows.
 */

const MAX_OVERLAP = 2

export function buildSession(
  pool: readonly ExerciseMeta[],
  data: Pick<AppData, 'exercises' | 'sessions'>,
  size: number,
  rand: () => number = Math.random,
): ExerciseId[] {
  const n = Math.min(size, pool.length)
  const prev = lastCompletedSession(data)
  const prevSet = new Set(prev)

  // Recency rank: least recently used first; never-played first of all.
  const ranked = [...pool].sort((a, b) => {
    const ta = data.exercises[a.id]?.lastPlayedAt ?? -1
    const tb = data.exercises[b.id]?.lastPlayedAt ?? -1
    return ta - tb
  })

  const chosen: ExerciseMeta[] = []
  const domains = new Set<Domain>()
  let overlap = 0

  const eligible = (m: ExerciseMeta) => {
    if (chosen.some((c) => c.id === m.id)) return false
    if (prevSet.has(m.id) && overlap >= MAX_OVERLAP) return false
    return true
  }

  // Greedy pass with jitter: walk the LRU ranking, preferring new domains.
  const jittered = ranked
    .map((m, i) => ({ m, key: i + rand() * 1.5 }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.m)

  // First fill missing domains, then fill remaining slots by recency.
  for (const wantNewDomain of [true, false]) {
    for (const m of jittered) {
      if (chosen.length >= n) break
      if (!eligible(m)) continue
      if (wantNewDomain && domains.has(m.domain) && domains.size < Math.min(3, n)) continue
      chosen.push(m)
      domains.add(m.domain)
      if (prevSet.has(m.id)) overlap++
    }
  }

  // Safety net: if constraints were too tight, fill from ranking ignoring overlap.
  for (const m of ranked) {
    if (chosen.length >= n) break
    if (!chosen.some((c) => c.id === m.id)) chosen.push(m)
  }

  // Order the session for pacing: alternate domains so similar tasks
  // don't run back-to-back.
  return interleaveByDomain(chosen).map((m) => m.id)
}

function lastCompletedSession(data: Pick<AppData, 'sessions'>): ExerciseId[] {
  for (let i = data.sessions.length - 1; i >= 0; i--) {
    const s = data.sessions[i]
    if (s.blocks.length > 0) return s.blocks.map((b) => b.exerciseId)
  }
  return []
}

function interleaveByDomain(list: ExerciseMeta[]): ExerciseMeta[] {
  const byDomain = new Map<Domain, ExerciseMeta[]>()
  for (const m of list) {
    const arr = byDomain.get(m.domain) ?? []
    arr.push(m)
    byDomain.set(m.domain, arr)
  }
  const queues = [...byDomain.values()].sort((a, b) => b.length - a.length)
  const out: ExerciseMeta[] = []
  while (out.length < list.length) {
    for (const q of queues) {
      const item = q.shift()
      if (item) out.push(item)
    }
  }
  return out
}
