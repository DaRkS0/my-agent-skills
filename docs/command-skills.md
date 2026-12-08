# Lifecycle Command Skills & Anti-Slop Triggers

All 10 lifecycle commands live under `skills/<name>/SKILL.md` with `disable-model-invocation: true`. Only the user can invoke them explicitly (via `/agent-skills:<name>` or typing `/<name>` in the slash-command picker in Antigravity CLI and Claude Code), while the 28 underlying workflow skills continue to auto-route on developer intent.

## The 10 User-Invoked Command Skills

| Command | Skill file | What it does |
|---|---|---|
| **`/spec`** | [`skills/spec/SKILL.md`](../skills/spec/SKILL.md) | Invokes `spec-driven-development`. Writes a new `SPEC.md` (with clarifying questions and a capability map for multi-module work) or a `SPEC-<change>.md` delta spec when `SPEC.md` already exists. |
| **`/planer`** | [`skills/planer/SKILL.md`](../skills/planer/SKILL.md) | Invokes `planning-and-task-breakdown`. Read-only plan mode — slices the spec into vertical tasks with acceptance criteria and saves `tasks/plan.md` and `tasks/todo.md` (named `planer` to avoid Antigravity CLI's built-in `/plan` and `/planning`). |
| **`/build`** | [`skills/build/SKILL.md`](../skills/build/SKILL.md) | Invokes `incremental-implementation` + `test-driven-development`. Default: implements the **next** pending task (RED → GREEN → regression → build → commit → stop). **`/build auto`**: requires a spec, verifies a clean git baseline, plans if needed, gets **one** approval, then runs every task in dependency order with per-task commits (pausing on failures, ambiguity, or high-risk/irreversible tasks). |
| **`/test`** | [`skills/test/SKILL.md`](../skills/test/SKILL.md) | Invokes `test-driven-development`. Runs red-green-refactor for features or the **Prove-It** pattern (reproducing failing test first) for bugs; pulls in `browser-testing-with-devtools` for browser issues. |
| **`/constraints`** | [`skills/constraints/SKILL.md`](../skills/constraints/SKILL.md) | Invokes `constraint-driven-development`. Interviews (at most 4 questions) and writes `CONSTRAINTS.md` backed by real tooling. Subcommands: `/constraints check`, `/constraints guard` (catches weakened bars or skipped tests), `/constraints ratchet`. |
| **`/review`** | [`skills/review/SKILL.md`](../skills/review/SKILL.md) | Invokes `code-review-and-quality`. Five-axis review (correctness, readability, architecture, security, performance) categorized as Critical / Required / Optional / Nit with `file:line` fix recommendations. |
| **`/code-simplify`** | [`skills/code-simplify/SKILL.md`](../skills/code-simplify/SKILL.md) | Invokes `code-simplification`. Incrementally simplifies recently changed code (deep nesting, long functions, dead code, duplication) while keeping tests green after every step. |
| **`/a11y`** | [`skills/a11y/SKILL.md`](../skills/a11y/SKILL.md) | Invokes `accessibility-engineering` and spawns the `accessibility-auditor` persona (Deep mode with axe/pa11y/DevTools MCP or Quick mode on source) for a WCAG 2.2 AA scorecard and remediation guidance. |
| **`/webperf`** | [`skills/webperf/SKILL.md`](../skills/webperf/SKILL.md) | Spawns the `web-performance-auditor` persona for web applications (Deep mode with Lighthouse/PSI/CrUX/DevTools trace or Quick mode on source) for Core Web Vitals findings. |
| **`/ship-check`** | [`skills/ship-check/SKILL.md`](../skills/ship-check/SKILL.md) | Invokes `shipping-and-launch`. Runs `code-reviewer`, `security-auditor`, and `test-engineer` **in parallel** (Phase A), merges findings (Phase B), outputs a `GO`/`NO-GO` decision with a rollback plan (Phase C), and on `GO` packages the PR body with `anti-slop-engineering` (Phase D). |

## Where `anti-slop-engineering` Auto-Triggers

1. **Automatically inside `/ship-check` (Phase D):**
   In [`skills/ship-check/SKILL.md`](../skills/ship-check/SKILL.md), whenever `/ship-check` reaches **`GO`** on a PR-bound change, Phase D invokes `anti-slop-engineering` to package the PR body (`focused` Template 3A when the fan-out was skipped on a small two-way change, or `full` Template 3B otherwise). It reuses Phase A's parallel persona reports as the fresh-context challenge and turns any acknowledged risks into `human-review-required` decisions with decision briefs.

2. **Automatically via intent routing:**
   [`skills/anti-slop-engineering/SKILL.md`](../skills/anti-slop-engineering/SKILL.md) is a standard auto-routed skill (it does not set `disable-model-invocation: true`), so agents automatically activate it when a prompt asks to:
   - package a PR with verifiable proof, invariants, or trade-off accountability,
   - prove a branch satisfies acceptance criteria on clean `HEAD`,
   - onboard an opt-in `.engineering/` vault, or
   - run a read-only reliability audit separating confirmed defects from inferred risks.

3. **Where it does *not* auto-trigger on its own:**
   Routine git requests like *"open a PR"* without running `/ship-check` or requesting evidence/accountability route to `git-workflow-and-versioning` instead. To require `anti-slop-engineering` on every PR regardless of how it is opened, add an explicit rule in your project or global `AGENTS.md`.
