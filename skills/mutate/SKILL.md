---
name: mutate
description: Run mutation testing on the changed lines and report the kill rate, killed and surviving mutants, and the HTML and JSON reports. Add "files" for every line of the changed files, "full" for the whole project, or "setup" to add Stryker to a project that has none.
disable-model-invocation: true
---

Invoke the agent-skills:mutation-testing skill.

`$ARGUMENTS` selects the mode:

- **`/mutate`**: mutate only the lines changed since `origin/main` (or the base the user names), committed or not, and gate the score.
- **`/mutate files`**: mutate every line of each changed file and gate the score. This can take hours when the files are large; say so before starting.
- **`/mutate full`**: mutate the whole project and gate the score. This can take a long time on a large repo; say so before starting.
- **`/mutate setup`**: add Stryker, the gate script, the `check:mutation` scripts and the CI steps to a project that has none (the skill's step 1), then do a first run on the changed lines.

Before running:

1. If the project is not JS/TS, stop and say this command covers StrykerJS only.
2. If there is no `stryker.config.*` or no `check:mutation` script and the mode is not `setup`, ask whether to set it up first instead of improvising a one-off command.

Run `npm run check:mutation` (`check:mutation:files` or `check:mutation:full` for the other modes). If the project has no `check:mutation:files` script, its gate copy is probably older than the two modes: offer to update both from the skill. Then report:

- The mode, the score and its band: below 85% fails, 85% up to 90% passes below target, 90% and above passes
- The surviving and no-coverage mutants (file:line, mutator, replacement), each with the test you would add to kill it
- The paths of `reports/mutation/gate.html`, `mutation.html`, `mutation.json` and `summary.md`
- `NOT RUN` with the reason when no source changed, or the changed lines hold nothing to mutate

Don't write the killing tests unless the user asks; that is a `/build` or `/test` cycle. Never lower the threshold or add a `Stryker disable` comment to make the gate pass.
