---
name: onboard
description: Onboard onto an existing repository read-only — verified stack and command baseline, a repo map, an auth map, documentation gaps, and proposed foundations for approval. Use "map" to only write or refresh the repo map, "ar" to only turn on Egyptian Arabic in issues, PRs, approvals and interviews for this repository, "ar words" to agree on the Arabic word of each glossary term, "ar off" to remove it
disable-model-invocation: true
---

`/onboard` is for the first session in a repository you don't know yet. It is **read-only**: it builds an accurate picture of the repository and proposes foundations, and it changes no application code. Fix bugs and build features afterwards with `/fix` and `/feature`.

`$ARGUMENTS` can name a focus area (for example `auth` or `billing`) or the first task you were asked to do. If it names a task, onboard first and then hand off to the right command. Do not start the task before the report exists.

## Map only: `map`

When `$ARGUMENTS` is exactly `map`, do Step 1, the commands of Step 3, and Step 4, then **save the map** as Step 4 describes. Typing it is the go-ahead for that file and its pointer line, and for nothing else. Skip the other steps and the full report: show the diff, list what the owner should check, and stop. Don't commit: offer `/pr`.

## Setup only: `ar`

When `$ARGUMENTS` is exactly `ar`, `ar off`, `ar words` or `ar words all`, do only this and skip every step below. For `ar` and `ar off`, typing it is the go-ahead for this one edit; `ar words` is [below](#arabic-words-ar-words).

1. **Pick the file.** Root `AGENTS.md` when it exists, else root `CLAUDE.md`; with neither, create `CLAUDE.md`. When both exist and `CLAUDE.md` neither imports (`@AGENTS.md`) nor links to `AGENTS.md`, edit both, because an agent may read only one.
2. **`ar`:** copy the block below to the end of the file, word for word. If the `Arabic in issues and PRs` heading is already there with the same text, change nothing and say so. With an older text, replace that section with the block and say what is new.
3. **`ar off`:** remove that heading and its text, and nothing else.
4. **Show the diff** and stop. Don't commit: offer `/pr`. Say that it works for others, and in new sessions, once it is merged into the default branch, and that each repository needs it once. After `ar`, say how many `GLOSSARY.md` terms have no `_Arabic_` line and offer `/onboard ar words`.

In a repository the user does not own, don't edit: suggest typing `ar` with the command instead (`/issue`, `/pr`, `/spec`, `/planner`, `/feature`, `/ship-check`).

```markdown
## Arabic in issues and PRs

Start every issue and PR body with a short part in everyday Egyptian Arabic inside `<div dir="rtl">`, then the full English body. At the first mention of a domain term, write the Arabic word, then the exact `GLOSSARY.md` term in brackets: `المدرس (Teacher)`. Use the word on the term's `_Arabic_` line when it has one, and propose that line with every new term. At most 4 short lines, plus the options of a decision; an open decision comes first. Start every reply that asks for approval of a spec or plan, or gives a ship decision, with the same kind of part, without the `<div>`. Hold requirement interviews in Egyptian Arabic, and show the final summary in English too. Saved specs, plans and notes stay English only. The Arabic adds nothing the English lacks. Full rules: `references/shared/egyptian-arabic-part.md` in the `issue` skill, when it is installed.
```

### Arabic words: `ar words`

A session with the user to agree on one Arabic word per term in root `GLOSSARY.md`. Without that file, say so and stop. Talk in everyday Egyptian Arabic from the first message, unless the user writes in another language.

1. **Collect.** List the terms without an `_Arabic_` line. For each, look for the word the product already shows: its Arabic translation files first, then an Arabic word in the definition. Suggest your own only when neither has one.
2. **Ask in groups.** One glossary section at a time, at most 10 terms, in a table: term, suggested word, where it comes from (`screens`, `definition` or `my guess`), and a problem if there is one. A problem is a word two terms share, one too close to another term's word, a word on an `_Avoid_` line, or screens that use two words for one term. For a problem, give the options and recommend one.
3. **Write after each answer.** "OK" accepts the group; a correction wins over the suggestion; a skipped term stays without a line. Add `_Arabic_: <word>` just before the entry's `_Avoid_` line, or at its end when it has none, and change nothing else in the file. Then show the next group.
4. **Finish.** Show the diff, the terms still without a word, and the screens that now use a different word from the glossary. Don't change the screens. Don't commit: offer `/pr`.

`/onboard ar words all` also goes through the terms that already have a word.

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

## Step 4 — Draft the repo map

Always do this, and always show the map in the report: it is what the next session reads instead of exploring again. Follow "Repo map for larger codebases" in agent-skills:context-engineering. A small repository gets a short map, not none.

```markdown
# Repo Map

Drafted by an agent on `<short-sha>`. Not reviewed by an owner yet.

| Area | Path | What it does | Test / build |
|---|---|---|---|
| <area> | `<path>/` | <one line> | `<command>` |

## <Area>
- **Start here:** `<entry file>`
- **Depends on:** <other areas, or "none">
- **Conventions:** <what a reader would get wrong, with the file that shows it>
- **Pitfalls:** <known traps, with the evidence, or leave the line out>

## How a request flows
<the slice from Step 2, with file paths>
```

One row per area the repository really has, every path checked to exist, and only commands found in the repository. Mark a guess `(to confirm)`. With `map`, leave out the flow section unless Step 2 already ran.

**Save the map** only after a yes, or when the user typed `map`, and never in a repository they don't own:

1. Write it to `.engineering/ARCHITECTURE.md`. If that file exists, update it in place: keep what a person wrote, change only what the code shows is wrong, and show the diff.
2. Add one line to root `AGENTS.md`, else `CLAUDE.md`, so agents find it: `Repo map: .engineering/ARCHITECTURE.md. Read the part for the area you work in.` Skip it when a pointer is already there. With neither file, create `CLAUDE.md` with that line.

## Step 5 — Propose foundations

Invoke the agent-skills:prove-and-explain skill in `onboarding` mode to propose foundations: `Proposed` invariants drawn from what the code and review history already enforce, a human ownership map, and the documents that are missing.

- Apart from the repo map, which has its own yes, write nothing into the repository unless the user explicitly opts in to the `.engineering/` vault foundations (`INDEX.md`, `ARCHITECTURE.md`, `OWNERSHIP.md`, `invariants/`, `changes/`), at the paths in the [knowledge map](references/shared/knowledge-map.md). Domain terms and standards stay in root `GLOSSARY.md` and `CODING_STANDARDS.md`.
- List any records found at legacy locations from the knowledge map and offer the move-only reorganization. Move nothing without the user's yes.
- If there is no `CONSTRAINTS.md`, suggest `/constraints` instead of inventing thresholds.
- **Agent setup.** Propose what is missing, each as its own numbered choice, with the exact text:
  - A "Verifying your work" block in the rules file, filled with the commands that really ran in Step 3 (agent-skills:context-engineering).
  - A root `REVIEW.md` in the knowledge map's [review guide](references/shared/knowledge-map.md#review-guide) format, for the tech lead to own. Fill it from what past reviews and CI already show; leave the owner as a question.
  - A guard hook, only when the documents or the history name a rule that must never be broken (agent-skills:constraint-driven-development, "Hooks for rules with no exceptions"). The user installs it.

## Output

```markdown
## Onboarding Report: <repo> @ <short-sha>

### Stack
<runtime, framework, package manager, test runner, CI, deploy target>

### Commands
| Command | Result |
|---|---|
| <test> | PASS / FAIL (<first error>) / NOT RUN (<reason>) |

### Repo map
<the map from Step 4, in full>

### Auth map
<where sign-in and permission checks live, from Step 2, with file paths>

### Gaps
- <missing or contradicted documentation, with the evidence>

### Proposed foundations (awaiting approval)
- <Proposed invariants, ownership, docs, agent setup>

### Your choice
Reply with numbers (e.g. "1 2"), "all", or "none".
1. Save the repo map → `.engineering/ARCHITECTURE.md`, plus one pointer line in `<AGENTS.md or CLAUDE.md>`
2. <one numbered item per other proposal, with its exact path>

### Next step
<the command to run next, e.g. /fix for the reported bug>
```

## Rules

1. Read-only: no edits to application code, configuration, or dependencies. The only exceptions are the repo map and its pointer line (after a yes, or with `/onboard map`), the agent-instructions edit of `/onboard ar`, and the `_Arabic_` lines the user agrees to in `/onboard ar words`.
2. Every claim in the report cites a file path or a command result.
3. Proposals stay proposals until a human approves them; nothing is activated or committed without opt-in.
4. A report without a repo map is not finished.
5. Personas are not needed here. Use `/review` or `/ship-check` once you know what exists.
