import type { ExerciseId, ExerciseMeta } from './types'

export const EXERCISES: ExerciseMeta[] = [
  {
    id: 'dual-n-back',
    name: 'Dual N-Back',
    shortName: 'N-Back',
    domain: 'dual',
    tagline: 'Track positions and letters, n steps back',
    description:
      'A square lights up on a grid while a letter is spoken. Press Position or Letter when the current stimulus matches the one from n steps back. The most studied working memory training task (Jaeggi et al.).',
    levelLabel: 'n-back level',
    minLevel: 1,
    maxLevel: 9,
    startLevel: 2,
    rounds: 3,
    minutes: 4,
    gentleDown: false,
    usesAudio: true,
  },
  {
    id: 'operation-span',
    name: 'Operation Span',
    shortName: 'Op Span',
    domain: 'verbal',
    tagline: 'Solve equations while holding letters in mind',
    description:
      'Judge whether simple equations are correct while memorizing letters shown between them, then recall the letters in order. A classic complex span task (Turner & Engle) that trains storage under distraction.',
    levelLabel: 'set size',
    minLevel: 2,
    maxLevel: 9,
    startLevel: 3,
    rounds: 4,
    minutes: 3,
    gentleDown: true,
    usesAudio: false,
  },
  {
    id: 'symmetry-span',
    name: 'Symmetry Span',
    shortName: 'Symmetry',
    domain: 'visuospatial',
    tagline: 'Judge symmetry while remembering locations',
    description:
      'Decide whether patterns are vertically symmetrical while memorizing highlighted grid locations, then recall the locations in order. The visuospatial complex span task from the Engle lab battery.',
    levelLabel: 'set size',
    minLevel: 2,
    maxLevel: 8,
    startLevel: 2,
    rounds: 4,
    minutes: 3,
    gentleDown: true,
    usesAudio: false,
  },
  {
    id: 'corsi-backward',
    name: 'Corsi Blocks',
    shortName: 'Corsi',
    domain: 'visuospatial',
    tagline: 'Repeat spatial sequences in reverse',
    description:
      'Blocks light up one after another; tap them back in reverse order. The backward Corsi block task loads both storage and manipulation — a core Cogmed-style exercise.',
    levelLabel: 'sequence length',
    minLevel: 2,
    maxLevel: 9,
    startLevel: 3,
    rounds: 5,
    minutes: 1.5,
    gentleDown: true,
    usesAudio: false,
  },
  {
    id: 'digit-span-backward',
    name: 'Backward Digit Span',
    shortName: 'Digits',
    domain: 'verbal',
    tagline: 'Hear digits, type them reversed',
    description:
      'A sequence of digits is presented one at a time; enter them in reverse order. Backward digit span is the classic verbal manipulation task from WAIS-style batteries.',
    levelLabel: 'digits',
    minLevel: 2,
    maxLevel: 10,
    startLevel: 3,
    rounds: 5,
    minutes: 1.5,
    gentleDown: true,
    usesAudio: true,
  },
  {
    id: 'running-span',
    name: 'Running Span',
    shortName: 'Running',
    domain: 'updating',
    tagline: 'Report the last few items of a surprise-length stream',
    description:
      'Letters stream by and stop without warning — recall the last few in order. Because you never know when it ends, you must continuously update memory, the core deficit targeted in ADHD training.',
    levelLabel: 'items to report',
    minLevel: 2,
    maxLevel: 8,
    startLevel: 3,
    rounds: 4,
    minutes: 1.5,
    gentleDown: true,
    usesAudio: true,
  },
  {
    id: 'keep-track',
    name: 'Keep Track',
    shortName: 'Track',
    domain: 'updating',
    tagline: 'Track the latest word from each category',
    description:
      'Words from several categories stream past; at the end, report the most recent word from each tracked category. A standard memory-updating task from the executive function literature (Miyake et al.).',
    levelLabel: 'categories',
    minLevel: 2,
    maxLevel: 6,
    startLevel: 2,
    rounds: 3,
    minutes: 1.5,
    gentleDown: true,
    usesAudio: false,
  },
  {
    id: 'matrix-span',
    name: 'Matrix Span',
    shortName: 'Matrix',
    domain: 'visuospatial',
    tagline: 'Memorize and reproduce flashed patterns',
    description:
      'A pattern of filled cells flashes briefly; reproduce it from memory. Visual pattern span trains simultaneous (rather than sequential) visuospatial storage.',
    levelLabel: 'cells',
    minLevel: 2,
    maxLevel: 12,
    startLevel: 3,
    rounds: 5,
    minutes: 1,
    gentleDown: true,
    usesAudio: false,
  },
]

export const EXERCISE_BY_ID: Record<ExerciseId, ExerciseMeta> = Object.fromEntries(
  EXERCISES.map((m) => [m.id, m]),
) as Record<ExerciseId, ExerciseMeta>

/** Honest session estimate: mean block time from the pool + ~40s of intro/break per block */
export function estimateSessionMinutes(blocks: number): number {
  const meanBlock = EXERCISES.reduce((s, m) => s + m.minutes, 0) / EXERCISES.length
  return Math.round(blocks * (meanBlock + 0.7))
}

export const START_LEVELS: Record<ExerciseId, number> = Object.fromEntries(
  EXERCISES.map((m) => [m.id, m.startLevel]),
) as Record<ExerciseId, number>

export const DOMAIN_LABEL: Record<string, string> = {
  verbal: 'Verbal',
  visuospatial: 'Visuospatial',
  updating: 'Updating',
  dual: 'Dual task',
}

/** UI accent per domain (chips, glows) — bright steps for dark surfaces */
export const DOMAIN_COLOR: Record<string, string> = {
  verbal: 'var(--color-sky-400)',
  visuospatial: 'var(--color-iris-400)',
  updating: 'var(--color-mint-400)',
  dual: 'var(--color-amber-400)',
}

/**
 * Chart-mark palette, CVD-validated against the dark surface #10141f
 * (lightness band, chroma floor, deutan/protan separation, contrast).
 */
export const DOMAIN_CHART_COLOR: Record<string, string> = {
  verbal: '#0284c7',
  visuospatial: '#7c6cf5',
  updating: '#16a34a',
  dual: '#b45309',
}
