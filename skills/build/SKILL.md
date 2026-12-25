---
name: build
description: Implement tasks incrementally — build, test, verify, commit. Add "auto" to run the whole plan in one approved pass.
disable-model-invocation: true
---

Invoke the agent-skills:incremental-implementation skill alongside agent-skills:test-driven-development.

## Modes

- **`/build`** — implement the *next* pending task, then stop (careful, one slice at a time).
- **`/build auto`** — generate the plan if needed, get a single approval, then implement *every* task without stopping between them.

`$ARGUMENTS` selects the mode. Treat `auto` (canonical) or `all` as autonomous mode; anything else (or empty) is the default single-task mode. Note: autonomous mode is not faster *per task* — it runs the same test-driven loop — it only removes the human stepping *between* tasks.

## Default: one task

Pick the next pending task from the plan. A task whose code is committed and whose box is open only for a check noted `(open: …)` isn't pending: remind the user of that check and take the next one. An earlier checkpoint that isn't finished (a check failed or wasn't tried, or the user hasn't reviewed it) goes first: do step 11 for it. A check noted as impossible to run here doesn't hold it back. Then:

1. Read the task's acceptance criteria
2. Invoke every skill on the task's `**Skills:**` line that isn't loaded yet. If the task has no such line (an older plan), pick its skills from the Skill Discovery tree in agent-skills:using-agent-skills and say which you picked. If a listed skill isn't installed, look for its new name under Old names in agent-skills:using-agent-skills and load that one; if there is none, say so and continue
3. Load relevant context (existing code, patterns, types), and root `CONSTRAINTS.md` if the project has one
4. Write a failing test for the expected behavior (RED)
5. Implement the minimum code to pass the test (GREEN)
6. Run the full test suite to check for regressions. If `CONSTRAINTS.md` sets a coverage rule, run the suite with that row's `Checked by` command, so one run gives both results
7. Run the build to verify compilation, and `check:fast` (types, lint, secrets) if the project has that script. Don't run `check:task` here: it can include a mutation run over the whole branch, and the next step covers this task's edits
8. If the project has a `check:mutation` script, run it once on the task's uncommitted edits: `npm run check:mutation -- --base HEAD` (agent-skills:mutation-testing). Don't use the whole-file mode here. Below the floor, add tests that kill the listed survivors (another RED → GREEN) and rerun; never lower the threshold to pass
9. Tick the boxes this task proved: its acceptance criteria and verification lines, then its own box in the Task List, then any spec criterion it completes. Follow "Keep the Boxes True" in agent-skills:planning-and-task-breakdown, and run the gate: `node "<that-skill's-directory>/scripts/checklist-gate.mjs" <plan> --task <n>` ([script](../planning-and-task-breakdown/scripts/checklist-gate.mjs)). **While it fails, the task is not complete.** A check that failed: fix the code and run it again. A check that can't run here (a real device, a person's eye): leave its box open with `(open: why)` and the task's box open too, add `--progress` to the same gate command, and report the task as built but not fully checked. Exit `2` (no boxes found) is not a pass: check the criteria by hand and say so
10. Commit with a descriptive message, with the plan and spec ticks in the same commit
11. **Checkpoint next in the plan?** Run its checks, tick what passed, and run the gate with `--section "<checkpoint heading>"`. A check that fails means the checkpoint is not passed: fix it before any later task. One that can't run here stays `(open: why)`. "Review with human" stays `(open: waiting for your review)`: ask for that review in one line and start no later task before a clear yes (typing `/build` again isn't one). Add `--progress` to the gate command while such a box is open. Commit the ticks
12. Stop. Say which boxes were ticked and which are still open

## Autonomous: the whole plan (`/build auto`)

Use this once a spec exists and you want to collapse plan + build into one run. It removes the manual stepping between tasks — **not** the verification. Every task still earns a passing test and its own commit.

1. **Require a spec.** Look only under `docs/specs/`: a feature spec `docs/specs/<feature>.md`, a delta spec `docs/specs/<feature>-<change>.md` (per the spec-driven-development skill's Spec Evolution section — when one exists and the run is building that follow-up change, it takes precedence over the original; if there are several, use the one whose `Status:` line is not `implemented`, and if more than one remains, ask which change to build), or a module spec under `docs/specs/<initiative>/`. If several feature specs are unimplemented, ask which to build. A README or arbitrary doc does **not** count. If the spec sits at a legacy location listed in the [knowledge map](references/shared/knowledge-map.md), read it and offer the move-only reorganization; build from it only after the user answers. If the user accepts a move, commit it on its own (only the moved paths) before step 2, so the baseline check does not stop on the rename. If none exists, stop and tell the user to run `/spec` first — do not invent requirements.
2. **Establish a clean baseline.** Run `git status --porcelain`. If there are uncommitted changes outside the expected planning artifacts (`docs/specs/**`, `.engineering/plans/**`, `.engineering/intent/**`), stop and ask the user to commit, stash, or confirm how to handle them. Autonomous per-task commits must not absorb unrelated local work, or the clean-rollback guarantee breaks.
3. **Plan if needed.** If a plan sits at a legacy location listed in the knowledge map (including a plan split from its todo file), read it and offer the map's reorganization for it, committed on its own as in step 1; never write a second plan beside it. If there is no `.engineering/plans/<feature>.md` for the selected spec, invoke agent-skills:planning-and-task-breakdown to generate one, and record the spec it was generated from as a `Source spec: <path>` line at the top of the plan (e.g. `Source spec: docs/specs/invoices-ocr.md`). If the plan file already exists, reuse it only when its `Source spec:` line matches the spec selected in step 1. On a mismatch — including an older plan with no `Source spec:` line — stop and ask the user whether to archive or replace it; never silently execute a plan generated from a different spec.
4. **Single checkpoint.** Present the full plan and wait for an unambiguous affirmative (e.g. "approve", "go", "yes"). Treat hedged responses ("looks reasonable", "I guess") as **not** approved. This is the only human gate — after approval, run autonomously. If you generated the plan file, commit it as a single preparatory commit now so it doesn't bleed into the first task's commit.
5. **Execute every task in dependency order.** Use each task's declared dependencies; if they aren't explicit, execute in the order the plan lists them. For each task, run steps 1 to 10 above (load the task's skills → RED → GREEN → regression → build → mutation check if configured → tick the boxes and pass the gate → commit). Stage only the files that task touched plus its task-status update — never `git add -A` blindly — and make one commit per task so any point is a clean rollback. A task left open only by a check that can't run here doesn't stop the run: continue, unless a later task depends on that check, and list it at the end. **A plan checkpoint is not a second human gate:** run its checks (tests, build, core flow), tick its boxes, run the gate with `--section "<checkpoint heading>"`, commit the ticks, and continue when it passes. The plan approval covers its "Review with human" line: tick it and end it with `(plan approval)`. A checkpoint check that fails is a stop under step 6; one that can't run here stays `(open: why)`, the gate gets `--progress`, and it goes in the summary.
6. **Stop and ask the user** (do not push through) when:
   - a test can't be made to pass or the build breaks without an obvious fix → follow agent-skills:debugging-and-error-recovery
   - the spec is ambiguous, or a task needs a decision the spec doesn't cover
   - a task is high-risk or irreversible — auth/permission changes, destructive data migrations, payments, deletions, deploys, anything touching secrets, **or anything you can't undo with `git revert`** → follow agent-skills:doubt-driven-development and get explicit sign-off before continuing

   After the user resolves a blocker, they re-invoke `/build auto` — it resumes from the first task or checkpoint that isn't finished.
7. **Close the checklist, then summarize.** Run the gate over the whole branch (`--changed <default branch>`, for example `origin/main`), then on the plan and the spec together (`<plan> <spec>`). Never tick a box here just to make it pass: an open box goes in the summary with its reason, and a delta spec becomes `Status: implemented` only when all its criteria are ticked. Then report: tasks completed, tests added, commits made, and anything skipped, flagged, or left for the user.

If any step fails, follow the agent-skills:debugging-and-error-recovery skill.
