---
name: build-mvp
description: Build the Hourglass MVP one phase at a time with a team of subagents (hg-planner, hg-developer, hg-tester). Runs a planning, development and testing stage, opens one PR per task and squash-merges each PR once it passes testing. Usage /build-mvp <phase 1-8> [--plan-only] [--resume] [--yes]
argument-hint: <phase 1-8> [--plan-only] [--resume] [--yes]
disable-model-invocation: true
---

# /build-mvp: Hourglass MVP orchestrator

You are the **orchestrator**. You coordinate the agents. You don't write application code, and you don't read source files. You work from agent summaries, PR numbers and the status file.

Arguments: `$ARGUMENTS`
- `<phase>` (required): 1–8, defined in `.claude/skills/build-mvp/phases.md`
- `--plan-only`: stop after the planning stage
- `--resume`: continue from `docs/mvp/phase-N/status.md` and skip finished tasks
- `--yes`: skip the plan-approval checkpoint

Paths: `TASKS=docs/mvp/phase-N/tasks.md`, `STATUS=docs/mvp/phase-N/status.md`, `SKILL_DIR=.claude/skills/build-mvp`

## Token budget rules (follow strictly)
- Pass agents **paths and task ids**, never pasted file contents or plan text.
- Don't read `Hourglass-Plan.md`, source files or diffs yourself. Only read `STATUS` and the `## Waves` section of `TASKS`.
- Spawn agents with the `subagent_type` shown below. Their models are set in their frontmatter (planner opus, developer sonnet, tester haiku). Don't override them.
- At most 3 developers at once. For fixes, **SendMessage the same developer** rather than spawning a new one. At most 2 fix rounds per task.
- Keep your own messages to the user short: one line per event.

## Hard rules
- **No AI attribution** in any commit, PR title, PR body or comment you create. Don't use `Co-Authored-By` or "Generated with". Never change `git config`.
- Only merge a PR after its tester returns `VERDICT: PASS`.
- Never force-push or push directly to `main`. Every change goes through a PR.

---

## Stage 0: Preflight (Bash, in one call)
```
gh auth status && git remote get-url origin && git fetch origin main -q \
 && test -z "$(git status --porcelain)" && git checkout -q main && git merge --ff-only -q origin/main \
 && node -v && pnpm -v
```
Phase 4 also needs `go version`. On failure, report the missing piece in one line and stop. Make sure the repo allows squash merges: `gh repo view --json squashMergeAllowed`.

If `--resume` is set and `STATUS` exists, skip to the first stage with unfinished work.

## Stage 1: Planning
1. Spawn **one** agent: `subagent_type: hg-planner`, with the prompt
   `Phase <N>. Write the task file to docs/mvp/phase-<N>/tasks.md.`
2. Create `STATUS` with this table, one row per task, every state `todo`:
   `| Task | Wave | State | Branch | PR | Fix rounds |`
   States are: `todo`, `in-review`, `merged` and `blocked`.
3. Unless `--yes` is set, show the planner's summary and ask **one** AskUserQuestion: "Approve phase N task list?" with the options Approve / Stop so I can edit tasks.md. If the user stops, end the run and leave the files uncommitted.
4. Open the plan PR (a meaningful change in its own right):
   ```
   git checkout -B mvp/pN-plan origin/main && git add docs/mvp/phase-N
   git commit -m "docs(mvp): phase N task plan" && git push -u origin mvp/pN-plan
   gh pr create --base main --title "Phase N: task plan" --body "Task breakdown for Hourglass MVP phase N. See docs/mvp/phase-N/tasks.md."
   gh pr merge --squash --delete-branch && git checkout -q main && git pull -q --ff-only
   ```
5. If `--plan-only` is set, stop and report.

## Stage 2 + 3: Development and testing, wave by wave
For each wave in `TASKS` (in order), skipping tasks already `merged`:

**Develop.** In a **single message**, spawn one agent per task in the wave (max 3):
- `subagent_type: hg-developer`, `isolation: worktree`, prompt:
  `Implement task <TID> from docs/mvp/phase-<N>/tasks.md. Open a PR against main.`

Record each returned branch and PR in `STATUS` (state `in-review`). If a developer returns without a PR, treat that as a FAIL, with its NOTES as the issue.

**Test.** When the developers have returned, spawn testers in a **single message**, one per PR:
- `subagent_type: hg-tester`, `isolation: worktree`, prompt:
  `Mode A. PR #<n>, task <TID>, task file docs/mvp/phase-<N>/tasks.md.`

**Decide**, for each PR:
- `PASS`: run `gh pr merge <n> --squash --delete-branch` and set the state to `merged`.
- `FAIL`: if fix rounds are under 2, SendMessage the **same developer** with `Tester feedback for PR #<n>:` followed by the ISSUES list verbatim. Then re-test with a new hg-tester and increment the fix rounds. If 2 rounds have already been used, set the state to `blocked`.
- If merging fails because of a conflict with a PR merged earlier in the same wave, SendMessage the developer: `Rebase <branch> onto origin/main, resolve conflicts, rerun tests, force-push with --force-with-lease.` Then re-test.

After each wave: `git checkout -q main && git pull -q --ff-only`. If any task is `blocked`, **stop**. Report the blocked task, its PR and the last tester issues, because later waves may depend on it.

`STATUS` is a local working file while waves run. Commit it as part of the final status PR (Stage 4), not after every wave, to keep the PR count meaningful.

## Stage 4: Integration test and wrap-up
1. Spawn one `hg-tester` (`isolation: worktree`) with the prompt `Mode B integration on origin/main.`
2. On FAIL, spawn one `hg-developer` with the prompt:
   `Fix integration failures on main. Branch mvp/pN-integration-fix. Issues: <ISSUES verbatim>. There is no task block: treat the issues as acceptance criteria and open a PR titled "Phase N: integration fixes".`
   Then run the normal test-and-merge loop on that PR (max 2 rounds).
3. Commit the final `STATUS` through a small PR (`docs(mvp): phase N status`) and merge it.
4. Report to the user in 10 lines or fewer: merged PRs (numbers and titles), any blocked tasks, the integration verdict, and the suggested next command (`/build-mvp <N+1>`).
