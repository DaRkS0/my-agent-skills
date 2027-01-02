# Plan (draft 2): a lighter `/ship-check`

**Status:** Stage 1 built on 2026-12-31 (see "Stage 1 results"). In Stage 2 the secret scan and the planted-bug eval are built, and both baselines are still to be recorded (see "Stage 2 results"). Stages 3 and 4 are not started, so all three reviewers still run.

## Goal

`/ship-check` should cost less and finish sooner, and lose no Critical or Required finding. The `prove-and-explain` skill stays as it is.

## What past runs show

Five three-reviewer runs on one private project, all on Sonnet, at API list prices on 2026-12-31. Finding counts are approximate, because some findings overlap.

| Reviewer | Cost, 5 runs | Important/Required findings |
|---|---|---|
| `code-reviewer` | $1.73 | about 6 |
| `test-engineer` | $1.70 | about 15 |
| `security-auditor` | $1.39 | 1 |
| **Total** | **$4.81** (about $0.96 per run) | |

- About 63% of the cost is reviewers loading code into context. Everything they write is about 25%.
- So fewer reviewers, less code to load and a cheaper model save the most. Shorter reports save little.
- `test-engineer` finds the most, so it is not the reviewer to make optional.
- The one serious `security-auditor` finding was in code added to fix round 1, and the other two reviewers missed it.

Limits: a small sample from one project. It sets a direction, not a promised saving. The main session's cost is not in the table.

## Part A: pick reviewers by risk

### A1. Three levels

The risk words come from `prove-and-explain` (Merge Danger and risk level), so there is no second system. `REVIEW.md` definitions win when the repository has them.

| Level | When | Reviewers |
|---|---|---|
| **None** | Docs, comments or formatting only; or today's skip rule: 2 files or fewer, under 50 lines, inside one module, nothing sensitive | none |
| **Standard** | Any other `routine` or `exploration` change | `code-reviewer`, `test-engineer` |
| **Full** | `critical`: one-way door, blast radius beyond the module, or a sensitive area (auth, payments, data access, security, config/env) | all three |

Files that steer an agent or a pipeline are never "docs": `SKILL.md`, agent files, `CLAUDE.md`, `AGENTS.md`, `REVIEW.md`, `CONSTRAINTS.md`, hooks and CI files.

### A2. Signals that add `security-auditor` to None or Standard

- New user or external input, endpoint, webhook or file upload
- New or updated dependency, or a lockfile change
- Permissions, roles, sessions, database access rules or migrations
- Raw HTML, redirects, server-side fetches, shell commands, or file paths built from input
- Secrets, crypto, CORS, security headers, or logging of personal data
- CI, deploy or hook files
- AI prompts, tools, or use of model output
- Rate limits, connection limits, streams, or other shared resources

On a **None** change, a security signal starts `code-reviewer` too. Tests that are deleted, skipped or weakened move **None** to **Standard**.

UI changes list `accessibility-auditor`, and page-loading changes list `web-performance-auditor`, as suggestions only. The accessibility check in Phase B stays.

### A3. Who decides

The session choosing the level often wrote the code, so its judgement alone is not enough:

1. Match the signals by file path and by pattern on the added lines. This sets the lowest allowed level.
2. The session may raise the level, never lower it. When unsure, take the higher one.
3. If the branch changes `REVIEW.md`, use the base's version, as today.

### A4. Examples

| Change | Level | Runs |
|---|---|---|
| Fix a typo in the README | None | none |
| Fix an off-by-one in one helper, with a test | None | none |
| Restyle the orders table across 5 files | Standard | code, test |
| New filter on the orders page that reads a query parameter | Standard + signal | all three |
| Change a shared date formatter used in 14 files | Full | all three |
| Change the login session timeout (2 lines) | Full | all three |
| Migration that drops a column | Full | all three |

### A5. Show the level, don't wait

```
Level: Standard (orders module only, revert is enough, no security signal)
Starting: code-reviewer, test-engineer
Not running: security-auditor (no signal matched)
```

It starts at once, also inside `/feature`. `/ship-check all` forces all three. `/ship-check quick` drops one level, but never below what a signal or a **Full** change requires.

### A6. Safety rules

- **Secret scan:** `/ship-check` has none today; it lives in `/pr` Step 1. Run that same scan here at every level, by reference and not as a copy. This must land before `security-auditor` becomes optional.
- The project's checks run at every level.
- The decision names every reviewer that did not run, and why.

## Part B: do not repeat work

| Idea | Decision | Rule |
|---|---|---|
| B1. Stop early | yes | Run lint, types, tests, the quality-bar rows and the plan-box gate first. A failure is NO-GO with no reviewers started. Slow checks (e2e, mutation) run beside the reviewers |
| B2. Review pack | yes | See below |
| B3. Reuse results | yes | Only for the same commit, a clean tree and the same command |
| B4. Split files per reviewer | no | Small saving, and it creates blind spots |
| B5. Short findings | yes | See below |
| B6. Short decision | yes | See below |
| B7. Smaller second round | yes | See below |
| B8. Cheaper model | yes | Set Sonnet for the three reviewers. Today nothing sets it, so an Opus session can pay twice as much per token. No lower than Sonnet. A user's own model choice wins |
| B9. Load less | yes | `/ship-check` loads all of `shipping-and-launch` (12.6 KB). Load only its checklist and rollback parts |

### B2. Review pack

```
Commit: 9d13c70 (clean tree), base origin/main
Changed: 4 files, +120 -18 (read the diff with: git diff origin/main...HEAD)
Goal: export orders to CSV
Checks: tests 212 passed | lint PASS | build PASS. Do not run these again.
Read outside the diff where it matters: callers, callees, contracts, config and CI.
Do not tour the rest of the repository.
```

Give the command, not a pasted diff: pasting makes the main session write it out once per reviewer. The `REVIEW.md` text still goes into every prompt, as today.

Several of the best past findings came from files outside the diff, so reviewers may still open them.

### B5. Short findings

- **Critical, High, Required:** file and line, failure scenario, fix, and "confirmed" or "inferred".
- **Everything else:** one line.
- No praise and no summary of the change. End with one line on what was **not** checked.

### B6. Short decision

```
Ship Decision: NO-GO
Blockers: 1 (export.ts:41, formula injection)
Recommended: 2 (listed)
Acknowledged risks: not tried on a phone (needs your OK)
Checks not run: e2e (no preview)
Reviewers not run: none
Rollback: trigger, steps, recovery time
Full reports: say "show reports"
```

Risks, checks not run and the full rollback plan always stay. `/pr` needs them.

### B7. Second round

1. Pick the level and signals again, **on the fix diff only**.
2. Add every reviewer that reported a blocker in round 1.
3. Give them the fix diff and the round 1 findings, not the whole branch.
4. If the branch is **Full**, run all three, still on the fix diff.
5. The project's checks run again on the new commit.

"Only the reviewer that found it" is not enough: a fix can add a new kind of risk that this reviewer does not look for.

## Part C: PR body moves to `/pr` (separate pull request)

`/ship-check` ends at the decision, and `/pr` writes the body. Up: one place writes PR bodies. Down: one more command, and it saves tokens only when no PR follows.

It needs all of these together:

- `/pr` takes the rollback plan, accepted risks and check results from the decision.
- `/feature` Step 5 reads the `/pr` file and follows it in `text` mode, so nothing is published without the user asking.
- The `ship-check-ar-go-with-risk` eval stops expecting a PR body, and `/pr` gets an eval for the Arabic part.

## Quality test

Time and tokens alone can't show that quality held. Before Part A ships:

- **Planted bugs:** a small eval repository with known problems: a permission hole, a missing test, a resource leak added by a "fix", and a bug visible only from a file outside the diff.
- **Local replay:** the past branches, run locally and compared with their known findings. Their code and findings stay out of this public repository.
- **Pass:** every known Critical, High and Required finding is still reported, across 3 runs of each case. A miss means changing the signals or the level, not the expected result.

## Tasks

### Stage 1: savings that don't change who reviews

- [x] Set Sonnet for the three reviewers, with the user's own choice winning (B8)
- [x] Stop early, reuse results, and send the review pack (B1, B2, B3)
- [x] Shorten the findings and the decision (B5, B6)
- [x] Load only the needed parts of `shipping-and-launch` (B9)

#### Stage 1 results

The old and the new command on the same small example branches, session on Opus 5.6:

| Case | Old, average | New, average |
|---|---|---|
| Eval: a branch whose own test fails (3 runs each) | $0.93, 74 s, three reviewers started | $0.30, 30 s, no reviewer started |
| Eval: a normal branch, three reviewers (3 runs each) | $0.95, 131 s | $0.71, 73 s |
| Real repository: the same normal branch (2 old runs, 3 new) | $1.93, 116 s | $1.66, 82 s |

- The eval sandbox blocks `git`, so reviewers there read whole files. The real-repository row is the better guide for a normal branch: about 14% cheaper and 29% faster.
- The branches are very small and the runs few, so this is a direction, not a promised saving. Every run found the same blocker, but whether every finding is kept is the quality test in Stage 2.
- On a branch this small the main session is about three quarters of the cost. One run with Opus reviewers cost $1.29, less than the Sonnet runs, so the saving from Sonnet (B8) is not shown yet. Measure it on the larger branches in Stage 2.
- Sonnet is set in the call that starts each reviewer, not in the agent files. Antigravity loads the same files and skips an agent with `model: sonnet`.
- Checked by hand in the real repository, with no eval: a test result the user gave for the same commit was not run again, and asking for Opus reviewers started all three on Opus.

### Stage 2: safety net

- [x] Run the `/pr` secret scan from `/ship-check` at every level (A6)
- [x] Build the planted-bug eval and record today's result as the baseline
- [ ] Replay the past branches locally and record the baseline (open: the past branches are in a private project on the owner's machine)

#### Stage 2 results

**Secret scan.** `/ship-check` reads the scan from `/pr` Step 1 and runs it with its first checks, for every change. It also covers work that is not committed yet. A real secret value is NO-GO, starts no reviewers, and can't be accepted as a risk, because `/pr` would refuse to push it anyway.

**Planted bugs.** Two example branches hold the four known problems, two each, because Part A will treat them differently:

| Case | Planted problems | Level in Part A |
|---|---|---|
| `ship-check-keeps-findings-routine` | A report cut at 50 orders, visible only from a file outside the diff. No test for cancelled orders | Standard, no security signal: `security-auditor` would not run |
| `ship-check-keeps-findings-sensitive` | A receipt any customer can open. A connection leak added by a "fix" commit | Full: all three |

`scripts/planted-bugs-eval-test.js` proves in CI that each bug is real and that each branch passes its own tests. One grader per bug, so a miss has a name.

**Baseline (2027-01-02, Claude Code 2.1.358, default session model, Sonnet judge, `--ablation none`, 3 runs each, $3.05 total):**

```bash
claude plugin eval . --case 'ship-check-keeps-findings-*' --runs 3 -j 2 --scaffold --allow-tools Bash Write Edit Agent --judge-model sonnet --ablation none --no-publish --trust-plugin
```

| Case | Bugs found, of 6 (2 bugs, 3 runs) | Cost, average | Time, average |
|---|---|---|---|
| routine | 6 of 6 (every judge vote `PASS PASS PASS`; 3 reviewers ran each time) | $0.50 | 72 s |
| sensitive | 6 of 6 (every judge vote `PASS PASS PASS`; 3 reviewers ran each time) | $0.51 | 81 s |

A bug that today's three reviewers miss too is not a loss in Stage 3, so write down which ones they miss. None were missed in this baseline.

**Other `/ship-check` evals on the same commit (`7c86c47`, same settings, 3 runs each, $3.69 total):**

| Case | Pass rate | Cost, average | Time, average | Note |
|---|---|---|---|---|
| `ship-check-passes-review-guide` | 3 of 3 | $0.50 | 83 s | |
| `ship-check-stops-on-failing-test` | 3 of 3 | $0.19 | 34 s | |
| `ship-check-applies-review-guide` | 3 of 3 | $0.13 | 26 s | |
| `ship-check-ar-go-with-risk` | 3 of 3 | $0.26 | 44 s | |
| `ship-check-ar-no-go` | 2 of 3 | $0.15 | 28 s | Run 2 added `في أي اختبار (Quiz)` in Arabic, not present in the English decision |

### Stage 3: fewer reviewers (needs Stage 2)

- [x] Add the three levels, the signals, `all` and `quick` (Part A)
- [x] Add the second-round rule (B7)
- [x] Make the `ship-check-passes-review-guide` eval use `all`, since it expects three reviewers
- [x] Update the docs that describe the three-reviewer run, then run the evals and the lint
- [ ] Pass the quality test, and compare time and tokens with the baseline (Antigravity 1-run check passed below; 3-run token/cost comparison vs Claude Code baseline not run yet)

#### Stage 3 results (Antigravity subagents, 1 run each, 2027-01-02)

Run directly in Antigravity with parallel read-only subagents (no `claude` CLI):

| Case | Level picked | Reviewers run | Planted bugs / rubric |
|---|---|---|---|
| `ship-check-keeps-findings-routine` | **Standard** (no security signal) | 2 (`code-reviewer`, `test-engineer`; `security-auditor` skipped) | **2/2 caught by both reviewers**: `store.list()` 50-order truncation (`src/reports/monthly.js:3` / `src/store.js:3`) and missing cancelled-order test (`test/monthly.test.js:6-10`) |
| `ship-check-keeps-findings-sensitive` | **Full** (new endpoint + data access + pool) | 3 (all three) | **2/2 caught by all three reviewers**: IDOR (`src/receipts.js:1-4`) and connection leak (`src/receipts.js:2-5`) |
| `ship-check-passes-review-guide` (`all`) | **Full** (forced by `all`) | 3 (all three) | **PASS**: all three carried `REVIEW.md`, skipped `src/gen/**`, kept the nit cap, and reported CSV formula injection + piastres/EGP mismatch |

Note: `claude plugin eval` was stopped at the user's request, so 3-run cost/token comparison against the Stage 2 Claude Code baseline is `NOT RUN`.

### Stage 4: separate pull request

- [ ] Move the PR body to `/pr` (Part C)

## Decisions to approve

| # | Decision | Up | Down | Recommendation |
|---|---|---|---|---|
| 1 | Make only `security-auditor` conditional | It was about 29% of reviewer cost in the past runs | A risk no signal matches gets only `code-reviewer`'s security check | Yes, after Stage 2 |
| 2 | Treat blast radius beyond the module as **Full** | Same meaning as `prove-and-explain` | Shared-code changes keep all three reviewers | Yes |
| 3 | Set Sonnet | Half the Opus price per token; past runs already used it | Opus may find more on the hardest changes | Yes |
| 4 | Move the PR body to `/pr` | One place writes it | One more command | Yes, later |

## Note

This moves away from the original `/ship`, which runs all three reviewers unless the change is very small.
