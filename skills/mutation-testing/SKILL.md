---
name: mutation-testing
description: Measures whether tests actually catch bugs by running StrykerJS mutation testing on the changed lines or whole changed files of a JS/TS project, exporting HTML and JSON reports, and gating on the kill rate (fail below 85%, target 90%). Use when checking test quality or assertion strength, when coverage is high but bugs still slip through and you want to know why, when a task's tests are green and need proof they would fail on a wrong implementation, when wiring a mutation score into `npm run check` or CI, or when asked which mutants survived.
---

# Mutation Testing

## Overview

Coverage says a line ran. Mutation testing says a test would fail if that line were wrong. Stryker makes small bugs (mutants) in the source, such as flipping `>` to `>=`, dropping a negation, or emptying a function body, and reruns the tests. A test that fails "kills" the mutant. One that stays green lets it "survive", which means no test checks that behavior.

This skill runs Stryker on the code a change touched (the changed lines by default, every line of the changed files on request), always exports an HTML report for people and a JSON report for tools, and gates on the score:

| Mutation score | Result |
|---|---|
| below 85% | **FAIL**: the check exits 1 |
| 85% up to 90% | **PASS (below target)**: survivors are listed to fix when cheap |
| 90% and above | **PASS** |

Score = (killed + timeout) / (killed + timeout + survived + no coverage). Compile and runtime errors and ignored mutants do not count. Every run lists what was killed (and by which test) and what survived, whatever the score.

## When to Use

- A task's tests are green and you want evidence they would catch a wrong implementation (the end of `/build`, before the commit)
- Wiring a mutation check into `npm run check:task` or CI
- Coverage is high but bugs keep escaping
- Reviewing which behaviors in a change no test pins down

**When NOT to use:**

- Non-JS/TS code. This skill's commands are StrykerJS only.
- After every RED-GREEN cycle. Mutation testing is a check on a finished task, not on every edit. Run it once per task.
- Changes with no source code (docs, config, test-only changes). The gate reports `NOT RUN` for these.
- A single "would this test catch it?" question during review. Invert one condition by hand instead (see `code-review-and-quality`).

## Process

### 1. Set up Stryker once per project

`/mutate setup` runs this step.

```bash
npm init stryker@latest            # installs @stryker-mutator/core and writes stryker.config.mjs
npm i -D @stryker-mutator/vitest-runner   # or @stryker-mutator/jest-runner
```

Then make the config match this (keep the project's own `mutate` globs if it has them):

```js
// stryker.config.mjs
export default {
  testRunner: 'vitest',                       // or 'jest'
  reporters: ['html', 'json', 'clear-text', 'progress'],
  htmlReporter: { fileName: 'reports/mutation/mutation.html' },
  jsonReporter: { fileName: 'reports/mutation/mutation.json' },
  thresholds: { high: 90, low: 85, break: null },
  incremental: true,
  incrementalFile: 'reports/mutation/stryker-incremental.json',
};
```

Why each part matters:

- **Both reporters are listed explicitly.** Stryker writes no JSON by default, and its default HTML path is outside `reports/mutation/`.
- **`break: null`** keeps Stryker from exiting early on a low score. The gate script below enforces the score instead, so the reports are always written before the check fails, and a non-zero Stryker exit then always means a real failure (a broken config or a failing baseline suite), never a low score.
- **`high`/`low` set to 90/85** color the HTML report with the same bands as the gate.
- **Incremental mode** reuses earlier results for mutants whose code and tests did not change, which keeps repeat runs on a branch fast. Commit the incremental file or cache it in CI.
- **`mutate` names only code with behavior.** Leave data files (i18n dictionaries, fixtures, generated clients) and files the unit suite cannot reach (components tested only end to end) out of `mutate`, and record why in `CONSTRAINTS.md`. A dictionary with thousands of string mutants all killed by one snapshot test lifts the score without proving anything. Decide this once at setup, never in the diff that makes the gate pass.

Copy [scripts/mutation-gate.mjs](scripts/mutation-gate.mjs) into the project's `scripts/` directory and add:

```json
{
  "scripts": {
    "check:mutation": "node scripts/mutation-gate.mjs changed --base origin/main --summary reports/mutation/summary.md --html reports/mutation/gate.html",
    "check:mutation:files": "node scripts/mutation-gate.mjs changed --scope files --base origin/main --summary reports/mutation/summary.md --html reports/mutation/gate.html",
    "check:mutation:full": "stryker run --force && node scripts/mutation-gate.mjs report reports/mutation/mutation.json --summary reports/mutation/summary.md --html reports/mutation/gate.html",
    "check:task": "npm run check:fast && vitest run --coverage && npm run check:mutation"
  }
}
```

Merge `check:mutation` into the project's existing `check:task` rather than replacing it. `constraint-driven-development` owns the `check:fast` / `check:task` / `check:full` layout, and `CONSTRAINTS.md` should record the mutation row (tool, command, 85% floor, reason) like any other constraint.

Add `reports/mutation/*.html` and `reports/mutation/summary.md` to `.gitignore`. They are build output; CI uploads them as artifacts.

### 2. Run it on the change

Pick the scope:

| Mode | Command | Mutates and grades | Use it |
|---|---|---|---|
| Edits (default) | `npm run check:mutation` | Only the lines changed since `origin/main` | Every task and PR |
| Task edits only | `npm run check:mutation -- --base HEAD` | Only the uncommitted lines | Before a task's commit on a branch with earlier tasks |
| Whole files | `npm run check:mutation:files` | Every line of each changed file | By hand: a change rewrote most of a file, or you are paying down its old survivors |

Cost follows the number of mutants, so whole files are not a safe default: on one real branch the changed lines held 259 mutants and took about 4 minutes, while the whole changed files held 5,483 and Stryker estimated over 2 hours. In whole-file mode, say so before starting on large files.

Both modes count uncommitted edits and new files, and skip tests, specs, `__tests__`, `.d.ts` and config files, and any file the config's `mutate` patterns leave out. The gate reads `mutate` from `stryker.config.{mjs,js,json,cjs}`; pass `--config <file>` for another name. Stryker's incremental report also remembers mutants from earlier runs; the gate drops any outside the chosen scope, so the score is for this change only. `mutation.html` still shows them.

**The limit of edits mode:** Stryker mutates only code that sits entirely on changed lines. A one-line edit inside a longer condition or block does not re-test the whole construct. When that construct is what the change is about, run the whole-file mode.

A gate copied into a project before these modes existed rejects `--scope`, ignores uncommitted edits, and reports `NOT RUN` for `--base HEAD`. Copy [scripts/mutation-gate.mjs](scripts/mutation-gate.mjs) again.

Run it once when the task's tests are green, before the commit. The gate prints:

```
## Mutation score: 82.35% — FAIL
Gate: fail below 85%, target 90%. 17 valid mutants: 14 killed, 0 timeout, 2 survived, 1 no coverage.
Run: commit 3f2a91c, changed lines against origin/main, 2026-05-04 10:12 UTC.
### By file, worst first
| File | Score | Caught | Survived | No coverage | Errors |
| `src/cart.ts` | 82.4% | 14 | 2 | 1 | 0 |
### Survived (2): a test runs this code, but no assertion notices the change
- `src/cart.ts:42` EqualityOperator → `total >= limit` — covered by 3 tests
### No coverage (1): no test runs this code
- `src/cart.ts`: 1 mutant on lines 57
### Caught: 14
```

Survivors come first because they are the cheap fixes: a test already runs the line and only needs an assertion. Runtime and compile errors are listed but not counted, as Stryker does. When one file holds more than half the mutants, the summary says so and gives the score without it; read that line before trusting the total.

Reports land in `reports/mutation/`:

- `gate.html`: one page from the gate. The score in a coloured block (green at 90% and above, orange from 85% up to 90%, red below 85%) and a bar against both lines, then each file, worst first. It opens on the uncaught mutants: each one is a before/after diff of its line with the changed part marked, plus how many tests ran it, with two lines of context around it. Caught mutants fold under their line with the test that killed them. Filters show all lines or only the caught ones, and each file links to its page in `mutation.html` (`--full-report` sets that path).
- `mutation.html`: Stryker's full interactive report, for digging into one mutant.
- `mutation.json`: the mutation-testing-elements schema, for tools and dashboards.
- `summary.md`: the list above, ready for a PR body or CI step summary. It caps survivors at 200 and groups uncovered mutants by line range, so it stays readable on a full run.

The gate rewrites these files on every run. To keep a run as evidence for a PR, copy the folder to `.engineering/artifacts/<pr-or-issue>/` (see `references/shared/knowledge-map.md`) instead of renaming files inside `reports/mutation/`.

### 3. Act on survivors

Each survivor is a behavior no test checks. For each one, decide:

- **Missing test**: write a test that fails on the mutant and passes on the real code (a RED-GREEN cycle per `test-driven-development`), then rerun. This is the common case.
- **Equivalent mutant**: the mutation does not change behavior (for example, an unreachable branch). Make the code simpler so the mutant disappears, or, if it cannot be removed, add a `// Stryker disable next-line <mutator>: <reason>` comment. Every disable needs a reason; reviewers check it (see `constraint-driven-development`, "Guard the bar itself").
- **Dead code**: delete it.

Below 85%, fix survivors until the gate passes. Between 85% and 90%, fix the cheap ones and list the rest in the PR. Never lower `--break`, never widen `mutate` excludes, and never add disables without a reason to get a pass.

### 4. Run the full project on a schedule

`npm run check:mutation:full` mutates everything (`--force` ignores the incremental cache) and gives the project-wide score. Run it nightly or weekly in CI, not per PR, and upload `reports/mutation/` as an artifact.

A suite that was never mutated often starts below 85% project-wide. Then record today's score as the floor with `constraint-driven-development`'s ratchet and pass it as `--break <floor>` in `check:mutation:full`, so the nightly run fails only on a drop. Raise the floor as it climbs to 85%. The per-change gate stays at 85% from day one: new code meets the bar even while old code catches up.

### 5. Wire it into CI

```yaml
- run: npm run check:mutation          # on pull requests; needs fetch-depth: 0 for the base ref
- uses: actions/upload-artifact@v4
  if: always()                          # upload the reports when the gate fails too
  with: { name: mutation-report, path: reports/mutation/ }
- run: cat reports/mutation/summary.md >> "$GITHUB_STEP_SUMMARY"
  if: always()
```

The pipeline structure itself belongs to `ci-cd-and-automation`.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "Coverage is 95%, mutation testing is redundant" | Coverage counts executed lines. A test with no assertions gets full coverage and kills nothing. |
| "Mutation testing is too slow" | On the whole repo or on whole large files, yes. On the changed lines it takes minutes, and incremental mode reuses results on reruns. That is why the default is scoped to edits. |
| "This survivor is equivalent, I'll disable it" | Most suspected equivalents are missing assertions. Try writing the killing test first; disable only with a written reason. |
| "84% is close enough, lower the break to 80" | The threshold is the contract. Lowering it to pass is what `constraint-driven-development`'s guard exists to catch. |
| "I'll run it at the end of the feature" | Survivors are cheapest to fix while the task's context is loaded. Run it once per task. |

## Red Flags

- `--break` lowered, `thresholds` edited, or files added to `mutate` excludes in the same diff that makes the gate pass
- New `Stryker disable` comments without a reason after the colon
- Running Stryker after each RED-GREEN cycle instead of once per task
- A full-repo `stryker run`, or the whole-file mode, in `check:task` or the per-PR pipeline (it gets switched off)
- `NOT RUN` on a task that did change source: the gate copy is old, or the change is outside `mutate`
- Reports not uploaded when the gate fails, so the survivors can't be seen
- Treating a `NOT RUN` (no changed source) as a measured pass in the PR body

## Verification

- [ ] `stryker.config.mjs` lists the `html` and `json` reporters with paths under `reports/mutation/`, and `break` is `null`
- [ ] `npm run check:mutation` writes `gate.html`, `mutation.html`, `mutation.json` and `summary.md`, and they list killed and survived mutants
- [ ] No single file the score does not care about (a dictionary, generated code) holds most of the mutants; if the summary's dominance line appears, the file was either judged worth measuring or moved out of `mutate` at setup
- [ ] The gate is proven both ways: a known-weak test (delete one assertion) drops the score and exits 1 with the reports still written; restoring it exits 0
- [ ] Every survivor in the final run is either killed, removed, or explained (equivalent with a reasoned disable, or listed in the PR)
- [ ] `CONSTRAINTS.md` records the mutation floor and command, if the project uses one
- [ ] The full run is scheduled in CI with its reports uploaded
