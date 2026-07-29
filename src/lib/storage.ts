import type { AppData, ExerciseId, ExerciseState, Settings } from './types'

const KEY = 'spanlab.v1'
const VERSION = 1

export const EXERCISE_IDS: ExerciseId[] = [
  'dual-n-back',
  'operation-span',
  'symmetry-span',
  'corsi-backward',
  'digit-span-backward',
  'running-span',
  'keep-track',
  'matrix-span',
]

/**
 * Evidence-aligned defaults: ~20-minute sessions (5 blocks), 4 sessions/week
 * over 6 weeks (~24 sessions). Spacing research favors 3-4x/week over the
 * daily Cogmed grind, and adult-ADHD trials tolerated ~15-25 min sessions
 * far better than 40-minute ones.
 */
export const DEFAULT_SETTINGS: Settings = {
  soundEnabled: true,
  blocksPerSession: 5,
  weeklyGoal: 4,
  programWeeks: 6,
  reducedMotion: false,
}

function freshExerciseState(startLevel: number): ExerciseState {
  return { level: startLevel, best: startLevel, lastPlayedAt: null, timesPlayed: 0, baseline: null }
}

export function freshData(startLevels: Record<ExerciseId, number>, now = Date.now()): AppData {
  const exercises = {} as Record<ExerciseId, ExerciseState>
  for (const id of EXERCISE_IDS) exercises[id] = freshExerciseState(startLevels[id])
  return {
    version: VERSION,
    createdAt: now,
    settings: { ...DEFAULT_SETTINGS },
    exercises,
    sessions: [],
    onboarded: false,
  }
}

export function loadData(startLevels: Record<ExerciseId, number>): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return freshData(startLevels)
    const parsed = JSON.parse(raw) as AppData
    if (!parsed || parsed.version !== VERSION) return freshData(startLevels)
    // Merge defensively: new exercises/settings added in updates get defaults.
    const merged = freshData(startLevels, parsed.createdAt)
    return {
      ...merged,
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
      exercises: { ...merged.exercises, ...parsed.exercises },
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    }
  } catch {
    return freshData(startLevels)
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // Storage full or unavailable — training still works, persistence doesn't.
  }
}

export function clearData(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* noop */
  }
}

export function exportJSON(data: AppData): string {
  return JSON.stringify(data, null, 2)
}

/**
 * Finalize sessions left open on a previous day (tab closed mid-session):
 * stamp completedAt on ones that did real work so streaks, the weekly ring
 * and program counts keep the day; drop empty shells.
 */
export function sweepStaleSessions(data: AppData, todayISO: string): AppData {
  const stale = data.sessions.some((s) => s.completedAt === null && s.dateISO < todayISO)
  if (!stale) return data
  const sessions = data.sessions
    .filter((s) => !(s.completedAt === null && s.dateISO < todayISO && s.blocks.length === 0))
    .map((s) => {
      if (s.completedAt !== null || s.dateISO >= todayISO) return s
      const last = s.blocks[s.blocks.length - 1]
      return { ...s, completedAt: last.startedAt + last.durationMs }
    })
  return { ...data, sessions }
}

export function localDateISO(ts = Date.now()): string {
  const d = new Date(ts)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
