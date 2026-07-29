import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlockEngine } from './engine'
import type { ExerciseProps } from './engine'
import { Countdown, Prompt, RoundBar, RoundFeedback, Stage } from './common'
import { randInt, sample, shuffle } from '../lib/random'
import { CATEGORIES } from '../lib/words'
import type { Category } from '../lib/words'
import { playCorrect, playIncorrect } from '../lib/audio'

const WORD_MS = 1300
const GAP_MS = 200

type Phase = 'ready' | 'countdown' | 'showing' | 'recall' | 'feedback'

interface StreamItem {
  cat: string
  word: string
}

export default function KeepTrack({ meta, startLevel, soundEnabled, onFinish }: ExerciseProps) {
  const engine = useBlockEngine(meta, startLevel, onFinish)
  const [phase, setPhase] = useState<Phase>('ready')
  const [shown, setShown] = useState<StreamItem | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})

  const cats = useRef<Category[]>([])
  const lastWord = useRef<Record<string, string>>({})
  const stream = useRef<StreamItem[]>([])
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

  const nCats = engine.level

  const startRound = useCallback(() => {
    cats.current = sample(CATEGORIES, nCats)
    const items: StreamItem[] = []
    for (const c of cats.current) {
      const words = sample(c.words, randInt(2, 3))
      for (const w of words) items.push({ cat: c.name, word: w })
    }
    stream.current = shuffle(items)
    lastWord.current = {}
    for (const item of stream.current) lastWord.current[item.cat] = item.word
    setAnswers({})
    setPhase('showing')
    playItem(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nCats])

  const playItem = useCallback(
    (i: number) => {
      if (i >= stream.current.length) {
        setShown(null)
        later(() => setPhase('recall'), 300)
        return
      }
      setShown(stream.current[i])
      later(() => {
        setShown(null)
        later(() => playItem(i + 1), GAP_MS)
      }, WORD_MS)
    },
    [later],
  )

  const submit = useCallback(
    (final: Record<string, string>) => {
      let correct = 0
      for (const c of cats.current) if (final[c.name] === lastWord.current[c.name]) correct++
      const acc = correct / cats.current.length
      const exact = acc === 1
      if (exact) playCorrect(soundEnabled)
      else playIncorrect(soundEnabled)
      engine.completeRound(exact ? 'up' : 'down', acc)
      setPhase('feedback')
    },
    [soundEnabled, engine],
  )

  useEffect(() => {
    if (phase !== 'feedback' || engine.finished) return
    const t = setTimeout(() => setPhase('countdown'), 1700)
    return () => clearTimeout(t)
  }, [phase, engine.finished])

  const allAnswered = cats.current.length > 0 && cats.current.every((c) => answers[c.name])

  return (
    <div className="flex flex-col gap-6">
      <RoundBar round={engine.round} roundsTotal={engine.roundsTotal} level={nCats} levelLabel={meta.levelLabel} />

      {phase === 'ready' && (
        <Stage>
          <Prompt>
            Words from <b className="text-fg">{nCats} categories</b> stream past in a mixed order. Track the{' '}
            <b className="text-fg">most recent word from each category</b> — that's what you'll report at the end.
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

      {phase === 'showing' && (
        <Stage>
          <div className="flex flex-wrap justify-center gap-2">
            {cats.current.map((c) => (
              <span key={c.name} className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-fg-mute">
                {c.name}
              </span>
            ))}
          </div>
          <div className="flex h-36 w-full max-w-sm items-center justify-center rounded-3xl border border-iris-400/30 bg-white/[0.03]">
            {shown && (
              <div className="animate-pop text-center">
                <div className="font-display text-5xl font-bold text-fg">{shown.word}</div>
              </div>
            )}
          </div>
        </Stage>
      )}

      {phase === 'recall' && (
        <Stage>
          <Prompt>Pick the last word you saw from each category.</Prompt>
          <div className="flex w-full max-w-lg flex-col gap-5">
            {cats.current.map((c) => (
              <div key={c.name}>
                <p className="mb-2 text-sm font-medium text-fg-mute">{c.name}</p>
                <div className="flex flex-wrap gap-2">
                  {c.words.map((w) => (
                    <button
                      key={w}
                      onClick={() => setAnswers((a) => ({ ...a, [c.name]: w }))}
                      className={`rounded-xl border px-3.5 py-2 text-sm transition-all active:scale-95 ${
                        answers[c.name] === w
                          ? 'border-iris-400/70 bg-iris-500/25 text-fg'
                          : 'border-white/10 bg-white/5 text-fg-mute hover:border-iris-400/40 hover:text-fg'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={() => submit(answers)}
            disabled={!allAnswered}
            className="rounded-xl bg-iris-500 px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-iris-400 active:scale-95 disabled:opacity-30"
          >
            Submit
          </button>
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
