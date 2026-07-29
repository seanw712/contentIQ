import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlockEngine } from './engine'
import type { ExerciseProps } from './engine'
import { BigButton, Countdown, Prompt, RoundBar, RoundFeedback, Stage } from './common'
import { randInt, sample } from '../lib/random'
import { playCorrect, playIncorrect } from '../lib/audio'

const CELL_SHOW_MS = 750
/** Generous deadline — ADHD-aware: bounded so recall can't ride on slow judging, but not punishing */
const JUDGE_TIMEOUT_MS = 8000
const GRID = 4 // recall grid 4×4
const SYM = 8 // symmetry pattern 8×8

interface SymPattern {
  cells: boolean[]
  isSymmetric: boolean
}

function makePattern(): SymPattern {
  const half: boolean[][] = Array.from({ length: SYM }, () => Array<boolean>(SYM / 2).fill(false))
  let filled = 0
  const want = randInt(10, 14)
  while (filled < want) {
    const r = randInt(0, SYM - 1)
    const c = randInt(0, SYM / 2 - 1)
    if (!half[r][c]) {
      half[r][c] = true
      filled++
    }
  }
  const isSymmetric = Math.random() < 0.5
  const full: boolean[] = Array(SYM * SYM).fill(false)
  for (let r = 0; r < SYM; r++) {
    for (let c = 0; c < SYM / 2; c++) {
      full[r * SYM + c] = half[r][c]
      full[r * SYM + (SYM - 1 - c)] = half[r][c]
    }
  }
  if (!isSymmetric) {
    // Break the mirror on the right half at DISTINCT cells — repeated toggles
    // of one cell cancel out and would yield a symmetric grid labeled
    // "not symmetric"
    const want = randInt(2, 4)
    const flipped = new Set<number>()
    while (flipped.size < want) {
      const r = randInt(0, SYM - 1)
      const c = randInt(SYM / 2, SYM - 1)
      const idx = r * SYM + c
      if (flipped.has(idx)) continue
      flipped.add(idx)
      full[idx] = !full[idx]
    }
  }
  return { cells: full, isSymmetric }
}

type Phase = 'ready' | 'countdown' | 'judge' | 'cell' | 'recall' | 'feedback'

export default function SymmetrySpan({ meta, startLevel, soundEnabled, onFinish }: ExerciseProps) {
  const engine = useBlockEngine(meta, startLevel, onFinish)
  const [phase, setPhase] = useState<Phase>('ready')
  const [pattern, setPattern] = useState<SymPattern | null>(null)
  const [flash, setFlash] = useState<'good' | 'bad' | null>(null)
  const [shownCell, setShownCell] = useState<number | null>(null)
  const [item, setItem] = useState(0)
  const [picked, setPicked] = useState<number[]>([])

  const target = useRef<number[]>([])
  const answered = useRef(false)
  const judgeStats = useRef({ asked: 0, correct: 0 })
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      timers.current.forEach(clearTimeout)
    }
  }, [])

  const later = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      if (alive.current) fn()
    }, ms)
    timers.current.push(t)
  }, [])

  const setSize = engine.level

  const startRound = useCallback(() => {
    target.current = sample(
      Array.from({ length: GRID * GRID }, (_, i) => i),
      setSize,
    )
    setPicked([])
    beginItem(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setSize])

  const beginItem = useCallback((i: number) => {
    setItem(i)
    answered.current = false
    setFlash(null)
    setPattern(makePattern())
    setPhase('judge')
    const t = setTimeout(() => {
      if (alive.current) judge(null, i)
    }, JUDGE_TIMEOUT_MS)
    timers.current.push(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const judge = useCallback(
    (answer: boolean | null, i: number) => {
      if (answered.current) return
      answered.current = true
      timers.current.forEach(clearTimeout)
      timers.current = []
      setPattern((p) => {
        if (p) {
          judgeStats.current.asked += 1
          const ok = answer !== null && answer === p.isSymmetric
          if (ok) judgeStats.current.correct += 1
          setFlash(ok ? 'good' : 'bad')
        }
        return p
      })
      later(() => {
        setShownCell(target.current[i])
        setPhase('cell')
        later(() => {
          setShownCell(null)
          if (i + 1 < target.current.length) beginItem(i + 1)
          else setPhase('recall')
        }, CELL_SHOW_MS)
      }, 250)
    },
    [later, beginItem],
  )

  const submitRecall = useCallback(() => {
    let correct = 0
    for (let i = 0; i < target.current.length; i++) if (picked[i] === target.current[i]) correct++
    const acc = correct / target.current.length
    const judgeAcc = judgeStats.current.asked > 0 ? judgeStats.current.correct / judgeStats.current.asked : 1
    const perfect = acc === 1
    const outcome = perfect && judgeAcc >= 0.6 ? 'up' : !perfect ? 'down' : 'hold'
    if (perfect) playCorrect(soundEnabled)
    else playIncorrect(soundEnabled)
    judgeStats.current = { asked: 0, correct: 0 }
    engine.completeRound(outcome, acc)
    setPhase('feedback')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, soundEnabled, engine.completeRound])

  useEffect(() => {
    if (phase !== 'feedback' || engine.finished) return
    const t = setTimeout(() => setPhase('countdown'), 1700)
    return () => clearTimeout(t)
  }, [phase, engine.finished])

  return (
    <div className="flex flex-col gap-6">
      <RoundBar round={engine.round} roundsTotal={engine.roundsTotal} level={setSize} levelLabel={meta.levelLabel} />

      {phase === 'ready' && (
        <Stage>
          <Prompt>
            Decide whether each pattern is <b className="text-fg">vertically symmetrical</b>, then memorize the
            highlighted square. After {setSize} squares, recall their positions <b className="text-fg">in order</b>.
          </Prompt>
          <button
            onClick={() => setPhase('countdown')}
            className="rounded-2xl bg-iris-500 px-8 py-3.5 font-display text-lg font-medium text-white transition-all hover:bg-iris-400 active:scale-95"
          >
            Start round
          </button>
        </Stage>
      )}

      {phase === 'countdown' && (
        <Stage>
          <Countdown onDone={startRound} />
        </Stage>
      )}

      {phase === 'judge' && pattern && (
        <Stage>
          <div
            className={`grid grid-cols-8 gap-1 rounded-2xl border p-3 transition-colors ${
              flash === 'good' ? 'border-mint-400/60' : flash === 'bad' ? 'border-rose-400/60' : 'border-white/10'
            }`}
          >
            {pattern.cells.map((on, i) => (
              <div key={i} className={`h-6 w-6 rounded-[5px] sm:h-7 sm:w-7 ${on ? 'bg-sky-400/80' : 'bg-white/[0.05]'}`} />
            ))}
          </div>
          <div className="flex gap-4">
            <BigButton onClick={() => judge(true, item)}>Symmetric</BigButton>
            <BigButton onClick={() => judge(false, item)}>Not symmetric</BigButton>
          </div>
          <p className="text-xs text-fg-faint">
            Item {item + 1} of {setSize}
          </p>
        </Stage>
      )}

      {phase === 'cell' && (
        <Stage>
          <RecallGrid highlight={shownCell} picked={[]} onPick={() => {}} disabled />
        </Stage>
      )}

      {phase === 'recall' && (
        <Stage>
          <Prompt>Tap the squares in the order they appeared.</Prompt>
          <RecallGrid
            highlight={null}
            picked={picked}
            onPick={(i) => {
              if (picked.includes(i) || picked.length >= target.current.length) return
              setPicked((p) => [...p, i])
            }}
          />
          <div className="flex gap-3">
            <button
              onClick={() => setPicked((p) => p.slice(0, -1))}
              disabled={picked.length === 0}
              className="rounded-xl border border-white/10 px-5 py-2.5 text-sm text-fg-mute transition-colors hover:bg-white/5 disabled:opacity-30"
            >
              Undo
            </button>
            <button
              onClick={submitRecall}
              disabled={picked.length !== target.current.length}
              className="rounded-xl bg-iris-500 px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-iris-400 active:scale-95 disabled:opacity-30"
            >
              Submit
            </button>
          </div>
        </Stage>
      )}

      {phase === 'feedback' && engine.lastOutcome && (
        <Stage>
          <RoundFeedback outcome={engine.lastOutcome} level={engine.level} />
        </Stage>
      )}
    </div>
  )
}

function RecallGrid({
  highlight,
  picked,
  onPick,
  disabled,
}: {
  highlight: number | null
  picked: number[]
  onPick: (i: number) => void
  disabled?: boolean
}) {
  return (
    <div className="grid grid-cols-4 gap-2.5">
      {Array.from({ length: GRID * GRID }, (_, i) => {
        const order = picked.indexOf(i)
        return (
          <button
            key={i}
            onClick={() => onPick(i)}
            disabled={disabled || order >= 0}
            className={`flex h-16 w-16 items-center justify-center rounded-2xl border font-display text-lg font-semibold transition-all sm:h-[4.5rem] sm:w-[4.5rem] ${
              highlight === i
                ? 'scale-[1.04] border-iris-300 bg-gradient-to-br from-iris-400 to-sky-400 shadow-[0_0_30px_rgba(124,108,245,0.5)]'
                : order >= 0
                  ? 'border-iris-400/60 bg-iris-500/25 text-fg'
                  : 'border-white/10 bg-white/[0.04] text-transparent hover:border-iris-400/40'
            } ${disabled ? '' : 'active:scale-90'}`}
          >
            {order >= 0 ? order + 1 : ''}
          </button>
        )
      })}
    </div>
  )
}
