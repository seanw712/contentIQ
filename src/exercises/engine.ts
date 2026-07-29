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
 */
export function useBlockEngine(meta: ExerciseMeta, startLevel: number, onFinish: (s: BlockSummary) => void): BlockEngine {
  const [level, setLevel] = useState(startLevel)
  const [round, setRound] = useState(0)
  const [lastOutcome, setLastOutcome] = useState<RoundOutcome | null>(null)
  const [finished, setFinished] = useState(false)
  const acc = useRef({ maxLevel: startLevel, accSum: 0, won: 0 })
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish

  const completeRound = useCallback(
    (outcome: RoundOutcome, accuracy: number): number => {
      const bounds = { min: meta.minLevel, max: meta.maxLevel }
      const next =
        outcome === 'hold' ? level : stepLevel(level, outcome === 'up', bounds)
      acc.current.accSum += accuracy
      if (outcome === 'up') acc.current.won += 1
      acc.current.maxLevel = Math.max(acc.current.maxLevel, next)
      setLastOutcome(outcome)
      setLevel(next)
      const nextRound = round + 1
      setRound(nextRound)
      if (nextRound >= meta.rounds) {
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
    [level, round, meta],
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
