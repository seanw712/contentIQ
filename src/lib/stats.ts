import type { AppData, BlockResult, ExerciseId, SessionRecord } from './types'
import { localDateISO } from './storage'

export interface DayPoint {
  dateISO: string
  /** Mean level across blocks that day, per exercise */
  byExercise: Partial<Record<ExerciseId, number>>
  accuracy: number
  blocks: number
}

/** Sessions collapsed into per-day training points, oldest first */
export function dailyPoints(sessions: SessionRecord[]): DayPoint[] {
  const byDay = new Map<string, BlockResult[]>()
  for (const s of sessions) {
    if (s.blocks.length === 0) continue
    const arr = byDay.get(s.dateISO) ?? []
    arr.push(...s.blocks)
    byDay.set(s.dateISO, arr)
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([dateISO, blocks]) => {
      const byExercise: Partial<Record<ExerciseId, number>> = {}
      const grouped = new Map<ExerciseId, BlockResult[]>()
      for (const b of blocks) {
        const g = grouped.get(b.exerciseId) ?? []
        g.push(b)
        grouped.set(b.exerciseId, g)
      }
      for (const [id, g] of grouped) {
        byExercise[id] = g.reduce((sum, b) => sum + b.levelAfter, 0) / g.length
      }
      const accuracy = blocks.reduce((s2, b) => s2 + b.accuracy, 0) / blocks.length
      return { dateISO, byExercise, accuracy, blocks: blocks.length }
    })
}

/**
 * Working Memory Index: mean % change of current level vs baseline across
 * exercises trained at least twice. Honest framing: this tracks improvement
 * on the trained tasks (near transfer), not general intelligence.
 */
export function wmIndex(data: AppData): number | null {
  const ratios: number[] = []
  for (const state of Object.values(data.exercises)) {
    if (state.baseline !== null && state.timesPlayed >= 2 && state.baseline > 0) {
      ratios.push(state.level / state.baseline)
    }
  }
  if (ratios.length === 0) return null
  const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length
  return Math.round((mean - 1) * 100)
}

export function sessionsThisWeek(sessions: SessionRecord[], now = Date.now()): number {
  const d = new Date(now)
  // ISO week: Monday start
  const day = (d.getDay() + 6) % 7
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day)
  const mondayISO = localDateISO(monday.getTime())
  const seen = new Set<string>()
  for (const s of sessions) {
    if (s.completedAt !== null && s.dateISO >= mondayISO) seen.add(s.id)
  }
  return seen.size
}

/**
 * Training-day streak with a rest-day allowance: counts trained days walking
 * back from today, and survives single missed days (breaks only after 2+
 * consecutive missed days). Streak-repair mechanics measurably outlast
 * hard-reset streaks, and for ADHD users a punitive reset is a churn event.
 */
export function currentStreak(sessions: SessionRecord[], now = Date.now()): number {
  const days = new Set(sessions.filter((s) => s.blocks.length > 0).map((s) => s.dateISO))
  if (days.size === 0) return 0
  const base = new Date(now)
  const isoAt = (offset: number) =>
    localDateISO(new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset).getTime())
  // Streak is alive if today or yesterday was trained
  if (!days.has(isoAt(0)) && !days.has(isoAt(1))) return 0
  let streak = 0
  let missed = 0
  for (let offset = 0; offset < 3660; offset++) {
    if (days.has(isoAt(offset))) {
      streak++
      missed = 0
    } else {
      missed++
      if (missed >= 2) break
    }
  }
  return streak
}

/** Exponential moving average — smooths noisy day-to-day accuracy */
export function ema(values: number[], alpha = 0.3): number[] {
  const out: number[] = []
  let prev: number | null = null
  for (const v of values) {
    prev = prev === null ? v : alpha * v + (1 - alpha) * prev
    out.push(prev)
  }
  return out
}

export function totalTrainingMinutes(sessions: SessionRecord[]): number {
  const ms = sessions.flatMap((s) => s.blocks).reduce((sum, b) => sum + b.durationMs, 0)
  return Math.round(ms / 60000)
}

/** Program day count: distinct days with at least one completed block */
export function trainingDays(sessions: SessionRecord[]): number {
  return new Set(sessions.filter((s) => s.blocks.length > 0).map((s) => s.dateISO)).size
}

/** Last N calendar days (oldest→newest) with whether the user trained */
export function trainingCalendar(
  sessions: SessionRecord[],
  daysBack: number,
  now = Date.now(),
): { dateISO: string; trained: boolean }[] {
  const trained = new Set(sessions.filter((s) => s.blocks.length > 0).map((s) => s.dateISO))
  const out: { dateISO: string; trained: boolean }[] = []
  const base = new Date(now)
  for (let i = daysBack - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i)
    const iso = localDateISO(d.getTime())
    out.push({ dateISO: iso, trained: trained.has(iso) })
  }
  return out
}
