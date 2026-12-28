---
name: feature
description: Build a feature end to end — spec, quality bar, plan, incremental build, ship gate, and an evidence-backed PR body. Add "auto" to build the whole plan after one approval, or "ar" to get the questions, approvals and PR body in Egyptian Arabic too
disable-model-invocation: true
---

`/feature` chains the lifecycle commands and skills for one feature, from an idea or approved spec to a review-ready pull request. It owns the order and the human checkpoints. Each step's method lives in the command or skill it names, so the artifact locations and rules are exactly the ones `/spec`, `/planner`, `/build`, and `/ship-check` use.

Those four commands are user-only: the agent can't invoke them. At each step below, **read the linked command file and follow it**, invoking the skills it names. If the file isn't there (only some skills were installed), follow the workflow skill named beside it and tell the user which command's rules were skipped.

`$ARGUMENTS` is the feature: a one-line idea, an issue number or URL, or the path of an existing spec. Add `auto` to build the whole plan after one approval, as `/build auto` does. Add `ar` to get Egyptian Arabic at every point that needs the user; `en` leaves it out when it is on by default. They combine, and neither is part of the feature.

**Arabic part.** With `ar`, or when the user's or the project's instructions ask for Arabic, follow the [Egyptian Arabic part](references/shared/egyptian-arabic-part.md) in every step: the interview, the spec and plan approvals, the ship decision and the PR body. Treat `ar` or `en` as typed for each command file you read below. When Step 4 stops to ask something, put the question in Arabic first, then in English. Otherwise don't load it.

## Step 1 — Spec

Look for an existing spec the way [`/build`](../build/SKILL.md) does (only at the paths its step "Require a spec" accepts).

- **A spec exists and covers this feature:** confirm with the user that it is the one to build, then go to Step 2.
- **No spec, and the idea is vague:** invoke agent-skills:interview-me until the intent is clear, and agent-skills:idea-refine if there are competing directions to choose between.
- **No spec:** read [`../spec/SKILL.md`](../spec/SKILL.md) and follow it (agent-skills:spec-driven-development) to write one with testable acceptance criteria and explicit non-goals.

**Checkpoint:** the user approves the spec. Do not plan against an unapproved spec.

## Step 2 — Quality bar

If the repository has a `CONSTRAINTS.md`, read it and follow it for the rest of the run. If it has none, tell the user that `/constraints` can set one up, and continue without it unless they ask for it now. Do not invent thresholds.

## Step 3 — Plan

Read [`../planner/SKILL.md`](../planner/SKILL.md) and follow it (agent-skills:planning-and-task-breakdown): ordered vertical slices with acceptance criteria and dependencies, contracts and schema first.

Check that every task has its `**Skills:**` line filled in, because Step 4 loads what it names. A UI task also gets agent-skills:browser-testing-with-devtools, since Step 5 needs its screenshots.

**Checkpoint:** the user approves the plan.

## Step 4 — Build

Read [`../build/SKILL.md`](../build/SKILL.md) and follow it (agent-skills:incremental-implementation with agent-skills:test-driven-development): one task at a time by default, or its autonomous section when `auto` was given. The Step 3 approval is its single checkpoint, so don't ask for the plan twice. Each task loads the skills on its `**Skills:**` line, then gets a failing test first, a passing suite and build, and its own commit.

Stop and ask the user, as `/build` does, when a test or build cannot be made to pass, the spec does not answer a question, or a task is high-risk or cannot be undone with `git revert`. For a high-risk task, invoke agent-skills:doubt-driven-development before continuing.

## Step 5 — Ship gate and PR

Read [`../ship-check/SKILL.md`](../ship-check/SKILL.md) and follow it on the finished branch: parallel persona fan-out, merged go/no-go with a rollback plan, and on GO the prove-and-explain PR body (its Phase D).

- A feature defaults to `full` mode. Use `focused` only when Merge Danger gives a two-way door with an isolated blast radius.
- Evidence comes from a clean `HEAD` and covers every acceptance criterion in the spec. UI changes include before/after screenshots with no console errors.

Open the pull request only if the user asked for it, and never merge it.

## Output

```markdown
## Feature: <name>

**Spec:** <path> (approved)
**Plan:** <n> tasks — <n> done, <n> skipped or blocked
**Ship decision:** GO | NO-GO
**Acceptance criteria:** <AC-1 … AC-n, each PASS / FAIL / NOT RUN; the same ones ticked in the spec>
**Open boxes:** <plan and spec boxes still open, with the reason, or "none">

<PR body from prove-and-explain, on GO>
```

## Rules

1. No plan without an approved spec, and no build without an approved plan.
2. Each step defers to its command or skill. `/feature` adds the order and the checkpoints, not new rules.
3. Every acceptance criterion needs evidence on clean `HEAD` before the PR body is written, and its box in the spec is ticked only when it passed.
4. On NO-GO, report the blockers and stop. Do not write a PR body.
5. `/feature` never merges.
