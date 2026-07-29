export type Domain = 'verbal' | 'visuospatial' | 'updating' | 'dual'

export type ExerciseId =
  | 'dual-n-back'
  | 'operation-span'
  | 'symmetry-span'
  | 'corsi-backward'
  | 'digit-span-backward'
  | 'running-span'
  | 'keep-track'
  | 'matrix-span'

export interface ExerciseMeta {
  id: ExerciseId
  name: string
  shortName: string
  domain: Domain
  tagline: string
  description: string
  /** What the adaptive level means for this task, e.g. "n" or "set size" */
  levelLabel: string
  minLevel: number
  maxLevel: number
  startLevel: number
  /** Rounds per training block */
  rounds: number
  /** Rough minutes per block, for session time estimates */
  minutes: number
  usesAudio: boolean
  /**
   * 2-down/1-up staircase (level drops only after two consecutive failed
   * rounds), converging on ~71% round success — the gentler operating point
   * for all-or-nothing span tasks. N-back uses accuracy thresholds instead.
   */
  gentleDown: boolean
}

/** Result of one completed training block (one exercise within a session) */
export interface BlockResult {
  exerciseId: ExerciseId
  startedAt: number
  durationMs: number
  levelBefore: number
  levelAfter: number
  /** Highest level reached during the block */
  maxLevel: number
  /** Proportion of scored units correct across the block, 0..1 */
  accuracy: number
  roundsWon: number
  roundsTotal: number
}

export interface SessionRecord {
  id: string
  /** Local calendar date, YYYY-MM-DD */
  dateISO: string
  startedAt: number
  completedAt: number | null
  planned: ExerciseId[]
  blocks: BlockResult[]
}

export interface ExerciseState {
  level: number
  best: number
  lastPlayedAt: number | null
  timesPlayed: number
  /** First level the user consolidated at — baseline for progress % */
  baseline: number | null
}

export interface Settings {
  soundEnabled: boolean
  /** Blocks per training session */
  blocksPerSession: number
  /** Weekly session goal (evidence-typical: 5) */
  weeklyGoal: number
  /** Program length in weeks (evidence-typical: 5) */
  programWeeks: number
  reducedMotion: boolean
}

export interface AppData {
  version: number
  createdAt: number
  settings: Settings
  exercises: Record<ExerciseId, ExerciseState>
  sessions: SessionRecord[]
  onboarded: boolean
}
