# checklist hook

An optional Claude Code hook that notices when a commit leaves the plan behind. The skills tell the agent to tick each box when its check passes and to run a gate before the commit; this hook covers the case where it forgot.

It runs `checklist-gate.mjs --hook` after every `git commit` and looks at the plans and specs in `.engineering/plans/` and `docs/specs/`. The agent gets a message when:

- the commit changed code but ticked nothing, and the plan this branch works on still has open boxes
- the commit changed code while a plan or spec has ticks that aren't committed, or the branch's only plan was never committed
- a task is ticked while a box under it is open, or a box was dropped or reworded together with code
- it is the branch's first code commit and a plan already on the main branch has open boxes (said once, because the hook can't know which plan the branch is for)

It never blocks or undoes a commit. After that first reminder it stays quiet on a branch that didn't touch a plan. On the main branch it speaks only about plans changed since the last push. It can't tell whether a ticked box is true; the review checks that.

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

The gate that no agent can skip is the one in CI. It checks every plan and spec the pull request changed, in every commit: a task ticked over an open box fails, and so does a box dropped or reworded together with code, or an unfinished plan deleted that way.

```yaml
- uses: actions/checkout@v6
  with:
    fetch-depth: 0   # the gate needs the history; without it, it stops with an error
- run: node scripts/checklist-gate.mjs --changed "origin/${{ github.base_ref }}"
```

Open boxes pass, because the script can't know which tasks a pull request was meant to finish. When each plan is finished in one pull request, add a step that runs it on the plan and the spec without `--progress`: then every box must be ticked.

## Test

```bash
node --test scripts/checklist-gate-test.js
```
