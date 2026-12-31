---
name: quint
description: Models a design as a Quint or TLA+ style spec and model checks every ordering of events. Use when working with Quint or a .qnt file (typecheck errors, debugging, counterexample traces), translating TLA+, model checking locks, expiring holds, retries or queues, or generating tests from a Quint model.
license: Apache-2.0
metadata:
  source: https://github.com/quint-co/quint/tree/2cc1e378af2d6099e952de647182488c54e7d4be/skills/quint
---

# Quint

## Overview

Quint is a specification language with TypeScript-like syntax on the same logic as TLA+. A model describes state and steps; a checker then tries orderings that tests rarely reach and prints the sequence that breaks a rule. The guides in this folder come from the Quint project ([origin and changes](notice.md)).

## When to Use

- Many actors touch the same thing: locks, holds that expire, retries, queues, money or quota.
- A design needs checking before code exists, or a suspected race needs a concrete sequence.
- Writing, reviewing, translating or debugging a `.qnt` or TLA+ model.

**When NOT to use:** screens, forms, plain CRUD and access rules, where an ordinary test is cheaper and runs the real code.

## Rules That Override Every Guide

Where a guide says otherwise, these apply.

1. **Ask before anything is downloaded, installed or cloned**, and say the size. That covers Quint itself (pin the version, for example `@informalsystems/quint@0.35.1`), the Rust evaluator that the first `quint run` fetches (about 2 MB; `--backend typescript` avoids it), Apalache (about 190 MB, needed by `quint verify` even with the TLC backend), Java, Lean and Veil, and it includes first-run probes. Vet any third-party connector before installing it.
2. **Say which kind of check ran.** `quint run` tries random orderings. `quint verify` is complete only within the model's limits and, on the Apalache backend, within `--max-steps`.
3. **Break the model on purpose.** Remove a protection (such as the lock) and confirm the check fails. A model that still passes proves nothing.
4. **A model is not the code.** Report a finding as a gap in the modelled design until it is reproduced against the real implementation.
5. **Say it in plain words**: tell the failing trace as a short story with named actors, then list what the model leaves out.
6. **Stay in scope.** Delegate to other agents only if the user and project allow it. Do not commit, post or change product code unless asked.

## Process

Start with the user's goal. Read the matching guide and follow its links as needed.
Put every file you write where [the file layout](guidelines/artifacts.md) says.

| Goal | Guide |
| --- | --- |
| No goal yet, or learn what Quint can do | [Onboarding](guidelines/onboarding.md) |
| Find and reproduce implementation bugs, even when you need to build a model first | [Bug finding](guidelines/bug-finding/index.md) |
| Build a runnable test suite from past bugs, a design, code, or a Quint spec | [Model-based testing](guidelines/model-based-testing/index.md) |
| Build a spec from code, requirements, or TLA+, or review a model | [Modeling](guidelines/modeling/index.md) |
| Verify code or a design without an existing spec | [Modeling](guidelines/modeling/index.md), then [verification](guidelines/verification/index.md) |
| Choose and run checks or proofs for an existing spec | [Verification](guidelines/verification/index.md) |
| Look up syntax, operators, or CLI commands, debug a spec, or read a trace | [Language](guidelines/language/index.md) |

## Arabic Part (on request)

When the user typed `ar`, or their or the project's instructions ask for Arabic, follow the [Egyptian Arabic part](references/shared/egyptian-arabic-part.md) for:

- the plain-words story of a failing trace and the decision it asks for;
- a question that needs an answer before going on, such as approving a download or the design choices.

Add it to issue and PR bodies as that file describes. Specs (`.qnt`), code comments, commands, logs and saved reports stay English only. Otherwise don't load it.

## Common Rationalizations

| Rationalization | Reality |
| --- | --- |
| "The simulator found nothing, so it is safe." | Random runs can miss the one bad ordering. Say it was sampled. |
| "The model passes, so the code is correct." | The model is your description of the code. Reproduce on the real thing. |
| "It passed first time." | It may be unable to fail. Break it and watch it fail. |
| "It's only a small download." | The full check needs about 190 MB. Ask first. |

## Red Flags

- A step in the model reads and writes shared state at once although the code does not.
- "Verified" or "proved" with no bounds, constants or backend named.
- A violation reported as an app bug without a reproduction.

## Verification

- [ ] The command, backend, limits and result of each check are reported.
- [ ] At least one deliberately broken variant failed.
- [ ] The model's omissions are listed.
- [ ] Any bug claim has a reproduction, or is labelled unreproduced.
