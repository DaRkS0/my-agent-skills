# checklist hook

An optional Claude Code hook that notices when a commit leaves the plan behind. The skills tell the agent to tick each box when its check passes and to run a gate before the commit; this hook covers the case where it forgot.

It runs `checklist-gate.mjs --hook` after every `git commit` and looks only at the plans and specs this branch changed (`.engineering/plans/`, `docs/specs/`). The agent gets a message when:

- the commit changed code but ticked nothing, and the branch's plan still has open boxes
- a task is ticked while a box under it is open

It never blocks or undoes a commit, and it stays quiet on a branch that didn't touch a plan. It can't tell whether a ticked box is true; the review checks that.

## Setup

1. Copy [`checklist-gate.mjs`](../skills/planning-and-task-breakdown/scripts/checklist-gate.mjs) into the project (for example `scripts/checklist-gate.mjs`). It needs Node and git.
2. Register it in `.claude/settings.json`:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Bash",
        "hooks": [{ "type": "command", "command": "node \"${CLAUDE_PROJECT_DIR}/scripts/checklist-gate.mjs\" --hook" }]
      }
    ]
  }
}
```

## In CI

The gate that no agent can skip is the one in CI. This step fails a pull request when a plan it changed has a task ticked over an open box:

```bash
git diff --name-only --diff-filter=d origin/main...HEAD -- .engineering/plans |
  while read -r plan; do node scripts/checklist-gate.mjs "$plan" --progress || exit 1; done
```

Drop `--progress` when each plan is finished in one pull request: then every box must be ticked.

## Test

```bash
node --test scripts/checklist-gate-test.js
```
