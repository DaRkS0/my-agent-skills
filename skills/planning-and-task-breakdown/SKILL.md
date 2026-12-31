---
name: planning-and-task-breakdown
description: Breaks work into ordered tasks. Use when you have a spec or clear requirements and need to break work into implementable tasks. Use when a task feels too large to start, when you need to estimate scope, or when parallel work is possible.
---

# Planning and Task Breakdown

## Overview

Decompose work into small, verifiable tasks with explicit acceptance criteria. Good task breakdown is the difference between an agent that completes work reliably and one that produces a tangled mess. Every task should be small enough to implement, test, and verify in a single focused session.

## When to Use

- You have a spec and need to break it into implementable units
- A task feels too large or vague to start
- Work needs to be parallelized across multiple agents or sessions
- You need to communicate scope to a human
- The implementation order isn't obvious

**When NOT to use:** Single-file changes with obvious scope, or when the spec already contains well-defined tasks.

## The Planning Process

### Step 1: Enter Plan Mode

Before writing any code, operate in read-only mode:

- Read the spec and relevant codebase sections
- If `.engineering/ARCHITECTURE.md` (the repo map) exists, read the parts for the areas this work touches first, and carry their conventions and pitfalls into the tasks. Where the map and the code disagree, the code wins: say so
- Identify existing patterns and conventions
- Map dependencies between components
- Note risks and unknowns

**Do NOT write code during planning.** The output is a plan file at `.engineering/plans/<feature>.md` with its task list recorded in the task list target (see Output Files), not implementation.

### Step 2: Identify the Dependency Graph

Map what depends on what:

```
Database schema
    │
    ├── API models/types
    │       │
    │       ├── API endpoints
    │       │       │
    │       │       └── Frontend API client
    │       │               │
    │       │               └── UI components
    │       │
    │       └── Validation logic
    │
    └── Seed data / migrations
```

Implementation order follows the dependency graph bottom-up: build foundations first.

### Step 3: Slice Vertically

Instead of building all the database, then all the API, then all the UI — build one complete feature path at a time:

**Bad (horizontal slicing):**
```
Task 1: Build entire database schema
Task 2: Build all API endpoints
Task 3: Build all UI components
Task 4: Connect everything
```

**Good (vertical slicing):**
```
Task 1: User can create an account (schema + API + UI for registration)
Task 2: User can log in (auth schema + API + UI for login)
Task 3: User can create a task (task schema + API + UI for creation)
Task 4: User can view task list (query + API + UI for list view)
```

Each vertical slice delivers working, testable functionality.

### Step 4: Write Tasks

Each task follows this structure, whether it lands in the markdown task list or as an item in an external tracker (see Output Files):

```markdown
## Task [N]: [Short descriptive title]

**Description:** One paragraph explaining what this task accomplishes.

**Acceptance criteria:**
- [ ] [Specific, testable condition, with the spec criterion it proves, e.g. (AC-2)]
- [ ] [Specific, testable condition]

**Verification:**
- [ ] Tests pass: [the repository's focused-test command]
- [ ] Build succeeds: [the repository's build command]
- [ ] Manual check: [description of what to verify]

**Dependencies:** [Task numbers this depends on, or "None"]

**Skills:** [specialist skills this task needs, e.g. `frontend-ui-engineering`, `api-and-interface-design`, or "None"]

**Files likely touched:**
- `src/path/to/file.ts`
- `tests/path/to/test.ts`

**Estimated scope:** [Small: 1-2 files | Medium: 3-5 files | Large: 5+ files]
```

**Fill the Skills line for every task.** Whoever builds the task loads exactly what it names, so a skill left off here is easily missed. Take each layer the task touches (UI, API, sign-in or user input, database, mobile) through the Skill Discovery tree in `using-agent-skills` and list every match; a vertical slice often needs several. Leave out `incremental-implementation` and `test-driven-development`, which every task uses.

**Check risky orderings before building them.** When the work changes how locks, expiry, retries or queues work, or lets concurrent requests write the same record or spend the same balance or quota, plan a parallel test against the real code. When there are too many orderings to test by hand, also add a first task that checks the rule with `quint`, and make the tasks that build it depend on that one. Its acceptance criterion is the rule in one plain sentence, such as "two requests never spend the same last tokens". If the check finds a bad ordering, stop and change the plan with the user before building.

### Step 5: Order and Checkpoint

Arrange tasks so that:

1. Dependencies are satisfied (build foundation first)
2. Each task leaves the system in a working state
3. Verification checkpoints occur after every 2-3 tasks
4. High-risk tasks are early (fail fast)

Add explicit checkpoints to the task list target:

```markdown
## Checkpoint: After Tasks 1-3
- [ ] All tests pass
- [ ] Application builds without errors
- [ ] Core user flow works end-to-end
- [ ] Review with human before proceeding (under `/build auto`, approving the plan covers this line)
```

### Step 6: Keep the Boxes True

The boxes are the record of what is proven, so the next session, the reviewer and the user can trust them. This applies to whoever builds from the plan:

1. **Tick a box right after its own check passes** on the current code, not from memory at the end. Tick the sub-boxes (acceptance criteria, verification) first and the task's own box in the Task List last.
2. **Leave a box open when its check failed or could not run,** and say why at the end of the line: `- [ ] Works on a real iPhone (open: no device here)`. The task's own box then stays open too (it needs no note of its own), and you report it.
3. **Checkpoint boxes** are ticked when that checkpoint's checks pass. "Review with human" is ticked only after a person approved. Under `/build auto` the approved plan counts: tick it and end the line with `(plan approval)`. The gate accepts these two notes; any other added text counts as rewording.
4. **Spec success criteria** are ticked in `docs/specs/<feature>.md` when the last task that covers them passes.
5. **Never delete, reword or tick a box to get past the gate.** When the scope really changes, ask the user, then commit the plan or spec change on its own, with no code in it, before the work continues. The gate lists such a commit as a note for the reviewer and fails a box dropped together with other changes.
6. **Untick a box** when a later change breaks what it claimed.
7. **Commit the ticks with the work they describe,** in the same commit.
8. **Plans started before this rule** can have ticked tasks over open sub-boxes. The gate notes them and carries on with the task you are on. Don't tick them from memory: offer the user a catch-up, check each one against the code, and commit those ticks on their own. For tasks built on the current branch the catch-up has to happen before the pull request, because the whole-branch check fails on them.

Run the gate before each task's commit. Resolve [scripts/checklist-gate.mjs](scripts/checklist-gate.mjs) relative to this skill's directory:

```bash
node "<absolute-skill-directory>/scripts/checklist-gate.mjs" .engineering/plans/<feature>.md --task 3
```

| Use | Arguments |
|---|---|
| Before a task's commit | `<plan> --task <n>` |
| The same, when a check can't run here | `<plan> --task <n> --progress`: a box may stay open, but only with its `(open: why)` |
| At a checkpoint | `<plan> --section "<checkpoint heading>"`, with `--progress` as above |
| Review or PR, first | `--changed origin/<base>`: every commit of the branch, in every plan and spec it changed. Open boxes pass here |
| Review or PR, then | `<plan> <spec>` when the plan is finished, otherwise `<plan> --task <n>` for each task it covers |
| CI | `--changed origin/<base>` |

The other modes compare with the last commit only, so a box dropped in an earlier commit shows up only with `--changed` (or `--base <ref>` for a file kept elsewhere). Fetch the base first; without a remote, name the local base branch.

It exits `1` on an open box, on a ticked task with an open sub-box, and on a box that was removed or reworded. It exits `2` when it found nothing to check, which is neither a pass nor a failure: an older spec with plain criteria, or tasks not written as `Task <n>: …`. Then check those criteria by hand, say so in the report, and offer to turn them into checkboxes in a commit of their own. It exits `3` when it could not run: wrong arguments, or the base branch or its history is missing. Fix that and run it again; never go on without it. It cannot tell whether a ticked box is true: that rests on rule 1 and on the review. Without Node, list the open boxes with `grep -nE '^ *[-*] \[ \]' <plan>`. To have the host remind the agent after every commit, see `hooks/CHECKLIST.md` in the agent-skills repository.

**External tracker:** the same rules apply to the boxes in the item's body. Read the body again just before you edit it, change only the boxes, and pipe it through the gate (`gh issue view <n> --json body -q .body | node …/checklist-gate.mjs -`). Close an item only when all its boxes are ticked. This covers items the plan's Task List names; for any other issue, ask before you edit it.

## Task Sizing Guidelines

| Size | Files | Scope | Example |
|------|-------|-------|---------|
| **XS** | 1 | Single function or config change | Add a validation rule |
| **S** | 1-2 | One component or endpoint | Add a new API endpoint |
| **M** | 3-5 | One feature slice | User registration flow |
| **L** | 5-8 | Multi-component feature | Search with filtering and pagination |
| **XL** | 8+ | **Too large — break it down further** | — |

If a task is L or larger, it should be broken into smaller tasks. An agent performs best on S and M tasks.

**When to break a task down further:**
- It would take more than one focused session (roughly 2+ hours of agent work)
- You cannot describe the acceptance criteria in 3 or fewer bullet points
- It touches two or more independent subsystems (e.g., auth and billing)
- You find yourself writing "and" in the task title (a sign it is two tasks)

## Output Files

One file per feature: `.engineering/plans/<feature>.md`, using the spec's feature slug (see the [knowledge map](references/shared/knowledge-map.md)). It holds the plan (design decisions, risks, open questions) and, under `## Task List`, the task checklist. Never split them into two files.

If a plan exists at a legacy location listed in the knowledge map, read it and offer the reorganization the map gives for it (a legacy plan with a separate todo file gets the map's join, not a plain move) before writing a new one.

**Never overwrite an incomplete plan.** Before writing `.engineering/plans/<feature>.md`, check whether it already exists and still contains unchecked tasks:

- Same work being replanned (the user asked to revise or extend this plan) → update the file in place.
- Different work under the same slug → **stop and ask.** The unchecked tasks may be mid-build in another session. Do not delete, overwrite, or rename the file on your own; present the conflict and let the user decide (finish the old plan first, explicitly discard it, or pick a new slug).

The same rule applies to an external task list target: never bulk-close or delete another plan's open tracker items to make room for new ones.

### Task List Target

The task list target is where tasks and checkpoints are recorded. It is defined once, here; every other reference in this skill defers to it.

- **Default: the `## Task List` checklist inside `.engineering/plans/<feature>.md`.** This is the convention the `/build` command and other downstream tooling expect. Use it unless the project says otherwise.
- **External tracker:** if the project's agent rules (`CLAUDE.md`, `AGENTS.md`, etc.) or the user designate an issue tracker (e.g. GitHub Issues, Jira, Linear, `bd`/beads), create one tracker item per task instead of checklist entries. Map the Step 4 structure onto the tracker's fields: acceptance criteria, verification steps and the Skills line in the item body, dependencies via the tracker's linking mechanism (`bd dep add`, "blocked by", etc.). Record Step 5 checkpoints as tracker items too, or as a checklist in the plan file if the tracker has no natural equivalent. When an item asks someone to decide something, write that part as a decision brief from the `prove-and-explain` skill.

When using an external tracker, note it in the plan file (e.g. "Tasks tracked in Linear project FOO") so downstream steps and future sessions know where to look, and keep the `## Task List` section as an ordered index of tracker item IDs or links rather than a duplicate checklist.

## Plan Document Template

```markdown
# Implementation Plan: [Feature/Project Name]

Source spec: [path to the spec this plan was generated from, e.g. docs/specs/<feature>.md or docs/specs/<feature>-<change>.md; omit if no spec]

## Overview
[One paragraph summary of what we're building]

## Architecture Decisions
- [Key decision 1 and rationale]
- [Key decision 2 and rationale]

## Task List

### Phase 1: Foundation
- [ ] Task 1: ...
- [ ] Task 2: ...

### Checkpoint: Foundation
- [ ] Tests pass, builds clean

### Phase 2: Core Features
- [ ] Task 3: ...
- [ ] Task 4: ...

### Checkpoint: Core Features
- [ ] End-to-end flow works

### Phase 3: Polish
- [ ] Task 5: ...
- [ ] Task 6: ...

### Checkpoint: Complete
- [ ] All acceptance criteria met
- [ ] Ready for review

## Task Details
[One `### Task N: <title>` entry per line above, in the Step 4 structure. Its boxes belong to that line's box]

## Risks and Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| [Risk] | [High/Med/Low] | [Strategy] |

## Open Questions
- [Question needing human input]
```

When tasks live in an external tracker, keep the Task List section above as an ordered index of tracker item IDs or links instead of a duplicate checklist.

## Parallelization Opportunities

When multiple agents or sessions are available:

- **Safe to parallelize:** Independent feature slices, tests for already-implemented features, documentation
- **Must be sequential:** Database migrations, shared state changes, dependency chains
- **Needs coordination:** Features that share an API contract (define the contract first, then parallelize)

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll figure it out as I go" | That's how you end up with a tangled mess and rework. 10 minutes of planning saves hours. |
| "The tasks are obvious" | Write them down anyway. Explicit tasks surface hidden dependencies and forgotten edge cases. |
| "Planning is overhead" | Planning is the task. Implementation without a plan is just typing. |
| "I can hold it all in my head" | Context windows are finite. Written plans survive session boundaries and compaction. |
| "The tests pass, I'll tick the plan at the end" | By then nobody knows which box was really checked. Tick each one when its check passes; the gate runs before the commit. |
| "The old plan file is stale, I'll just replace it" | Unchecked tasks may be mid-build in another session. Overwriting them destroys work state that exists nowhere else. Stop and ask. |

## Red Flags

- Starting implementation without a written task list
- Overwriting a plan file that still has unchecked tasks for different work, without asking
- Writing a checklist when the project has designated an external tracker (or scattering tasks across both)
- A finished task with open sub-boxes, or boxes ticked in one batch at the end
- A box deleted or reworded after the plan was approved, without asking
- Tasks that say "implement the feature" without acceptance criteria
- No verification steps in the plan
- All tasks are XL-sized
- No checkpoints between tasks
- Dependency order isn't considered

## Verification

Before starting implementation, confirm:

- [ ] Every task has acceptance criteria
- [ ] Every task has a verification step
- [ ] Task dependencies are identified and ordered correctly
- [ ] Tasks are recorded in the task list target (default: the plan file's `## Task List`)
- [ ] No pre-existing incomplete plan was overwritten without explicit user confirmation
- [ ] No task touches more than ~5 files
- [ ] Checkpoints exist between major phases
- [ ] The human has reviewed and approved the plan

## See Also

Acceptance criteria are per-task and answer "did we build the right thing?". They sit on top of the project-wide Definition of Done, the standing bar every task clears before it counts as done. See `references/shared/definition-of-done.md`.
