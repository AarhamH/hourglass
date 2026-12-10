# Phase <N> tasks

<!-- Written by hg-planner. Keep each task block self-contained: the developer reads ONLY its own block. -->

Summary: <one or two sentences>

## Waves
- Wave 1: T01
- Wave 2: T02, T03, T04
- Wave 3: ...
<!-- Tasks in the same wave must have no dependencies on each other and touch disjoint files. Max 3 tasks per wave. -->

---

### T01: <imperative title, becomes the PR title>
- **Branch:** `mvp/p<N>-t01-<slug>`
- **Depends on:** none
- **Plan refs:** Hourglass-Plan.md L<a>–<b>
- **Files:** <paths/globs this task may create or modify>
- **Do:**
  - <concrete step>
  - <concrete step>
- **Acceptance criteria:**
  - [ ] <observable, checkable statement>
  - [ ] <tests cover X>
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=<pkg> 2>&1 | tail -n 40`

---

### T02: ...
