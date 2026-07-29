# SpanLab

**Adaptive working memory training for adults with ADHD — a Cogmed alternative built on the actual evidence.**

SpanLab delivers ~15-minute training sessions built from eight validated working-memory paradigms, rotating so no two sessions feel alike, with per-exercise adaptive difficulty and honest progress tracking. Local-first: all data stays in your browser.

## The exercises

| Exercise | Paradigm | Domain |
|---|---|---|
| Dual N-Back | Jaeggi dual n-back (position + letter) | Dual task |
| Operation Span | Complex span (math + letters) | Verbal |
| Symmetry Span | Complex span (symmetry + locations) | Visuospatial |
| Corsi Blocks | Backward block-tapping | Visuospatial |
| Backward Digit Span | WAIS-style reversed recall | Verbal |
| Running Span | Unpredictable-endpoint updating | Updating |
| Keep Track | Category-based last-exemplar tracking | Updating |
| Matrix Span | Flashed-pattern reproduction | Visuospatial |

## Evidence-based design decisions

- **Adaptive staircases** per exercise (2-down/1-up for span tasks, converging on ~70% round success; ≥80%/<50% hit-based accuracy rule for n-back) keep training at the edge of capability.
- **Task variety**: each session mixes ≥3 cognitive domains and, when session length allows, shares at most 2 exercises with the previous session (interleaving > massed practice).
- **Short, spaced sessions**: ~15 min, default 4×/week over 6 weeks — adult-ADHD trials tolerated short sessions far better than Cogmed's 40-minute daily grind.
- **ADHD-aware UX**: immediate quiet feedback, streaks that survive a rest day, sessions that count even when ended early, one task per screen, generous deadlines, reduced-motion support.
- **Honest claims**: the app's Science page states plainly that near transfer (trained-task gains) is well-supported while far transfer (IQ, symptoms, daily life) is not — and that this complements, not replaces, clinical ADHD care.

## Stack

React 18 + TypeScript + Vite + Tailwind CSS v4. No backend; state persists to `localStorage`.

```bash
npm install
npm run dev       # develop
npm test          # engine unit tests (scheduler, staircases, stats)
npm run build     # typecheck + production build
```
