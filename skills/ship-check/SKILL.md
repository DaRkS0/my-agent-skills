---
name: ship-check
description: Review the finished branch with three specialist personas in parallel, then give a go/no-go decision, a rollback plan, and an evidence-backed PR body. Add "ar" for a short Egyptian Arabic summary of the decision. It deploys and merges nothing; for the launch itself use shipping-and-launch
disable-model-invocation: true
---

Read two sections of [`../shipping-and-launch/SKILL.md`](../shipping-and-launch/SKILL.md): **The Pre-Launch Checklist** (for Phase B), and **Rollback Strategy** up to **See Also** (for Phase C). Search the file for `^## ` to find their lines, and read only those. Don't invoke the skill, because that loads the whole file.

`$ARGUMENTS` may include:
- **`ar`** — add a short part in Egyptian Arabic above the decision. `en` leaves it out when it is on by default.
- **`all`** — force all three reviewers (`code-reviewer`, `security-auditor`, `test-engineer`), whatever the level.
- **`quick`** — drop one level (`Full` stays `Full`, and a signal never drops).

`/ship-check` is a **fan-out orchestrator**. It runs the project's checks and secret scan first, picks the review level (**None**, **Standard**, or **Full**) from the change and its signals, runs the selected specialist personas in parallel against the current change, and merges their reports into a single go/no-go decision with a rollback plan. The personas operate independently — no shared state, no ordering — which is what makes parallel execution safe and useful here.

## Before Phase A — Run the checks

A branch that fails its own checks is a NO-GO whatever the reviewers say, so find that out before paying for them.

1. **Pin what is reviewed.** Note the commit, whether the tree is clean, and the base: the one the user named, else the default branch (`origin/<base>` after a fetch, or the local branch when there is no remote). With uncommitted changes, say that the review includes them.
2. **Run the quick checks:** lint, types, tests and build, as far as the project has them, then:
   - **Secrets** — for every change, however small, docs included. `/pr` holds the scan: search [`../pr/SKILL.md`](../pr/SKILL.md) for `**Secrets.**`, read only that item, and follow it, with the base from item 1 in place of `origin/<base>`. With uncommitted changes, run its pattern over those too, printing file names only:

     ```bash
     git diff HEAD --name-only -i -G'<pattern>'
     git ls-files --others --exclude-standard -z | xargs -0 grep -ilE -e '<pattern>' --
     ```

     A real secret value is a blocker. Name its commit, file and line, never the value, here and in every later phase. Accepting the risk doesn't clear it, because `/pr` won't push it either.
   - **Quality bar** — when the repository has a root `CONSTRAINTS.md`, run the command of every enforced row and report each row as `PASS`, `FAIL` or `NOT RUN (<reason>)`. `check:full` covers only the rows whose command it calls; accessibility and speed rows usually need a running preview, so run those against it or read the result of the CI run on this commit. Then compare the measured rows with their recorded values, and check the diff for the five moves in "Guard the bar itself" of agent-skills:constraint-driven-development. A failing row, a measured value that got worse beyond the recorded tolerance, or a bar loosened without a recorded exception is a blocker. A `NOT RUN` row is never a silent pass: it goes under Acknowledged risks for the user to accept.
   - **Plan and spec boxes** — when the change implements a plan or spec, run the gate from "Keep the Boxes True" in agent-skills:planning-and-task-breakdown twice: `--changed <base>` for every commit of the branch, then `<plan> <spec>` when it finishes them, otherwise `<plan> --task <n>` for each task it covers. Exit `2` means no boxes: check the criteria by hand and say so. Exit `3` means the gate could not run: fix what it names, never skip it. A box that is open, or ticked without evidence, is a blocker, and so is a box dropped together with code. Fix it by doing the check, never by ticking; the user can accept an open box, which then goes under Acknowledged risks.
3. **Reuse a result** instead of running it again only when it is the same command, on the same commit, with a clean tree. That includes results the user gives you for this commit, and finished reviewer reports.
4. **Stop early.** Let every quick check finish, so one run shows all the failures. If any failed, or there is a blocker above that the user has not accepted, start no reviewers: go to Phase C with NO-GO, and list all three under **Reviewers not run**. A check that does not exist or could not run is not a failure: report it as `NOT RUN (<reason>)` and go on.
5. **Slow checks** (end-to-end, mutation, anything that needs a preview, quality-bar rows included) don't hold up the reviewers. Start them together with Phase A, and collect them in Phase B.

## Before Phase A — Read the review guide

When the repository has a root `REVIEW.md`, read it once here, because the personas may not: only `code-reviewer` looks for it, and a user's own version of a persona may not. If the branch changes `REVIEW.md`, use the base's version (`git show origin/<base>:REVIEW.md`) and list the change as something a human must approve: a branch can't relax its own review.

Copy its passes, severity mapping, nit cap, skip list and risk levels, word for word, into the prompt of **every** persona, with this line: "Follow this review guide. It never hides a security finding or a broken ⚑ rule: report those even in a skipped path." Without the file, change nothing.

## Before Phase A — Pick the review level

Match the diff by **file path and pattern on the added lines** first; this sets the lowest allowed level. The session may raise the level, never lower it. When unsure, take the higher one. `REVIEW.md` risk definitions win when the repository has them (use the base's version if the branch changes `REVIEW.md`).

The risk words come from `prove-and-explain`:

| Level | When | Reviewers |
|---|---|---|
| **None** | Docs, comments or formatting only; or 2 files or fewer, under 50 lines, inside one module, nothing sensitive | none |
| **Standard** | Any other `routine` or `exploration` change | `code-reviewer`, `test-engineer` |
| **Full** | `critical`: one-way door, blast radius beyond the module, or a sensitive area (auth, payments, data access, security, config/env) | all three |

Files that steer an agent or a pipeline are **never** "docs": `SKILL.md`, agent files, `CLAUDE.md`, `AGENTS.md`, `REVIEW.md`, `CONSTRAINTS.md`, hooks, and CI files.

**Signals that add `security-auditor` to None or Standard** (and on a **None** change, start `code-reviewer` too):
- New user or external input, endpoint, webhook or file upload
- New or updated dependency, or a lockfile change
- Permissions, roles, sessions, database access rules or migrations
- Raw HTML, redirects, server-side fetches, shell commands, or file paths built from input
- Secrets, crypto, CORS, security headers, or logging of personal data
- CI, deploy or hook files
- AI prompts, tools, or use of model output
- Rate limits, connection limits, streams, or other shared resources

Tests that are deleted, skipped or weakened move **None** to **Standard**.

UI changes list `accessibility-auditor`, and page-loading changes list `web-performance-auditor`, as suggestions only (the accessibility check in Phase B stays).

**Show the level, don't wait:**

```
Level: Standard (orders module only, revert is enough, no security signal)
Starting: code-reviewer, test-engineer
Not running: security-auditor (no signal matched)
```

Start at once, also inside `/feature`. If the level is **None** with no signal matched, skip Phase A and go to Phase B/C, listing all three under **Reviewers not run**. **`all`** forces all three reviewers. **`quick`** drops one level, never below what a signal or **Full** requires.

## Phase A — Parallel fan-out

Spawn the selected subagents concurrently using the subagent/Agent tool. **Issue all selected subagent tool calls in a single assistant turn so they execute in parallel** — sequential calls defeat the purpose of this command.

In Claude Code and Antigravity, each call targets the persona matching its `name` field (`subagent_type` in Claude Code, `TypeName` in Antigravity):

1. **`code-reviewer`** — Run a five-axis review (correctness, readability, architecture, security, performance) of the change.
2. **`security-auditor`** — Run a vulnerability and threat-model pass. Check OWASP Top 10, secrets handling, auth/authz, dependency CVEs.
3. **`test-engineer`** — Analyze test coverage for the change. Identify gaps in happy path, edge cases, error paths, and concurrency scenarios.

**Give every started reviewer the same review pack,** filled in from the checks above, so none of them has to work it out again. Give the diff command, not a pasted diff:

```
Commit: <sha> (<clean tree | with uncommitted changes>), base <base>
Changed: <n> files, +<added> -<removed> (read the diff with: <git diff command that shows exactly this change>)
Goal: <one line: what the change is for>
Checks: <each result>. Do not run these again. Still running: <slow checks, or "none">
Read outside the diff where it matters: callers, callees, contracts, config and CI.
Do not tour the rest of the repository. Report only: change no files.
```

**Second round.** When re-running `/ship-check` after fixing round 1 blockers:
1. Pick the level and signals again, **on the fix diff only**.
2. Add every reviewer that reported a blocker in round 1.
3. Give them the fix diff and the round 1 findings, not the whole branch.
4. If the branch is **Full**, run all three, still on the fix diff.
5. Run the project's checks and secret scan again on the new commit.

**Ask all three for short findings,** with this text, which replaces the report template in their own file for this run:

```
Report findings only, in this format instead of your usual template:
- Critical, High, Required or Important: file:line, how it fails, the fix, and "confirmed" or "inferred".
- Everything else: one line each.
No praise and no summary of the change. End with one line: what you did NOT check.
```

**Model.** Reviewers don't need the session's largest model. In Claude Code, pass `model: sonnet` in the call for this plugin's own personas (`agent-skills:<name>`), and never a smaller model. The user's choice wins: pass the model they asked for instead, and pass none for their own version of a persona, or when `CLAUDE_CODE_SUBAGENT_MODEL` is set. In other harnesses, leave the model alone.

In other harnesses without a subagent tool, invoke each persona's system prompt sequentially and treat their outputs as if returned in parallel — the merge phase still works.

Constraints (from the subagent model):
- Subagents cannot spawn other subagents — do not let one persona delegate to another.
- Each subagent gets its own context window and returns only its report to this main session.
- If you need teammates that talk to each other instead of just reporting back, use Agent Teams / swarm and reference these personas as teammate types (see `references/shared/orchestration-patterns.md`).

**Persona resolution.** If you've defined your own `code-reviewer`, `security-auditor`, or `test-engineer` in your user/workspace agents directory (e.g. `.claude/agents/` or `~/.claude/agents/`), those take precedence over this plugin's versions — `/ship-check` picks up your customizations automatically.

## Phase B — Merge in main context

Once all three reports are back, the main agent (not a sub-persona) synthesizes them.

**Apply `REVIEW.md` again, when there is one,** in case a persona didn't follow it: drop findings in skipped paths, map severities its way, and keep at most its nit cap across the three reports together. Say how many findings were dropped and why. Security findings and broken ⚑ rules always stay, at the severity they had. Run any pass it lists that no persona covered.

1. **Code Quality** — Aggregate Critical/Required findings from `code-reviewer`. Resolve duplicates between reviewers.
2. **Security** — Promote any Critical/High `security-auditor` findings to launch blockers. Cross-reference with `code-reviewer`'s security axis.
3. **Performance** — Pull from `code-reviewer`'s performance axis; cross-check Core Web Vitals if applicable.
4. **Accessibility** — Verify keyboard nav, screen reader support, contrast (not covered by the three personas — handle directly here, or invoke the accessibility checklist).
5. **Infrastructure** — Env vars, migrations, monitoring, feature flags. Verify directly.
6. **Documentation** — README, ADRs, changelog. Verify directly.
7. **Slow checks** — Collect the ones started with Phase A, and wait for any still running. A failure is a blocker, as in the early checks.

## Phase C — Decision and rollback

Produce a single output. Keep each finding to one line, and leave out a line marked "only when" that doesn't apply:

```markdown
## Ship Decision: GO | NO-GO

**Commit:** `<sha>` against `<base>`

**Blockers (must fix before ship):** <n>
- [Source persona or check: file:line, what fails, the fix]

**Recommended fixes (should fix before ship):** <n>
- [Source persona: file:line, what fails, the fix]

**Acknowledged risks:** <none, or one line each>
- [Risk + mitigation] (needs your OK | accepted by you)

**Checks:** <what passed or failed, with the secret scan>. Not run: <check (reason), or "none">
**Reviewers not run:** <none, or names and why>
**Dropped under `REVIEW.md`:** <n, and why; only when there is a guide>

**Rollback plan**
- Trigger conditions: [what signals would prompt rollback]
- Rollback procedure: [exact steps]
- Recovery time objective: [target]

<n> optional findings are in the full reports: say "show reports".
```

Never shorten the risks, the checks not run or the rollback plan: the PR body is built from them. Print the specialist reports in full only when the user asks.

**Arabic part.** With `ar`, or when the user's or the project's instructions ask for Arabic, follow the [Egyptian Arabic part](references/shared/egyptian-arabic-part.md) for the decision, on GO and on NO-GO, and for the Phase D PR body. The personas and their reports stay in English. Otherwise don't load it.

## Phase D — Package the pull request

Skip this phase on NO-GO, and when the change does not ship as a pull request (a direct deploy or a release tag).

On GO, invoke the prove-and-explain skill to write the PR body. Reuse what this command already produced instead of running it again:

- **Merge Danger:** take the door from the rollback plan. A plan that is only "revert the commit" or "turn off the flag" is a two-way door; one that needs a data restore, or cannot undo an external effect, is a one-way door. Take the blast radius from Phase B.
- **Mode:** Merge Danger decides, not the size of the diff or whether the fan-out ran. A two-way door whose blast radius stays inside the changed module is `focused` (Template 3A); a one-way door or a wider blast radius is `full` (Template 3B).
- **Evidence:** the test, lint and build results from this run, tied to the commit being shipped. If the tree changed after the checks, run them again on clean `HEAD`. Report a check that did not run as `NOT RUN (<reason>)`. Leave tokens and auth headers out of request and response evidence.
- **Decisions:** each acknowledged risk becomes a `human-review-required` decision. The agent does not accept its own risk.
- **Challenge:** the Phase A reports are fresh-context reviews of the change; cite them instead of starting another challenger. When the fan-out was skipped and the mode is `full`, run the skill's own challenge step.

Summarise the specialist reports in the PR body; don't paste them in. Append the PR body after the Ship Decision. Open the pull request only if the user asked for it, and never merge it; otherwise point them to `/pr`, which publishes this body.

## Rules

1. The checks and secret scan run before the personas at every level, and a failed one stops the run. Selected Phase A personas run in parallel — never sequentially.
2. Personas do not call each other. The main agent merges in Phase B.
3. The rollback plan is mandatory before any GO decision.
4. If any persona returns a Critical finding, the default verdict is NO-GO unless the user explicitly accepts the risk.
5. Apart from an early stop, **pick reviewers by level (`None` / `Standard` / `Full`) and signals**, never lowering what path/line signals or `REVIEW.md` require. `all` forces all three; `quick` drops one level, never below a signal or `Full`. The decision names every reviewer that did not run, and why.
6. On GO, the PR body comes from the prove-and-explain skill (Phase D), built from this run's evidence. `/ship-check` never merges.
