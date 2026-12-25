---
name: fix
description: Fix a bug end to end — reproduce, prove the root cause, regression-test, minimal fix, and an evidence-backed PR body. Start with "short" to keep the PR body brief
disable-model-invocation: true
---

`/fix` chains existing skills for one bug, from symptom to a review-ready pull request. It owns the order and the stop conditions. Each step's method lives in the skill it names.

`$ARGUMENTS` is the bug: an issue number or URL, an error message, or a description of the symptom. If it is empty, ask for the symptom and where it was seen before doing anything else. It may start with **`short`**: Steps 1 to 4 stay the same, and Step 5 writes a short PR body without loading `evidence-and-decisions`.

## Step 1 — Reproduce and find the root cause

Invoke the agent-skills:debugging-and-error-recovery skill.

- Reproduce the failure before editing any code. For a UI or browser bug, also invoke agent-skills:browser-testing-with-devtools and capture the console, network, and DOM state, plus a "before" screenshot.
- If the bug is intermittent and the logs cannot show why, invoke agent-skills:observability-and-instrumentation to add the missing structured fields first, then reproduce again.
- State the root cause with the evidence that proves it.

**Stop and report** (do not guess a fix) when the bug cannot be reproduced or the root cause cannot be proven. Report what was tried, what was observed, and what evidence would settle it.

## Step 2 — Regression test first

Invoke the agent-skills:test-driven-development skill using its Prove-It pattern: write a test that reproduces the bug and confirm it **fails** for the reason found in Step 1.

Commit the failing test on its own before Step 3 (or stage it, if the user has not authorized commits). From here on, the fix must not change it. If the project uses a guard hook, offer to add a `protect` rule for the test now and to remove it after the fix is verified; the user makes both edits.

## Step 3 — Minimal fix

Fix only the proven root cause. Then run the full test suite, type-check, lint, and build.

- Do not bundle refactors or unrelated cleanups into the fix. Note them as follow-ups instead.
- If the regression test passes but other tests now fail, return to Step 1 with the new evidence.

## Step 4 — Classify merge danger

Classify the fix by the evidence-and-decisions skill's Merge Danger rules: door (two-way or one-way) and blast radius.

- **Two-way door, isolated blast radius:** continue in `focused` mode.
- **One-way door, or a blast radius beyond the changed module** (schema or RLS change, auth, payments, public contract, data repair): switch to `full` mode and route the merge decision to a human.
- **The fix turns out to need a design change** (new interface, architecture shift, a conflict with a recorded decision): stop and tell the user. That work belongs in `/feature` or needs a human decision first. Invoke agent-skills:doubt-driven-development for the conflict.

## Step 5 — Prove and package

Invoke the agent-skills:evidence-and-decisions skill in the mode chosen in Step 4. When the user typed `short`, don't invoke it: read [`../pr/SKILL.md`](../pr/SKILL.md), write its short body, and follow its `short` rules for a risky change (warn the user in one line, keep the `Risk` line in the body). The merge decision still goes to a human when Step 4 says so.

- Evidence comes from a clean `HEAD`: the regression test failing without the fix and passing with it, the full suite, and for UI bugs before/after screenshots with no console errors.
- Report any check that did not run as `NOT RUN (<reason>)`.
- When the bug's issue has checkboxes, say which ones the evidence proves and which stay open. Tick them in the issue only when the user says yes.

Open the pull request only if the user asked for it, and never merge it.

## Output

```markdown
## Fix: <one-line summary>

**Root cause:** <what was wrong, with the evidence that proves it>
**Regression test:** <path> — FAIL before fix, PASS after
**Mode:** focused | full | short (requested) — <door>, <blast radius>
**Follow-ups:** <unrelated issues noticed, or "none">

<PR body from evidence-and-decisions, or the short body>
```

## Rules

1. No code edits before the bug is reproduced and the root cause is proven.
2. The regression test must fail before the fix and pass after it, unchanged after Step 2.
3. Fix the root cause only; refactors go in a separate change.
4. Merge danger picks the mode, not line count, unless the user typed `short`.
5. `/fix` never merges.
