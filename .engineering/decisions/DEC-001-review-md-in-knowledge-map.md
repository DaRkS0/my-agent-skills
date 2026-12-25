---
id: DEC-001
type: decision
title: "Add a root REVIEW.md to the knowledge map"
approval: agent-recommended
decided_by: human-review-required
origin: coding-session
created: 2026-12-20
updated: 2026-12-20
supersedes: []
superseded_by: null
related:
  - "[ai-native-sdlc-gaps plan](../plans/ai-native-sdlc-gaps.md)"
tags:
  - decision
---

# DEC-001: Add a root REVIEW.md to the knowledge map

## Status
Proposed

## Date
2026-12-20

## Context
The AI-native SDLC playbook (see the plan's sources) gives each repository a root `REVIEW.md`, owned by the tech lead, that says how review is done: which passes run, what counts as Important versus Nit, how many nits a review may post, and which paths to skip. Our knowledge map has no such record. Review rules today are split between `code-review-and-quality` (generic process), root `CODING_STANDARDS.md` (named rules) and root `CONSTRAINTS.md` (numbers), so a team has no place to tune review for its own repository. Tasks 2 and 5 of the plan (risk levels, `/retro`) need that place to point at.

## Decision
Add root `REVIEW.md` to the knowledge map as a human-approved record with three non-overlapping neighbours:

- `REVIEW.md`: how review is done (passes, severity mapping, nit cap, skipped paths, what each risk level needs from a human).
- `CODING_STANDARDS.md`: the rule IDs a finding cites. `REVIEW.md` never restates a rule.
- `CONSTRAINTS.md`: measured thresholds. `REVIEW.md` never restates a number from it.

`code-review-and-quality` reads `REVIEW.md` when it exists and checks the diff against the plan task it implements (`.engineering/plans/<feature>.md`). Agents propose `REVIEW.md` changes and write them only after a yes, as with the other root records.

## Alternatives Considered

### Put review rules in CODING_STANDARDS.md
- Pros: one file fewer
- Cons: mixes how code is written with how review is run; nit caps and skip lists are not coding rules
- Rejected: the playbook separates them, and the map already keeps numbers out of the standards file for the same reason

### Put review rules in AGENTS.md / CLAUDE.md
- Pros: always loaded
- Cons: grows the rules file every session pays for (Task 1 sets a one-page budget); humans reviewing without an agent never read it
- Rejected: review policy is loaded only when reviewing

### Keep REVIEW.md under .engineering/
- Pros: grouped with other agent records
- Cons: it is a team-owned policy file like `GLOSSARY.md` and `CODING_STANDARDS.md`, which the map keeps at the root
- Rejected: root keeps it visible to humans and consistent with its neighbours

## Consequences
- The knowledge map gains one layout line, one owner row and a short `## Review guide` section with the file format.
- `code-review-and-quality` gains a context step and a plan-compliance check; it behaves as before when `REVIEW.md` is absent.
- `/retro` (Task 5) and the anti-slop risk levels (Task 2) can name `REVIEW.md` as a target.
- Reversible: removing the section and the read step restores today's behaviour.
