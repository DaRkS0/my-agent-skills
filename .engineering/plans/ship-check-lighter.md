# Plan (draft): a lighter `/ship-check`

**Status:** suggestions to discuss. No skill has been changed.

## Goal

`/ship-check` should take less time and fewer tokens, without missing serious problems. `prove-and-explain` stays as it is.

## Part A: pick reviewers by blast radius and risk

### A1. The main session looks first (no reviewers yet)

It reads the list of changed files and the diff, then answers:

1. **Blast radius:** does only the changed module use this, or other code, users or data too?
2. **Undo:** is reverting the commit enough (two-way door), or not (one-way door)?
3. **Sensitive area:** auth, payments, data, config, dependencies, or anything `REVIEW.md` calls critical?

These are the words `prove-and-explain` already uses (Merge Danger and risk level), so we add no new system.

### A2. The level decides what starts and what is only suggested

| Level | When | Starts by itself | Suggested (you decide) |
|---|---|---|---|
| Tiny | Docs, comments, formatting | none | none |
| Low | Small, inside one module, easy to undo, nothing sensitive | none | `code-reviewer` |
| Normal | Feature or fix inside one module | `code-reviewer` | `test-engineer` |
| Wide | Other modules depend on it | `code-reviewer`, `test-engineer` | `security-auditor` |
| Critical | Sensitive area or one-way door | all three | none |

### A3. Signals that add a reviewer

| Signal in the diff | Adds |
|---|---|
| New input from users or an external service, new endpoint, file upload | `security-auditor` |
| New or updated dependency | `security-auditor` |
| Behavior changed but no test changed | `test-engineer` |
| Tests deleted, skipped or weakened | `test-engineer` |
| UI markup or styles | suggest `accessibility-auditor` |
| Images, bundle, data loading on a page | suggest `web-performance-auditor` |

### A4. Examples

| Change | Level | Runs | Suggested |
|---|---|---|---|
| Fix a typo in the README | Tiny | none | none |
| Fix an off-by-one in one helper, with a test | Low | none | code |
| New filter on the orders page | Normal | code | test, accessibility |
| Change a shared date formatter used in 14 files | Wide | code, test | security |
| Change the login session timeout (2 lines) | Critical | all three | none |
| Database migration that drops a column | Critical | all three | none |

### A5. What you see before anything starts

```
Level: Normal (orders module only, revert is enough, nothing sensitive)
Starting: code-reviewer
Suggested: test-engineer (new filter has no test for an empty result)
Reply "add test", "all", or nothing to continue.
```

### A6. Safety rules

- When unsure between two levels, take the higher one.
- A small diff never lowers a Critical change.
- You can force it: `/ship-check all` or `/ship-check quick`. `quick` never removes a reviewer from a Critical change.
- The secret scan and the project's checks always run, even with no reviewers.
- The decision says which reviewers did **not** run.

## Part B: do not repeat work

Today each reviewer can explore the repo and run checks on its own, and the decision includes all three full reports.

### B1. Cheap checks first, stop early

```
lint  -> FAIL (2 errors in src/orders/filter.ts)
Ship Decision: NO-GO. No reviewers were started. Fix lint and run again.
```

Up: no reviewer cost on broken code. Down: you learn about review findings one round later.

### B2. Run checks once and hand over a "review pack"

Every reviewer gets the same short package:

```
Commit: 9d13c70 (clean tree)
Changed: 4 files, +120 -18
Goal: export orders to CSV
Checks: tests 212 passed | lint PASS | build PASS
Do not run these again. Read other files only to confirm a finding.
```

Up: much less repeated reading and running. Down: a reviewer may explore less and miss a link to distant code.

### B3. Reuse results from earlier steps

If `/test` or `/build` already ran the tests on this commit with a clean tree, do not run them again. `/pr` already works this way.

```
tests: reused from /build on 9d13c70
```

### B4. Give each reviewer only its part

| Reviewer | Gets |
|---|---|
| code | full diff |
| security | endpoints, auth, config, dependency files |
| test | changed source and its tests |

Down: a security problem in a file we did not pick can be missed. `code-reviewer` still sees everything.

### B5. Short findings only

```
Required | src/orders/export.ts:41 | CSV cells starting with "=" run as formulas | prefix with '
```

One line per finding, no praise section, no summary of the change. The personas' normal templates ask for more, so `/ship-check` has to say this in its prompt.

### B6. Short decision, details on request

```
Ship Decision: NO-GO
Blockers: 1 (export.ts:41, formula injection)
Recommended: 2
Not run: web-performance-auditor
Rollback: revert the commit
Full reports: say "show reports"
```

### B7. After a fix, review only the fix

Today, fix one blocker and run again, and everything repeats. Instead: run only the reviewer that found it, on the new commits.

```
Round 2: security-auditor only, on 9d13c70..a41be02
```

Down: a fix that breaks something elsewhere is caught only by the tests. For Critical changes, run all reviewers again.

### B8. Cheaper model for simple reviewers (optional)

Run `test-engineer` on a smaller model. Down: weaker findings, and it depends on the tool you use.

### My recommendation

| Idea | Take it? |
|---|---|
| B1 stop early, B2 review pack, B3 reuse, B5 short findings, B6 short decision, B7 review only the fix | yes |
| B4 split files per reviewer | later, after measuring |
| B8 cheaper model | no for now |

## Part C: PR body

`/ship-check` ends at the decision, and `/pr` writes the body (it loads `prove-and-explain` only when needed).

Up: lighter. Down: one more command.

## Open choices

| # | Question | My recommendation |
|---|---|---|
| 1 | Should suggested reviewers wait for your answer? | Yes when you typed `/ship-check`. Inside `/feature`, do not wait: skip them and list them |
| 2 | Which Part B ideas? | B1, B2, B3, B5, B6, B7 |
| 3 | Move the PR body to `/pr`? | Yes |
| 4 | Show the level before starting? | Yes, it is one short message |

## Tasks (after you decide)

- [ ] Note time and tokens of one current `/ship-check` run, to compare later
- [ ] Add the level and reviewer selection to `skills/ship-check/SKILL.md` (Part A)
- [ ] Add the chosen Part B rules to the same file
- [ ] Move the PR body step and update `skills/feature/SKILL.md`
- [ ] Update the `/ship-check` eval cases and the docs that describe it
- [ ] Run the evals and the lint, then compare time and tokens on the same branch

## Note

This moves away from the original `/ship`, which runs all three reviewers unless the change is very small.
