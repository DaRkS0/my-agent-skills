---
name: planner
description: Plan the work as small verifiable tasks with acceptance criteria, dependency ordering, and the skills each task needs. Add "ar" for a short Egyptian Arabic summary when it asks for your approval. Named planner because some hosts have a built-in /plan
disable-model-invocation: true
---

Invoke the agent-skills:planning-and-task-breakdown skill.

`$ARGUMENTS` may name the feature or its spec, and may start with **`ar`**: add a short part in Egyptian Arabic to the message that asks for approval. `en` leaves it out when it is on by default.

Read the feature's spec (`docs/specs/<feature>.md`) and the relevant codebase sections. Then:

1. Enter plan mode — read only, no code changes
2. Identify the dependency graph between components
3. Slice work vertically (one complete path per task, not horizontal layers)
4. Write tasks with acceptance criteria and verification steps as checkboxes, and the specialist skills each one needs (its `**Skills:**` line)
5. Add checkpoints between phases
6. Present the plan for human review

Save the plan and its task checklist to `.engineering/plans/<feature>.md`, using the spec's feature slug (see the [knowledge map](references/shared/knowledge-map.md)). If the project's agent rules or the user designate an issue tracker, create one tracker item per task and keep the plan's Task List section as an ordered index of tracker item IDs or links.

If `.engineering/plans/<feature>.md` already exists with unchecked tasks for different work, stop and ask before writing — never silently overwrite an incomplete plan.

**Arabic part.** With `ar`, or when the user's or the project's instructions ask for Arabic in plans, follow the [Egyptian Arabic part](references/shared/egyptian-arabic-part.md) in the reply that presents the plan for review. The plan file stays English only. Otherwise don't load it.
