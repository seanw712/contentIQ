import { describe, expect, it } from 'vitest'
import { stepLevel, nBackNext, resumeLevel } from './adaptive'
import { nBackSequence } from './random'
import { buildSession } from './scheduler'
import { EXERCISES, EXERCISE_BY_ID, START_LEVELS } from './registry'
import { freshData, sweepStaleSessions } from './storage'
import { currentStreak, dailyPoints, sessionsThisWeek, wmIndex } from './stats'
import type { AppData, BlockResult, ExerciseId, SessionRecord } from './types'

const bounds = { min: 1, max: 9 }

describe('adaptive staircase', () => {
  it('steps up on success, down on failure, clamped', () => {
    expect(stepLevel(3, true, bounds)).toBe(4)
    expect(stepLevel(3, false, bounds)).toBe(2)
    expect(stepLevel(1, false, bounds)).toBe(1)
    expect(stepLevel(9, true, bounds)).toBe(9)
  })

  it('n-back thresholds: up at >=80%, down below 50%, hold otherwise', () => {
    expect(nBackNext(2, 0.9, bounds)).toBe(3)
    expect(nBackNext(2, 0.8, bounds)).toBe(3)
    expect(nBackNext(2, 0.7, bounds)).toBe(2)
    expect(nBackNext(2, 0.5, bounds)).toBe(2)
    expect(nBackNext(2, 0.4, bounds)).toBe(1)
    expect(nBackNext(1, 0.1, bounds)).toBe(1)
  })

  it('drops one level after a >7 day gap', () => {
    const now = Date.now()
    const eightDays = now - 8 * 24 * 3600 * 1000
    const twoDays = now - 2 * 24 * 3600 * 1000
    expect(resumeLevel(5, eightDays, now, bounds)).toBe(4)
    expect(resumeLevel(5, twoDays, now, bounds)).toBe(5)
    expect(resumeLevel(5, null, now, bounds)).toBe(5)
    expect(resumeLevel(1, eightDays, now, bounds)).toBe(1)
  })
})

describe('n-back sequence generation', () => {
  it('contains exactly the requested number of matches and no accidental ones', () => {
    const pool = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
    for (const n of [1, 2, 3, 4]) {
      for (let rep = 0; rep < 50; rep++) {
        const len = 20 + n
        const seq = nBackSequence(pool, len, n, 6)
        let matches = 0
        for (let i = n; i < len; i++) if (seq[i] === seq[i - n]) matches++
        expect(matches).toBe(6)
      }
    }
  })
})

function dataWithHistory(mutate?: (d: AppData) => void): AppData {
  const d = freshData(START_LEVELS)
  mutate?.(d)
  return d
}

function block(exerciseId: ExerciseId, over: Partial<BlockResult> = {}): BlockResult {
  return {
    exerciseId,
    startedAt: Date.now(),
    durationMs: 240_000,
    levelBefore: 3,
    levelAfter: 3,
    maxLevel: 3,
    accuracy: 0.8,
    roundsWon: 2,
    roundsTotal: 4,
    ...over,
  }
}

function session(dateISO: string, ids: ExerciseId[], completed = true): SessionRecord {
  return {
    id: `t-${dateISO}-${ids.join('.')}`,
    dateISO,
    startedAt: Date.parse(`${dateISO}T10:00:00`),
    completedAt: completed ? Date.parse(`${dateISO}T10:25:00`) : null,
    planned: ids,
    blocks: ids.map((id) => block(id)),
  }
}

describe('session scheduler', () => {
  it('never repeats an exercise within a session', () => {
    for (let i = 0; i < 100; i++) {
      const plan = buildSession(EXERCISES, dataWithHistory(), 5)
      expect(new Set(plan).size).toBe(5)
    }
  })

  it('limits overlap with the previous session to 2 exercises', () => {
    const prev: ExerciseId[] = [
      'dual-n-back',
      'operation-span',
      'corsi-backward',
      'running-span',
      'matrix-span',
    ]
    const d = dataWithHistory((data) => {
      data.sessions.push(session('2026-07-28', prev))
      for (const id of prev) data.exercises[id].lastPlayedAt = Date.now() - 3600_000
    })
    for (let i = 0; i < 100; i++) {
      const plan = buildSession(EXERCISES, d, 5)
      const overlap = plan.filter((id) => prev.includes(id)).length
      expect(overlap).toBeLessThanOrEqual(2)
    }
  })

  it('covers at least 3 domains per 5-block session', () => {
    for (let i = 0; i < 100; i++) {
      const plan = buildSession(EXERCISES, dataWithHistory(), 5)
      const domains = new Set(plan.map((id) => EXERCISE_BY_ID[id].domain))
      expect(domains.size).toBeGreaterThanOrEqual(3)
    }
  })

  it('prefers least-recently-played exercises', () => {
    const d = dataWithHistory((data) => {
      // Everything played recently except two stale exercises
      const now = Date.now()
      for (const m of EXERCISES) data.exercises[m.id].lastPlayedAt = now - 1000
      data.exercises['keep-track'].lastPlayedAt = now - 30 * 24 * 3600 * 1000
      data.exercises['symmetry-span'].lastPlayedAt = now - 30 * 24 * 3600 * 1000
    })
    let hits = 0
    const runs = 50
    for (let i = 0; i < runs; i++) {
      const plan = buildSession(EXERCISES, d, 5)
      if (plan.includes('keep-track') && plan.includes('symmetry-span')) hits++
    }
    expect(hits / runs).toBeGreaterThan(0.9)
  })

  it('does not schedule the same task back-to-back domains when avoidable', () => {
    const plan = buildSession(EXERCISES, dataWithHistory(), 6)
    let adjacentSameDomain = 0
    for (let i = 1; i < plan.length; i++) {
      if (EXERCISE_BY_ID[plan[i]].domain === EXERCISE_BY_ID[plan[i - 1]].domain) adjacentSameDomain++
    }
    expect(adjacentSameDomain).toBeLessThanOrEqual(2)
  })
})

describe('sweepStaleSessions', () => {
  it('finalizes yesterday’s open sessions with work, drops empty shells, keeps today’s', () => {
    const d = dataWithHistory((data) => {
      const worked = session('2026-07-27', ['corsi-backward'], false)
      const empty = { ...session('2026-07-27', ['dual-n-back'], false), id: 'empty', blocks: [] }
      const today = session('2026-07-29', ['matrix-span'], false)
      data.sessions.push(worked, empty, today)
    })
    const out = sweepStaleSessions(d, '2026-07-29')
    expect(out.sessions.find((s) => s.id === 'empty')).toBeUndefined()
    const worked = out.sessions.find((s) => s.dateISO === '2026-07-27')!
    expect(worked.completedAt).not.toBeNull()
    const last = worked.blocks[worked.blocks.length - 1]
    expect(worked.completedAt).toBe(last.startedAt + last.durationMs)
    const today = out.sessions.find((s) => s.dateISO === '2026-07-29')!
    expect(today.completedAt).toBeNull()
  })

  it('returns the same object when nothing is stale', () => {
    const d = dataWithHistory((data) => {
      data.sessions.push(session('2026-07-29', ['corsi-backward'], false))
    })
    expect(sweepStaleSessions(d, '2026-07-29')).toBe(d)
  })
})

describe('stats', () => {
  it('computes wmIndex as mean % level change vs baseline', () => {
    const d = dataWithHistory((data) => {
      data.exercises['dual-n-back'] = {
        level: 4,
        best: 4,
        lastPlayedAt: Date.now(),
        timesPlayed: 5,
        baseline: 2,
      }
      data.exercises['corsi-backward'] = {
        level: 3,
        best: 4,
        lastPlayedAt: Date.now(),
        timesPlayed: 5,
        baseline: 3,
      }
    })
    // (4/2 + 3/3)/2 = 1.5 → +50%
    expect(wmIndex(d)).toBe(50)
  })

  it('returns null wmIndex before any exercise has 2+ plays', () => {
    expect(wmIndex(dataWithHistory())).toBeNull()
  })

  it('counts streaks across consecutive days', () => {
    const today = new Date()
    const iso = (offset: number) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset)
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${d.getFullYear()}-${m}-${day}`
    }
    const sessions = [session(iso(2), ['corsi-backward']), session(iso(1), ['dual-n-back']), session(iso(0), ['matrix-span'])]
    expect(currentStreak(sessions)).toBe(3)
    // One rest day is forgiven: trained 3 days ago and today → streak of 2... but
    // 2+ consecutive missed days break it
    const oneGap = [session(iso(2), ['corsi-backward']), session(iso(0), ['dual-n-back'])]
    expect(currentStreak(oneGap)).toBe(2)
    const twoGaps = [session(iso(3), ['corsi-backward']), session(iso(0), ['dual-n-back'])]
    expect(currentStreak(twoGaps)).toBe(1)
    // Trained yesterday but not yet today → streak survives
    const pending = [session(iso(2), ['corsi-backward']), session(iso(1), ['dual-n-back'])]
    expect(currentStreak(pending)).toBe(2)
  })

  it('aggregates daily points sorted by date', () => {
    const sessions = [
      session('2026-07-20', ['dual-n-back']),
      session('2026-07-18', ['corsi-backward']),
      session('2026-07-20', ['corsi-backward']),
    ]
    const points = dailyPoints(sessions)
    expect(points.map((p) => p.dateISO)).toEqual(['2026-07-18', '2026-07-20'])
    expect(points[1].blocks).toBe(2)
  })

  it('counts completed sessions this ISO week only', () => {
    const now = Date.now()
    const today = new Date(now)
    const iso = (offset: number) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset)
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${d.getFullYear()}-${m}-${day}`
    }
    const dow = (today.getDay() + 6) % 7 // days since Monday
    const sessions = [session(iso(0), ['dual-n-back']), session(iso(dow + 1), ['corsi-backward'])]
    expect(sessionsThisWeek(sessions, now)).toBe(1)
  })
})
