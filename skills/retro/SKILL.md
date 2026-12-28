---
name: retro
description: Look back over recent commits, merged PRs, issues, and incidents to find recurring mistakes, then propose the rule, check, or eval that would have caught each one — read-only until approved
disable-model-invocation: true
---

`/retro` looks back at what already happened and turns repeated mistakes into standing rules. It is **read-only**: it reports findings and proposes exact rule text, and writes nothing until the user says yes to a specific proposal.

`$ARGUMENTS` sets the window and scope: a duration (`30d`, `90d`), a date or tag (`since v2.3.0`), and optionally a path (`src/billing`). With no arguments, look back 30 days over the whole repository. State the window you used at the top of the report.

## Step 1 — Collect the history

Gather each source below for the window. When a source is not available (no `gh` login, no issue tracker access, no incident notes), say so in the report and continue with the rest; never fill a gap with guesses.

- **Reverts:** `git log --since=<window> --grep='^Revert "' --format='%h %s'`
- **Fix commits:** `git log --since=<window> -i -E --grep='^(fix|hotfix)' --format='%h %s'`
- **Fix-forwards:** a fix merged within a few days of the change it repairs, touching the same files. Pair them with `git log --since=<window> --name-only --format='--%h %ad %s' --date=short`.
- **Hotspots:** files changed most often by fix commits and reverts. `git log --since=<window> -i -E --grep='^(fix|hotfix|Revert)' --name-only --format= | sort | uniq -c | sort -rn | head -20`
- **Merged PR review comments:** `gh api "repos/<owner>/<repo>/pulls?state=closed&per_page=100"` for merged PRs in the window, then `gh api repos/<owner>/<repo>/pulls/<n>/comments` and `.../reviews` for each. Keep the author, whether it was a bot or agent, and whether a later commit changed the commented lines.
- **Issues:** bugs opened or closed in the window (`gh api "repos/<owner>/<repo>/issues?state=all&labels=bug&since=<date>&per_page=100"`).
- **Incident notes:** postmortems, runbook updates under `docs/runbooks/`, and change records under `.engineering/changes/` when they exist.

Also work out the **regression rate** (reverted ÷ merged PRs in the window), counted as the "Regression rate" line of the `prove-and-explain` PR template says. Without the host's PR list, write `NOT RUN (<reason>)`.

## Step 2 — Find what recurs

Invoke the agent-skills:prove-and-explain skill and run steps 1–5 of its review-mining pipeline (Mine → Extract → Classify → Reduce & Merge → Distill, in its workflow protocols) over what Step 1 collected. Promotion (its step 6) happens only after the user approves a proposal.

- **A finding recurs** when it appears at least twice in the window: two reverts for the same cause, the same review comment on two PRs, two bugs with one root cause. A one-off goes in the report's appendix, not in the proposals.
- Read existing root `CODING_STANDARDS.md`, `REVIEW.md`, `CONSTRAINTS.md`, and `.engineering/invariants/registry.md` first. A finding an existing rule already covers is a broken or unenforced rule, not a new one: say which rule and why it didn't catch it.

## Step 3 — Pick a target and a rung for each finding

Give each recurring finding exactly one target, and the rung of the escalation ladder in the `context-engineering` skill that will hold it (a rules-file line, a skill, or a hook or lint rule): the lowest rung that works, one rung higher when a lower rung already failed to stop it, and a hook or lint rule when it must always hold.

| Finding | Target | Proposed through |
|---|---|---|
| A coding mistake a reviewer can name | A rule in root `CODING_STANDARDS.md` with a new stable ID; add a lint rule when one can check it | `code-review-and-quality`: exact rule text, never a direct edit |
| A review-process gap (a missed pass, a path that should be skipped, too many nits) | A change to root `REVIEW.md` | The knowledge map's review-guide rules |
| A number that drifted (coverage, bundle size, latency) | A row in root `CONSTRAINTS.md` | `constraint-driven-development` |
| A rule that must always hold | An invariant, `Proposed` → `Shadow` → `Active`, in an onboarded repository | `prove-and-explain` |
| A bug that came back | A regression test reproducing it, or an agent eval case built from it | `test-driven-development` |
| A choice the team keeps re-arguing | A `DEC-*` decision record | `documentation-and-adrs` |
| Agent-only knowledge with no possible check | One line in the rules file | `context-engineering` (only when nothing above fits) |

## Step 4 — Rate past AI review findings

When the window has review comments from a bot or agent, rate them by rule or category:

- **Acted on:** a later commit in the same PR changed the commented lines.
- **Dismissed:** resolved, replied to, or merged without a change.

A category dismissed more often than acted on is noisy: propose tuning its wording or dropping it. Count nits per review against the nit cap in `REVIEW.md`, when it has one. Label these numbers as estimates from comment and commit history, not as a precision measurement.

## Step 5 — Report and propose

Write the report below. Every proposal carries its exact text, its target file, its rung, its provenance links, and `Decided By: human-review-required`. Then ask which proposals to apply. Write only the ones the user approves, each through the skill named in Step 3, one change per proposal.

## Output

```markdown
## Retro: <repo> @ <short-sha>, <window>

### Sources
| Source | Items | Note |
|---|---|---|
| Reverts | <n> | |
| Fix commits / fix-forwards | <n> / <n> | |
| Merged PRs (review comments) | <n> (<n>) | |
| Issues | <n> | NOT RUN (<reason>) when unavailable |
| Incident notes | <n> | |

**Regression rate:** <reverted> ÷ <merged PRs> = <percent>, or NOT RUN (<reason>)

### Hotspots
| File | Fixes + reverts |
|---|---|

### Recurring findings and proposals
#### R1: <canonical statement of the finding>
- **Seen:** <n> times — <links to PRs, commits, issues>
- **Existing rule:** <rule ID that should have caught it and why it didn't, or "none">
- **Target:** <file> · **Rung:** <rules-file line | skill | hook or lint>
- **Proposed text:**
  > <exact rule, check, threshold, or test description>
- **Decided By:** `human-review-required`

### AI review signal
| Category | Acted on | Dismissed | Proposal |
|---|---|---|---|
Nits per review: <median> (cap: <REVIEW.md cap or "none">)

### One-offs (not proposed)
- <finding> — <link>

### Limits
<what was not available or not traced>
```

## Rules

1. Read-only until the user approves a specific proposal; then write only that proposal.
2. Every finding cites its provenance: a commit, PR, issue, or note link. No link, no finding.
3. One occurrence is not a pattern. Propose only what recurs in the window.
4. A finding an existing rule covers is reported as that rule failing, not as a new rule.
5. Prefer a check over a sentence: a rules-file line is the last resort, used only when nothing can check it.
