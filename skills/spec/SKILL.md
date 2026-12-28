---
name: spec
description: Start spec-driven development — write a structured specification before writing code. Add "ar" for a short Egyptian Arabic summary when it asks for your approval
disable-model-invocation: true
---

Invoke the agent-skills:spec-driven-development skill.

`$ARGUMENTS` describes the feature or change, and may start with **`ar`**: add a short part in Egyptian Arabic to the message that asks for approval. `en` leaves it out when it is on by default. Neither word is part of the feature.

First check whether a spec for this feature already exists at `docs/specs/<feature>.md` — that decides which flow applies. If the project keeps specs at a legacy location listed in the [knowledge map](references/shared/knowledge-map.md), read it and offer the move-only reorganization before writing anything; move nothing without the user's yes.

**New spec** (no spec for this feature, or the request is unrelated to what it describes): Begin by understanding what the user wants to build. Ask clarifying questions about:
1. The objective and target users
2. Core features and acceptance criteria
3. Tech stack preferences and constraints
4. Known boundaries (what to always do, ask first about, and never do)

Then generate a structured spec covering all six core areas: objective, commands, project structure, code style, testing strategy, and boundaries.

If the request bundles several independently testable capabilities, first propose a capability map (module ids, dependency direction, build order) per the skill's Phase 0 and get it approved, then spec each module in dependency order.

Save the spec as `docs/specs/<feature>.md` (kebab-case feature slug; module specs go under `docs/specs/<initiative>/`) and confirm with the user before proceeding.

**Delta spec** (the feature's spec exists and this request is a change to what it describes): do not overwrite it — write a delta spec at `docs/specs/<feature>-<change>.md` covering only the change, per the skill's Spec Evolution section, and confirm with the user before proceeding.

**Arabic part.** With `ar`, or when the user's or the project's instructions ask for Arabic in specs, follow the [Egyptian Arabic part](references/shared/egyptian-arabic-part.md) in the reply that asks for approval of a spec, a delta spec or a capability map. The saved file stays English only. Otherwise don't load it.
