---
name: ship-check
description: Review the finished branch with three specialist personas in parallel, then give a go/no-go decision, a rollback plan, and an evidence-backed PR body. Add "ar" for a short Egyptian Arabic summary of the decision. It deploys and merges nothing; for the launch itself use shipping-and-launch
disable-model-invocation: true
---

Invoke the agent-skills:shipping-and-launch skill.

`$ARGUMENTS` may include **`ar`**: add a short part in Egyptian Arabic above the decision. `en` leaves it out when it is on by default.

`/ship-check` is a **fan-out orchestrator**. It runs three specialist personas in parallel against the current change, then merges their reports into a single go/no-go decision with a rollback plan. The personas operate independently — no shared state, no ordering — which is what makes parallel execution safe and useful here.

## Before Phase A — Read the review guide

When the repository has a root `REVIEW.md`, read it once here, because the personas may not: only `code-reviewer` looks for it, and a user's own version of a persona may not. If the branch changes `REVIEW.md`, use the base's version (`git show origin/<base>:REVIEW.md`) and list the change as something a human must approve: a branch can't relax its own review.

Copy its passes, severity mapping, nit cap, skip list and risk levels, word for word, into the prompt of **every** persona, with this line: "Follow this review guide. It never hides a security finding or a broken ⚑ rule: report those even in a skipped path." Without the file, change nothing.

## Phase A — Parallel fan-out

Spawn three subagents concurrently using the subagent/Agent tool. **Issue all three subagent tool calls in a single assistant turn so they execute in parallel** — sequential calls defeat the purpose of this command.

In Claude Code and Antigravity, each call targets the persona matching its `name` field (`subagent_type` in Claude Code, `TypeName` in Antigravity):

1. **`code-reviewer`** — Run a five-axis review (correctness, readability, architecture, security, performance) on the staged changes or recent commits. Output the standard review template.
2. **`security-auditor`** — Run a vulnerability and threat-model pass. Check OWASP Top 10, secrets handling, auth/authz, dependency CVEs. Output the standard audit report.
3. **`test-engineer`** — Analyze test coverage for the change. Identify gaps in happy path, edge cases, error paths, and concurrency scenarios. Output the standard coverage analysis.

In other harnesses without a subagent tool, invoke each persona's system prompt sequentially and treat their outputs as if returned in parallel — the merge phase still works.

Constraints (from the subagent model):
- Subagents cannot spawn other subagents — do not let one persona delegate to another.
- Each subagent gets its own context window and returns only its report to this main session.
- If you need teammates that talk to each other instead of just reporting back, use Agent Teams / swarm and reference these personas as teammate types (see `references/shared/orchestration-patterns.md`).

**Persona resolution.** If you've defined your own `code-reviewer`, `security-auditor`, or `test-engineer` in your user/workspace agents directory (e.g. `.claude/agents/` or `~/.claude/agents/`), those take precedence over this plugin's versions — `/ship-check` picks up your customizations automatically.

## Phase B — Merge in main context

Once all three reports are back, the main agent (not a sub-persona) synthesizes them.

**Apply `REVIEW.md` again, when there is one,** in case a persona didn't follow it: drop findings in skipped paths, map severities its way, and keep at most its nit cap across the three reports together. Say how many findings were dropped and why. Security findings and broken ⚑ rules always stay, at the severity they had. Run any pass it lists that no persona covered.


1. **Code Quality** — Aggregate Critical/Required findings from `code-reviewer` and any failing tests, lint, or build output. Resolve duplicates between reviewers.
2. **Security** — Promote any Critical/High `security-auditor` findings to launch blockers. Cross-reference with `code-reviewer`'s security axis.
3. **Performance** — Pull from `code-reviewer`'s performance axis; cross-check Core Web Vitals if applicable.
4. **Accessibility** — Verify keyboard nav, screen reader support, contrast (not covered by the three personas — handle directly here, or invoke the accessibility checklist).
5. **Infrastructure** — Env vars, migrations, monitoring, feature flags. Verify directly.
6. **Documentation** — README, ADRs, changelog. Verify directly.
7. **Quality bar** — when the repository has a root `CONSTRAINTS.md`, run the command of every enforced row and report each row as `PASS`, `FAIL` or `NOT RUN (<reason>)`. `check:full` covers only the rows whose command it calls; accessibility and speed rows usually need a running preview, so run those against it or read the result of the CI run on this commit. Reuse a result that already ran on this commit. Then compare the measured rows with their recorded values, and check the diff for the five moves in "Guard the bar itself" of agent-skills:constraint-driven-development. A failing row, a measured value that got worse beyond the recorded tolerance, or a bar loosened without a recorded exception is a blocker. A `NOT RUN` row is never a silent pass: it goes under Acknowledged risks for the user to accept.
8. **Plan and spec boxes** — when the change implements a plan or spec, fetch the base and run the gate from "Keep the Boxes True" in agent-skills:planning-and-task-breakdown twice: `--changed origin/<base>` for every commit of the branch, then `<plan> <spec>` when it finishes them, otherwise `<plan> --task <n>` for each task it covers. Exit `2` means no boxes: check the criteria by hand and say so. Exit `3` means the gate could not run: fix what it names, never skip it. A box that is open, or ticked without evidence, is a blocker, and so is a box dropped together with code. Fix it by doing the check, never by ticking; the user can accept an open box, which then goes under Acknowledged risks.

## Phase C — Decision and rollback

Produce a single output:

```markdown
## Ship Decision: GO | NO-GO

### Blockers (must fix before ship)
- [Source persona: Critical finding + file:line]

### Recommended fixes (should fix before ship)
- [Source persona: Important finding + file:line]

### Acknowledged risks (shipping anyway)
- [Risk + mitigation]

### Rollback plan
- Trigger conditions: [what signals would prompt rollback]
- Rollback procedure: [exact steps]
- Recovery time objective: [target]

### Specialist reports (full)
- [code-reviewer report]
- [security-auditor report]
- [test-engineer report]
```

**Arabic part.** With `ar`, or when the user's or the project's instructions ask for Arabic, follow the [Egyptian Arabic part](references/shared/egyptian-arabic-part.md) for the decision, on GO and on NO-GO, and for the Phase D PR body. The personas and their reports stay in English. Otherwise don't load it.

## Phase D — Package the pull request

Skip this phase on NO-GO, and when the change does not ship as a pull request (a direct deploy or a release tag).

On GO, invoke the prove-and-explain skill to write the PR body. Reuse what this command already produced instead of running it again:

- **Merge Danger:** take the door from the rollback plan. A plan that is only "revert the commit" or "turn off the flag" is a two-way door; one that needs a data restore, or cannot undo an external effect, is a one-way door. Take the blast radius from Phase B.
- **Mode:** Merge Danger decides, not the size of the diff or whether the fan-out ran. A two-way door whose blast radius stays inside the changed module is `focused` (Template 3A); a one-way door or a wider blast radius is `full` (Template 3B).
- **Evidence:** the test, lint and build results from Phase B, tied to the commit being shipped. If the tree changed after Phase B, run them again on clean `HEAD`. Report a check that did not run as `NOT RUN (<reason>)`. Leave tokens and auth headers out of request and response evidence.
- **Decisions:** each acknowledged risk becomes a `human-review-required` decision. The agent does not accept its own risk.
- **Challenge:** the Phase A reports are fresh-context reviews of the change; cite them instead of starting another challenger. When the fan-out was skipped and the mode is `full`, run the skill's own challenge step.

Summarise the specialist reports in the PR body; don't paste them in. Append the PR body after the Ship Decision. Open the pull request only if the user asked for it, and never merge it; otherwise point them to `/pr`, which publishes this body.

## Rules

1. The three Phase A personas run in parallel — never sequentially.
2. Personas do not call each other. The main agent merges in Phase B.
3. The rollback plan is mandatory before any GO decision.
4. If any persona returns a Critical finding, the default verdict is NO-GO unless the user explicitly accepts the risk.
5. **Skip the fan-out only if all of the following are true:** the change touches 2 files or fewer, the diff is under 50 lines, the blast radius stays inside the changed module, and it does not touch auth, payments, data access, config/env, or anything `REVIEW.md` puts at its critical level. Otherwise, default to fan-out. `/ship-check` is designed for production-bound changes — when the blast radius is non-trivial, run the parallel review even if the diff looks small.
6. On GO, the PR body comes from the prove-and-explain skill (Phase D), built from this run's evidence. `/ship-check` never merges.
