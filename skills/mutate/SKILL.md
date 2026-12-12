---
name: mutate
description: Run mutation testing on the changed files and report the kill rate, killed and surviving mutants, and the HTML and JSON reports. Add "full" for the whole project, or "setup" to add Stryker to a project that has none.
disable-model-invocation: true
---

Invoke the agent-skills:mutation-testing skill.

`$ARGUMENTS` selects the mode:

- **`/mutate`**: mutate the source files changed since `origin/main` (or the base the user names) and gate the score.
- **`/mutate full`**: mutate the whole project and gate the score. This can take a long time on a large repo; say so before starting.
- **`/mutate setup`**: add Stryker, the gate script, the `check:mutation` scripts and the CI steps to a project that has none (the skill's step 1), then do a first run on the changed files.

Before running:

1. If the project is not JS/TS, stop and say this command covers StrykerJS only.
2. If there is no `stryker.config.*` or no `check:mutation` script and the mode is not `setup`, ask whether to set it up first instead of improvising a one-off command.

Run `npm run check:mutation` (or `npm run check:mutation:full`), then report:

- The score and its band: below 85% fails, 85% up to 90% passes below target, 90% and above passes
- The surviving and no-coverage mutants (file:line, mutator, replacement), each with the test you would add to kill it
- The paths of `reports/mutation/gate.html`, `mutation.html`, `mutation.json` and `summary.md`
- `NOT RUN` with the reason when no source files changed

Don't write the killing tests unless the user asks; that is a `/build` or `/test` cycle. Never lower the threshold or add a `Stryker disable` comment to make the gate pass.
