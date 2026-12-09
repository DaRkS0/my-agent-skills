---
name: feature
description: Build a feature end to end — spec, quality bar, plan, incremental build, ship gate, and an evidence-backed PR body
disable-model-invocation: true
---

`/feature` chains the lifecycle commands and skills for one feature, from an idea or approved spec to a review-ready pull request. It owns the order and the human checkpoints. Each step's method lives in the command or skill it names, so the artifact locations and rules are exactly the ones `/spec`, `/planer`, `/build`, and `/ship-check` use.

`$ARGUMENTS` is the feature: a one-line idea, an issue number or URL, or the path of an existing spec. Add `auto` to build the whole plan after one approval, as `/build auto` does.

## Step 1 — Spec

Look for an existing spec the way `/build` does (only at the paths it accepts).

- **A spec exists and covers this feature:** confirm with the user that it is the one to build, then go to Step 2.
- **No spec, and the idea is vague:** invoke agent-skills:interview-me until the intent is clear, and agent-skills:idea-refine if there are competing directions to choose between.
- **No spec:** follow the `/spec` flow (agent-skills:spec-driven-development) to write one with testable acceptance criteria and explicit non-goals.

**Checkpoint:** the user approves the spec. Do not plan against an unapproved spec.

## Step 2 — Quality bar

If the repository has a `CONSTRAINTS.md`, read it and follow it for the rest of the run. If it has none, tell the user that `/constraints` can set one up, and continue without it unless they ask for it now. Do not invent thresholds.

## Step 3 — Plan

Follow the `/planer` flow (agent-skills:planning-and-task-breakdown): ordered vertical slices with acceptance criteria and dependencies, contracts and schema first.

For each task, note which specialist skills it needs:
- UI: agent-skills:frontend-ui-engineering and agent-skills:browser-testing-with-devtools
- API or shared types: agent-skills:api-and-interface-design
- Capacitor mobile: agent-skills:capacitor-mobile
- Auth, user input, or data access: agent-skills:security-and-hardening

**Checkpoint:** the user approves the plan.

## Step 4 — Build

Follow the `/build` flow (agent-skills:incremental-implementation with agent-skills:test-driven-development): one task at a time by default, or every task after the single plan approval when `auto` was given. Each task gets a failing test first, a passing suite and build, and its own commit.

Stop and ask the user, as `/build` does, when a test or build cannot be made to pass, the spec does not answer a question, or a task is high-risk or cannot be undone with `git revert`. For a high-risk task, invoke agent-skills:doubt-driven-development before continuing.

## Step 5 — Ship gate and PR

Follow the `/ship-check` flow on the finished branch: parallel persona fan-out, merged go/no-go with a rollback plan, and on GO the anti-slop-engineering PR body (its Phase D).

- A feature defaults to anti-slop `full` mode. Use `focused` only when `/ship-check`'s own skip rule applies and the change is a two-way door with an isolated blast radius.
- Evidence comes from a clean `HEAD` and covers every acceptance criterion in the spec. UI changes include before/after screenshots with no console errors.

Open the pull request only if the user asked for it, and never merge it.

## Output

```markdown
## Feature: <name>

**Spec:** <path> (approved)
**Plan:** <n> tasks — <n> done, <n> skipped or blocked
**Ship decision:** GO | NO-GO
**Acceptance criteria:** <AC-1 … AC-n, each PASS / FAIL / NOT RUN>

<PR body from anti-slop-engineering, on GO>
```

## Rules

1. No plan without an approved spec, and no build without an approved plan.
2. Each step defers to its command or skill. `/feature` adds the order and the checkpoints, not new rules.
3. Every acceptance criterion needs evidence on clean `HEAD` before the PR body is written.
4. On NO-GO, report the blockers and stop. Do not write a PR body.
5. `/feature` never merges.
