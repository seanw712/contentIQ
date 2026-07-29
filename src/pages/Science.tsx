const PRINCIPLES = [
  {
    title: 'Adaptive difficulty',
    body: 'Span exercises use a 2-down/1-up staircase — level up on a perfect round, level down only after two consecutive misses — converging on roughly 70% round success. N-back adapts on the 80%/50% block-accuracy rule. Expect regular misses: that is the staircase holding you at your edge, not you failing.',
  },
  {
    title: 'Task variety, every session',
    body: 'Sessions rotate through eight paradigms across verbal, visuospatial and updating domains, and consecutive sessions share at most two exercises whenever session length allows it. Interleaved practice feels harder but produces broader, more durable gains than drilling one task.',
  },
  {
    title: 'Short, spaced sessions',
    body: 'Around 15 minutes, ~4 days a week, over ~6 weeks. Adult ADHD trials tolerated 15–25 minute sessions far better than Cogmed’s 40-minute grind, and spaced schedules beat massed ones for retention.',
  },
  {
    title: 'Forgiving by design',
    body: 'Streaks survive a rest day, ending a session early still counts the work you did, and coming back after a break restarts you one level down, not at zero. Errors are the staircase calibrating — never a failure state.',
  },
  {
    title: 'Immediate feedback',
    body: 'ADHD reward systems discount delayed feedback steeply, so every response is acknowledged instantly and quietly — no distracting reward animations that fragment attention.',
  },
  {
    title: 'Honest metrics',
    body: 'Your charts show training-task levels and smoothed accuracy — labeled as exactly that. We never convert them into claims about your IQ, symptoms, or memory in daily life.',
  },
]

const STUDIES = [
  {
    ref: 'Melby-Lervåg, Redick & Hulme (2016), Perspectives on Psychological Science',
    note: '87 publications: reliable near-transfer gains in verbal and visuospatial WM; no convincing far transfer to intelligence or academics against active controls.',
  },
  {
    ref: 'Simons et al. (2016), Psychological Science in the Public Interest',
    note: 'Landmark review of the brain-training industry: practice improves the trained tasks; evidence for everyday-life benefit is weak.',
  },
  {
    ref: 'Aksayli, Sala & Gobet (2019), Educational Research Review',
    note: 'Cogmed-specific meta-analysis (50 studies): consistent near transfer to memory, near-zero far transfer.',
  },
  {
    ref: 'Cortese et al. (2015), J. Am. Academy of Child & Adolescent Psychiatry',
    note: 'ADHD cognitive training improved working memory but had limited effect on blinded-rated ADHD symptoms.',
  },
  {
    ref: 'Westwood et al. (2023), Molecular Psychiatry',
    note: '36 RCTs, blinded outcomes only: no effect on overall ADHD symptoms; small marginal benefit for inattention. Multi-process training outperformed single-task drilling.',
  },
  {
    ref: 'Adult Cogmed meta-analysis (2025), Neuroscience',
    note: '11 adult RCTs: significant verbal and visuospatial WM gains post-training; small sustained verbal effect at 2–6 months; no reliable far transfer.',
  },
  {
    ref: 'Computerised WM training meta-analysis (2026), npj Digital Medicine',
    note: 'Moderate near-transfer benefit (g ≈ 0.50). Typical effective dose ≈ 4.7 sessions/week, ~39 min, ~5 weeks; 85% of programs adaptive.',
  },
  {
    ref: 'Prins et al. (2011), Cyberpsychology, Behavior & Social Networking',
    note: 'RCT in ADHD: gamified WM training increased time-on-task, training performance and post-training WM versus identical non-game training.',
  },
  {
    ref: 'Sharif & Shu (2017; 2019), J. Consumer Research / Organizational Behavior',
    note: 'Goals with built-in "emergency reserve" skip days sustain commitment after a missed day — the basis for our rest-day-tolerant streaks.',
  },
]

export default function Science() {
  return (
    <div className="animate-rise mx-auto flex max-w-3xl flex-col gap-8">
      <header>
        <p className="text-xs font-medium tracking-wide text-iris-300 uppercase">The science, honestly</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-fg">What working memory training can — and can't — do</h1>
        <p className="mt-3 text-sm leading-relaxed text-fg-mute">
          SpanLab is built on the same task paradigms used in the research literature, and on the same literature's
          limits. We'd rather under-promise than join the industry the FTC fined for overclaiming.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="panel border-mint-400/20 p-6">
          <h2 className="font-display text-lg font-semibold text-mint-400">Well supported</h2>
          <ul className="mt-3 flex flex-col gap-2.5 text-sm leading-relaxed text-fg-mute">
            <li>• You will measurably improve on the trained tasks and closely related working memory tasks — "near transfer" is a robust, replicated finding.</li>
            <li>• Gains on verbal working memory partially persist for months after training ends.</li>
            <li>• Some adults report modestly reduced everyday inattention — though expectancy likely explains part of this.</li>
          </ul>
        </div>
        <div className="panel border-amber-400/20 p-6">
          <h2 className="font-display text-lg font-semibold text-amber-400">Not supported</h2>
          <ul className="mt-3 flex flex-col gap-2.5 text-sm leading-relaxed text-fg-mute">
            <li>• Far transfer: blinded trials show no reliable improvement in IQ, grades, job performance, or overall ADHD symptoms from WM training alone.</li>
            <li>• Working memory training is <b className="text-fg">not a treatment for ADHD</b> and no substitute for medication, CBT, or clinical care.</li>
            <li>• Any app claiming to "fix" attention or "rewire" your brain is ahead of the evidence.</li>
          </ul>
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-display text-xl font-semibold text-fg">How the research shaped SpanLab</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {PRINCIPLES.map((p) => (
            <div key={p.title} className="panel p-5">
              <h3 className="font-display text-base font-semibold text-fg">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-fg-mute">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-display text-xl font-semibold text-fg">Key studies</h2>
        <div className="panel divide-y divide-white/5 px-6">
          {STUDIES.map((s) => (
            <div key={s.ref} className="py-4">
              <p className="text-sm font-medium text-fg">{s.ref}</p>
              <p className="mt-1 text-sm leading-relaxed text-fg-mute">{s.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="panel border-white/5 bg-white/[0.02] p-6">
        <p className="text-xs leading-relaxed text-fg-faint">
          SpanLab is a cognitive training tool, not a medical device, and does not diagnose, treat, or cure any
          condition. If ADHD is affecting your life, evidence-based care — assessment, medication where appropriate,
          and CBT — comes first. Train alongside it, not instead of it.
        </p>
      </section>
    </div>
  )
}
