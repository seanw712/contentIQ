import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlockEngine } from './engine'
import type { ExerciseProps } from './engine'
import { BigButton, Countdown, LetterPad, positionAccuracy, Prompt, RoundBar, RoundFeedback, Stage } from './common'
import { randInt, sample } from '../lib/random'
import { SPAN_LETTERS } from '../lib/words'
import { playCorrect, playIncorrect } from '../lib/audio'

const LETTER_MS = 800
/** Generous deadline — ADHD-aware: bounded so recall can't ride on slow math, but not punishing */
const EQUATION_TIMEOUT_MS = 8000

interface Equation {
  text: string
  isTrue: boolean
}

function makeEquation(): Equation {
  const a = randInt(2, 9)
  const b = randInt(2, 9)
  const c = randInt(1, 9)
  const useTimes = Math.random() < 0.5
  const base = useTimes ? a * b : a + b
  const op = useTimes ? '×' : '+'
  const add = Math.random() < 0.5
  const result = add ? base + c : base - c
  const isTrue = Math.random() < 0.5
  let shown = result
  if (!isTrue) {
    const delta = randInt(1, 3) * (Math.random() < 0.5 ? 1 : -1)
    shown = result + delta
  }
  return { text: `(${a} ${op} ${b}) ${add ? '+' : '−'} ${c} = ${shown}`, isTrue }
}

type Phase = 'ready' | 'countdown' | 'equation' | 'letter' | 'recall' | 'feedback'

export default function OperationSpan({ meta, startLevel, soundEnabled, onFinish }: ExerciseProps) {
  const engine = useBlockEngine(meta, startLevel, onFinish)
  const [phase, setPhase] = useState<Phase>('ready')
  const [equation, setEquation] = useState<Equation | null>(null)
  const [letter, setLetter] = useState('')
  const [item, setItem] = useState(0)
  const [picked, setPicked] = useState<string[]>([])
  const [mathFlash, setMathFlash] = useState<'good' | 'bad' | null>(null)

  const target = useRef<string[]>([])
  const answered = useRef(false)
  const mathStats = useRef({ asked: 0, correct: 0 })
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
    target.current = sample(SPAN_LETTERS, setSize)
    setPicked([])
    setItem(0)
    beginItem(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setSize])

  const beginItem = useCallback(
    (i: number) => {
      setItem(i)
      answered.current = false
      setMathFlash(null)
      setEquation(makeEquation())
      setPhase('equation')
      // Auto-advance if the user stalls: counts as a math miss
      const t = setTimeout(() => {
        if (alive.current) answerMath(null, i)
      }, EQUATION_TIMEOUT_MS)
      timers.current.push(t)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [],
  )

  const answerMath = useCallback(
    (answer: boolean | null, i: number) => {
      if (answered.current) return
      answered.current = true
      // Clear any pending timeout-driven advance
      timers.current.forEach(clearTimeout)
      timers.current = []
      setEquation((eq) => {
        if (eq) {
          mathStats.current.asked += 1
          const ok = answer !== null && answer === eq.isTrue
          if (ok) mathStats.current.correct += 1
          setMathFlash(ok ? 'good' : 'bad')
        }
        return eq
      })
      later(() => {
        setLetter(target.current[i])
        setPhase('letter')
        later(() => {
          if (i + 1 < target.current.length) beginItem(i + 1)
          else setPhase('recall')
        }, LETTER_MS)
      }, 250)
    },
    [later, beginItem],
  )

  const submitRecall = useCallback(() => {
    const acc = positionAccuracy(target.current, picked)
    const mathAcc = mathStats.current.asked > 0 ? mathStats.current.correct / mathStats.current.asked : 1
    const perfect = acc === 1
    // Ignoring the processing task defeats the exercise — require decent math
    const outcome = perfect && mathAcc >= 0.6 ? 'up' : !perfect ? 'down' : 'hold'
    if (perfect) playCorrect(soundEnabled)
    else playIncorrect(soundEnabled)
    mathStats.current = { asked: 0, correct: 0 }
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
            Judge each equation <b className="text-fg">true or false</b>, and memorize the letter that follows it.
            After {setSize} letters, recall them <b className="text-fg">in order</b>. Don't skip the math — it counts.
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

      {phase === 'equation' && equation && (
        <Stage>
          <div
            className={`rounded-2xl border px-8 py-6 font-display text-3xl font-semibold tracking-wide transition-colors ${
              mathFlash === 'good'
                ? 'border-mint-400/60 text-mint-400'
                : mathFlash === 'bad'
                  ? 'border-rose-400/60 text-rose-400'
                  : 'border-white/10 text-fg'
            }`}
          >
            {equation.text}
          </div>
          <div className="flex gap-4">
            <BigButton onClick={() => answerMath(true, item)}>True</BigButton>
            <BigButton onClick={() => answerMath(false, item)}>False</BigButton>
          </div>
          <p className="text-xs text-fg-faint">
            Item {item + 1} of {setSize}
          </p>
        </Stage>
      )}

      {phase === 'letter' && (
        <Stage>
          <div className="animate-pop flex h-36 w-36 items-center justify-center rounded-3xl border border-iris-400/40 bg-iris-500/15">
            <span className="font-display text-7xl font-bold text-fg">{letter}</span>
          </div>
        </Stage>
      )}

      {phase === 'recall' && (
        <Stage>
          <Prompt>Recall the letters in the order they appeared.</Prompt>
          <LetterPad
            letters={SPAN_LETTERS}
            picked={picked}
            target={target.current.length}
            onPick={(l) => setPicked((p) => [...p, l])}
            onUndo={() => setPicked((p) => p.slice(0, -1))}
            onSubmit={submitRecall}
          />
        </Stage>
      )}

      {phase === 'feedback' && engine.lastOutcome && (
        <Stage>
          <RoundFeedback outcome={engine.lastOutcome} level={engine.level} />
          <p className="text-sm text-fg-faint">
            Sequence was: <span className="font-display tracking-[0.3em] text-fg-mute">{target.current.join(' ')}</span>
          </p>
        </Stage>
      )}
    </div>
  )
}
