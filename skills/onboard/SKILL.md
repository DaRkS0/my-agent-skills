---
name: onboard
description: Onboard onto an existing repository read-only — verified stack and command baseline, a module and auth map, documentation gaps, and proposed foundations for approval. Use "ar" to only turn on the Egyptian Arabic part of issues and PRs for this repository, "ar off" to remove it
disable-model-invocation: true
---

`/onboard` is for the first session in a repository you don't know yet. It is **read-only**: it builds an accurate picture of the repository and proposes foundations, and it changes no application code. Fix bugs and build features afterwards with `/fix` and `/feature`.

`$ARGUMENTS` can name a focus area (for example `auth` or `billing`) or the first task you were asked to do. If it names a task, onboard first and then hand off to the right command. Do not start the task before the report exists.

## Setup only: `ar`

When `$ARGUMENTS` is exactly `ar` or `ar off`, do only this and skip every step below. Typing it is the go-ahead for this one edit.

1. **Pick the file.** Root `AGENTS.md` when it exists, else root `CLAUDE.md`; with neither, create `CLAUDE.md`. When both exist and `CLAUDE.md` neither imports (`@AGENTS.md`) nor links to `AGENTS.md`, edit both, because an agent may read only one.
2. **`ar`:** copy the block below to the end of the file, word for word. If the `Arabic in issues and PRs` heading is already there, change nothing and say so.
3. **`ar off`:** remove that heading and its text, and nothing else.
4. **Show the diff** and stop. Don't commit: offer `/pr`. Say that it works for others, and in new sessions, once it is merged into the default branch, and that each repository needs it once.

In a repository the user does not own, don't edit: suggest typing `ar` with `/issue` or `/pr` instead.

```markdown
## Arabic in issues and PRs

Start every issue and PR body with a short part in everyday Egyptian Arabic inside `<div dir="rtl">`, then the full English body. At the first mention of a domain term, write the Arabic word, then the exact `GLOSSARY.md` term in brackets: `المدرس (Teacher)`. The Arabic adds nothing the English lacks. Full rules: `references/shared/egyptian-arabic-part.md` in the `issue` skill, when it is installed.
```

## Step 1 — Inventory

Invoke the agent-skills:context-engineering skill and load context progressively; don't bulk-read the repository.

- **Stack and tooling:** package manifests, framework and build config, the package manager, test runner, linters, CI workflows, and deployment config.
- **Existing rules:** `AGENTS.md`, `CLAUDE.md`, `README`, `CONTRIBUTING`, `CONSTRAINTS.md`, `GLOSSARY.md`, coding standards, ADR or decision folders, and `.engineering/` if present.

Code and configuration are ground truth. When a document disagrees with them, record the disagreement as a gap instead of resolving it.

## Step 2 — Trace one vertical slice

Follow one real request end to end: entry point → server handler or hook → service or domain logic → data access and its authorization (for example database queries and row-level security). If `$ARGUMENTS` names a focus area, trace that one.

Record where business logic, authentication, and authorization actually live, with exact file paths.

## Step 3 — Baseline

Run the repository's existing test, type-check, lint, and build commands without changing anything. Record each as `PASS`, `FAIL` (with the first error), or `NOT RUN (<reason>)`.

Pre-existing failures are baseline facts, not tasks. Do not fix them here.

## Step 4 — Propose foundations

Invoke the agent-skills:prove-and-explain skill in `onboarding` mode to propose foundations: `Proposed` invariants drawn from what the code and review history already enforce, a human ownership map, and the documents that are missing.

- Write nothing into the repository unless the user explicitly opts in to the `.engineering/` vault foundations (`INDEX.md`, `ARCHITECTURE.md`, `OWNERSHIP.md`, `invariants/`, `changes/`), at the paths in the [knowledge map](references/shared/knowledge-map.md). Domain terms and standards stay in root `GLOSSARY.md` and `CODING_STANDARDS.md`.
- List any records found at legacy locations from the knowledge map and offer the move-only reorganization. Move nothing without the user's yes.
- If there is no `CONSTRAINTS.md`, suggest `/constraints` instead of inventing thresholds.

## Output

```markdown
## Onboarding Report: <repo> @ <short-sha>

### Stack
<runtime, framework, package manager, test runner, CI, deploy target>

### Commands
| Command | Result |
|---|---|
| <test> | PASS / FAIL (<first error>) / NOT RUN (<reason>) |

### Module & auth map
<request flow from Step 2, with file paths>

### Gaps
- <missing or contradicted documentation, with the evidence>

### Proposed foundations (awaiting approval)
- <Proposed invariants, ownership, docs>

### Next step
<the command to run next, e.g. /fix for the reported bug>
```

## Rules

1. Read-only: no edits to application code, configuration, or dependencies. The only exception is the agent-instructions edit of `/onboard ar`.
2. Every claim in the report cites a file path or a command result.
3. Proposals stay proposals until a human approves them; nothing is activated or committed without opt-in.
4. Personas are not needed here. Use `/review` or `/ship-check` once you know what exists.
