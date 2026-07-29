import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { AppData, BlockResult, SessionRecord, Settings } from '../lib/types'
import { loadData, saveData, clearData, freshData, localDateISO, sweepStaleSessions } from '../lib/storage'
import { START_LEVELS, EXERCISE_BY_ID } from '../lib/registry'
import { buildSession } from '../lib/scheduler'

interface Store {
  data: AppData
  /** Today's planned session (existing incomplete one, or a new plan) */
  planSession: () => SessionRecord
  recordBlock: (sessionId: string, result: BlockResult) => void
  completeSession: (sessionId: string) => void
  abandonSession: (sessionId: string) => void
  updateSettings: (patch: Partial<Settings>) => void
  completeOnboarding: () => void
  resetAll: () => void
}

const StoreContext = createContext<Store | null>(null)

let idCounter = 0
function newId(): string {
  idCounter += 1
  return `s-${Date.now().toString(36)}-${idCounter}`
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => sweepStaleSessions(loadData(START_LEVELS), localDateISO()))
  const dataRef = useRef(data)
  dataRef.current = data

  const persist = useCallback((next: AppData) => {
    // Update the ref synchronously so back-to-back actions (or StrictMode
    // double-invoked effects) never operate on stale data.
    dataRef.current = next
    setData(next)
    saveData(next)
  }, [])

  const planSession = useCallback((): SessionRecord => {
    const today = localDateISO()
    // Finalize anything left open across a day boundary (long-lived tabs)
    const swept = sweepStaleSessions(dataRef.current, today)
    if (swept !== dataRef.current) persist(swept)
    const cur = dataRef.current
    // Resume an in-progress session from today if one exists
    const open = [...cur.sessions]
      .reverse()
      .find((s) => s.completedAt === null && s.dateISO === today)
    if (open) return open

    const size = Math.max(3, Math.min(cur.settings.blocksPerSession, 8))
    const planned = buildSession(
      Object.values(EXERCISE_BY_ID),
      cur,
      size,
    )
    const session: SessionRecord = {
      id: newId(),
      dateISO: today,
      startedAt: Date.now(),
      completedAt: null,
      planned,
      blocks: [],
    }
    persist({ ...cur, sessions: [...cur.sessions, session] })
    return session
  }, [persist])

  const recordBlock = useCallback(
    (sessionId: string, result: BlockResult) => {
      const cur = dataRef.current
      const sessions = cur.sessions.map((s) =>
        s.id === sessionId ? { ...s, blocks: [...s.blocks, result] } : s,
      )
      const prev = cur.exercises[result.exerciseId]
      const meta = EXERCISE_BY_ID[result.exerciseId]
      const exercises = {
        ...cur.exercises,
        [result.exerciseId]: {
          level: result.levelAfter,
          best: Math.max(prev.best, result.maxLevel),
          lastPlayedAt: result.startedAt,
          timesPlayed: prev.timesPlayed + 1,
          // Baseline = level consolidated after the first block ever played
          baseline: prev.baseline ?? Math.max(meta.minLevel, result.levelAfter),
        },
      }
      persist({ ...cur, sessions, exercises })
    },
    [persist],
  )

  const completeSession = useCallback(
    (sessionId: string) => {
      const cur = dataRef.current
      persist({
        ...cur,
        sessions: cur.sessions.map((s) =>
          s.id === sessionId ? { ...s, completedAt: Date.now() } : s,
        ),
      })
    },
    [persist],
  )

  const abandonSession = useCallback(
    (sessionId: string) => {
      const cur = dataRef.current
      const s = cur.sessions.find((x) => x.id === sessionId)
      if (!s) return
      // Keep partial sessions that did real work; drop empty shells.
      const sessions =
        s.blocks.length === 0
          ? cur.sessions.filter((x) => x.id !== sessionId)
          : cur.sessions.map((x) => (x.id === sessionId ? { ...x, completedAt: Date.now() } : x))
      persist({ ...cur, sessions })
    },
    [persist],
  )

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      const cur = dataRef.current
      persist({ ...cur, settings: { ...cur.settings, ...patch } })
    },
    [persist],
  )

  const completeOnboarding = useCallback(() => {
    persist({ ...dataRef.current, onboarded: true })
  }, [persist])

  const resetAll = useCallback(() => {
    clearData()
    const next = freshData(START_LEVELS)
    persist(next)
  }, [persist])

  const value = useMemo(
    () => ({
      data,
      planSession,
      recordBlock,
      completeSession,
      abandonSession,
      updateSettings,
      completeOnboarding,
      resetAll,
    }),
    [data, planSession, recordBlock, completeSession, abandonSession, updateSettings, completeOnboarding, resetAll],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore outside StoreProvider')
  return ctx
}
