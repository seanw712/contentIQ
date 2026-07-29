import { useCallback, useRef, useState } from 'react'
import type { ExerciseMeta } from '../lib/types'
import { stepLevel } from '../lib/adaptive'

export interface BlockSummary {
  levelAfter: number
  maxLevel: number
  accuracy: number
  roundsWon: number
  roundsTotal: number
}

export type RoundOutcome = 'up' | 'down' | 'hold'

export interface BlockEngine {
  level: number
  /** 0-based index of the current round */
  round: number
  roundsTotal: number
  finished: boolean
  lastOutcome: RoundOutcome | null
  /** Report a finished round; returns the level for the next round */
  completeRound: (outcome: RoundOutcome, accuracy: number) => number
}

/**
 * Shared per-block engine: tracks rounds, applies the staircase, and emits a
 * summary when the block's rounds are done. Exercises decide the outcome of
 * each round (span tasks: perfect recall = 'up'; n-back maps accuracy
 * thresholds to up/hold/down).
 *
 * completeRound is intentionally STABLE (all mutable state lives in refs):
 * exercises invoke it from memoized timer chains, so a version that closed
 * over level/round state would go stale the moment a round left them
 * unchanged, and the block would never finish.
 */
export function useBlockEngine(meta: ExerciseMeta, startLevel: number, onFinish: (s: BlockSummary) => void): BlockEngine {
  const [level, setLevel] = useState(startLevel)
  const [round, setRound] = useState(0)
  const [lastOutcome, setLastOutcome] = useState<RoundOutcome | null>(null)
  const [finished, setFinished] = useState(false)

  const levelRef = useRef(startLevel)
  const roundRef = useRef(0)
  const doneRef = useRef(false)
  const failStreak = useRef(0)
  const acc = useRef({ maxLevel: startLevel, accSum: 0, won: 0 })
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish

  const completeRound = useCallback(
    (outcome: RoundOutcome, accuracy: number): number => {
      if (doneRef.current) return levelRef.current
      const bounds = { min: meta.minLevel, max: meta.maxLevel }
      const cur = levelRef.current
      let effective = outcome
      if (outcome === 'down' && meta.gentleDown) {
        failStreak.current += 1
        // 2-down/1-up: only the second consecutive miss steps the level down
        if (failStreak.current < 2) effective = 'hold'
        else failStreak.current = 0
      } else if (outcome === 'up') {
        failStreak.current = 0
      }
      const next = effective === 'hold' ? cur : stepLevel(cur, effective === 'up', bounds)
      acc.current.accSum += accuracy
      if (outcome === 'up') acc.current.won += 1
      acc.current.maxLevel = Math.max(acc.current.maxLevel, next)
      levelRef.current = next
      setLastOutcome(effective)
      setLevel(next)
      const nextRound = roundRef.current + 1
      roundRef.current = nextRound
      setRound(nextRound)
      if (nextRound >= meta.rounds) {
        doneRef.current = true
        setFinished(true)
        onFinishRef.current({
          levelAfter: next,
          maxLevel: acc.current.maxLevel,
          accuracy: acc.current.accSum / meta.rounds,
          roundsWon: acc.current.won,
          roundsTotal: meta.rounds,
        })
      }
      return next
    },
    [meta],
  )

  return { level, round, roundsTotal: meta.rounds, finished, lastOutcome, completeRound }
}

/** Props every exercise component receives from the session runner */
export interface ExerciseProps {
  meta: ExerciseMeta
  startLevel: number
  soundEnabled: boolean
  onFinish: (summary: BlockSummary) => void
}
