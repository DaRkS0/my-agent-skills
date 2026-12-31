---
name: prove-and-explain
description: Packages pull requests around verifiable intent, acceptance criteria, trade-offs, invariant checks, and runtime proof instead of raw diff volume, and writes issues that show the problem and explain each open decision in plain words. Use when a pull request (PR) needs an evidence-backed body or an accountability package for human reviewers, when writing or rewriting a GitHub issue so anyone can understand the problem or the decision it asks for, when proving a branch satisfies repository invariants and acceptance criteria on clean HEAD, when onboarding an .engineering/ accountability vault, or when running a read-only reliability audit of an existing subsystem that must separate confirmed defects from inferred risks. Formerly named anti-slop-engineering.
---

# Prove and Explain

## Overview

Package changes so human reviewers evaluate **Intent**, **Acceptance Criteria**, **Decisions**, **Invariants**, and **Evidence** rather than reverse-engineering raw diff volume. Scale artifacts proportionally to the blast radius of the change, reuse the repository's existing governance files first, and persist `.engineering/` vault notes only in repositories that opt into them.

## When to Use

- Opening or updating a pull request that needs verifiable proof, invariant checks, and explicit trade-off accountability
- Proving a branch satisfies behavioral acceptance criteria and standing repository rules on clean `HEAD` before requesting human review
- Bootstrapping an opt-in `.engineering/` knowledge vault, invariant registry, and ownership map (`onboarding` mode)
- Running a read-only reliability audit of an existing subsystem (`audit` mode)
- Writing an issue that reports a problem or asks someone to decide (`issue` mode)

**When NOT to use:**
- Breaking a spec into ordered implementation tasks, including one tracker item per task (use the `planning-and-task-breakdown` skill)
- Cross-examining a single in-flight design claim outside PR packaging (use the `doubt-driven-development` skill)
- Writing standalone module documentation or a standalone ADR (use the `documentation-and-adrs` skill)
- Routine git mechanics: committing, splitting commits, branching, pushing, or opening a PR that needs no evidence package (use the `git-workflow-and-versioning` skill)
- Reviewing someone else's diff or PR across the five quality axes (use the `code-review-and-quality` skill)
- Auditing code for security vulnerabilities (use the `security-and-hardening` skill) or diagnosing one known failure (use the `debugging-and-error-recovery` skill)

## Vault Persistence & Proportional Modes

### Opt-In `.engineering/` Vault Rule

Every record path follows the [knowledge map](references/shared/knowledge-map.md). Per-work records (`.engineering/decisions/`, `.engineering/intent/`, `.engineering/plans/`, `.engineering/artifacts/`, `docs/specs/`) are written in any repository the user owns. Vault foundations (`INDEX.md`, `ARCHITECTURE.md`, `OWNERSHIP.md`, `invariants/`, `changes/`) are committed **only** when they already exist or the user opts in through `/onboard`:

- **A repository the user does not own** (external OSS contributions): Keep working notes in untracked session scratch context, reconcile directly with that repo's own conventions (`CONSTRAINTS.md`, its decision records, `GLOSSARY.md`, `CODING_STANDARDS.md`, `AGENTS.md`, `CLAUDE.md`), and publish a self-contained PR body with zero `.engineering/` files and zero `.engineering/` links.
- **A repository the user owns without vault foundations:** write per-work records at their map paths, link root `GLOSSARY.md` / `CODING_STANDARDS.md`, and leave the foundations to `/onboard`.
- **When `.engineering/` is present:** Retrieve context progressively starting at `.engineering/INDEX.md` (or at whichever of its files exist), and respect `.engineering/.gitignore` — teams may gitignore `changes/CHG-*.md` when they prefer Git/PR history for per-change logs while tracking durable `decisions/DEC-*` and `invariants/registry.md`.

### Mode Selection

Pick the lightest mode that matches the change's blast radius:

- **`focused` — Compact Proof (isolated bugfixes, usually ≤ ~30 lines, small improvements with no architectural or product trade-off):** Skip committing `changes/CHG-*.md` and skip multi-table ceremony. Check applicable repository invariants, verify behavior on clean `HEAD`, and emit the compact PR summary (`Intent`, `Evidence` on `<short-sha>`, `Merge Danger`, and `Decisions / Risks` — omitting `Decisions / Risks` entirely when none exist). See `references/record-templates.md#template-3a-compact-focused-pr-body`.
- **`full` — Complete Accountability (new features, multi-file changes, schema/auth/security/architecture work):** Run Steps 0–6 (`Reconcile → Capture → Argue → Codify → Prove → Debate → Own`). Omit empty optional sections (`Requirement Changes`, `Unresolved Questions`, empty dispute tables) so every line in `CHG-*.md` (when tracked) and the PR body carries real signal. See `references/record-templates.md#template-3b-full-pr-body`.
- **Merge Danger decides the mode:** Classify every PR before choosing. A **two-way door** can be reverted cheaply (revert the commit, flip a flag). A **one-way door** cannot: destructive migrations, data deletion, public API or contract removals, published releases, irreversible external calls. **Blast radius** names who or what breaks if the change is wrong. A one-way door, or a blast radius beyond the changed module, always uses `full` mode and routes the merge decision to a human (`human-review-required`), whatever the line count. A `focused` PR is by definition a two-way door with an isolated blast radius.
- **Merge Danger sets the risk level, and the risk level sets what the human reviews.** When root `REVIEW.md` defines risk levels, use its definitions ([knowledge map](references/shared/knowledge-map.md#review-guide)); otherwise:

  | Risk level | Merge Danger | What the human reviews |
  |---|---|---|
  | `exploration` | Two-way door, isolated; prototype or behind an off-by-default flag | Intent and Merge Danger; skims the diff |
  | `routine` | Two-way door, blast radius within the changed module | The tests and the Evidence; spot-checks the diff |
  | `critical` | One-way door, blast radius beyond the module, or auth, payments, data, or security | Every line, plus the decision briefs; `human-review-required` |

  State the risk level next to Merge Danger in the PR body. When unsure between two levels, pick the higher one. The risk level does not pick the mode: a small two-way fix in auth, payments, data, or security can stay `focused` (Template 3A) and is still `critical`, so its PR body routes the merge to a human (`human-review-required`) and the human reads every line.
- **`onboarding` — Opt-In Vault Bootstrap:** Inspect stack boundaries, existing governance docs, and accessible PR review history to propose `.engineering/` foundations (`Proposed` invariants and `Proposed` decisions) for explicit human sign-off. See `references/workflow-protocols.md#7-onboarding--bootstrap-an-opt-in-engineering-vault`.
- **`audit` — Read-Only Findings Report:** No change is packaged, so skip Steps 1–6 and follow `references/audit-protocol.md`: label the mechanism and the impact separately, sweep documented known gaps, compare decisions across layers, give every finding its trigger conditions, and keep governance commentary out of the report.
- **`issue` — Problem or Decision Issue:** No change is packaged, so skip Steps 1–6 and follow [Writing an Issue](#writing-an-issue).

## Process

### Step 0: Reconcile Repository Context

Inspect package manifests, verification scripts, and existing governance docs before writing records or PR prose:
1. Locate existing quality bars (`CONSTRAINTS.md`), decision records (`.engineering/decisions/`, or a legacy location from the knowledge map — read it and offer the move-only reorganization; move nothing without the user's yes), domain terms (`GLOSSARY.md`), and coding standards (`CODING_STANDARDS.md`, `CONTRIBUTING.md`, `AGENTS.md`, `CLAUDE.md`).
2. If `.engineering/INDEX.md` exists, load it and follow only links touching the active subsystem (`ARCHITECTURE.md`, `invariants/registry.md`, relevant `decisions/DEC-*`), checking `## Status` and `superseded_by` lineage. Without an `INDEX.md`, still read the affected part of `.engineering/ARCHITECTURE.md` when it exists: the repo map can be saved alone.
3. Surface any conflict with an active invariant, domain term, coding standard, or settled decision to the user before proceeding.
4. Select `focused`, `full`, `onboarding`, `audit`, or `issue` mode.

See `references/workflow-protocols.md#1-repository-reconciliation--opt-in-vault-persistence`.

### Step 1: Capture — Intent & Behavioral Criteria

Record **Intent (WHY)** in 1–2 sentences using canonical domain vocabulary from `GLOSSARY.md`, followed by individually testable **Acceptance Criteria (`AC-1`, `AC-2`, …)**. Write `CHG-<id>.md` only in `full` mode when `.engineering/` is active and `changes/` is tracked; otherwise hold working criteria in untracked scratch notes. Log dated `Requirement Changes` or `Unresolved Questions` only when scope actually shifts or ambiguity requires human input.

See `references/workflow-protocols.md#2-capture--intent--behavioral-acceptance-criteria`.

### Step 2: Argue — Fresh-Context Design Challenge (`full` mode & boundary changes)

Follow the `doubt-driven-development` skill to cross-examine the design before finalizing the PR:
- Package `ARTIFACT + CONTRACT` (Intent, `AC-*`, applicable invariants/standards, and proposed diff — stripped of author conclusions) and pass it to a fresh-context Challenger subagent.
- When subagents are unavailable, surface that to the user first and let them run the challenge. As a last resort only, when the user cannot be reached, execute a single boundary-separated critique pass labelled `degraded single-agent self-check` rather than scripting simulated two-agent dialogue.
- When no substantive issue surfaces, record `No substantive objections` in one line. When a genuine dispute exists, record its outcome (`Fixed`, `Accepted`, `Accepted Risk`, `Deferred`, or `Human Decision Required`) with `Decided By` naming `@human-owner` or `human-review-required`. Only `Fixed` and `Accepted` items that stay entirely within documented conventions may cite author rationale; everything else goes to a human.

See `references/workflow-protocols.md#3-argue--fresh-context-pre-implementation-challenge`.

### Step 3: Codify — Verify & Evolve Invariants

Reconcile standing rules with the `constraint-driven-development` skill (`CONSTRAINTS.md`, linter/CI gates, and `.engineering/invariants/registry.md` when present):
- Verify every applicable invariant against the diff (`PASS` / `FAIL`) with its rule source and human owner. Resolve violations before opening the PR, or escalate an exception marked `human-review-required` to the rule owner.
- When recurring review feedback exposes a missing guardrail in an onboarded repo, add it to `.engineering/invariants/registry.md` as `Proposed` and advance deterministic checks through `Proposed → Shadow → Active` with human owner approval.

See `references/workflow-protocols.md#4-codify--invariant-checks--deterministic-promotion`.

### Step 4: Prove — Capture Clean-HEAD Evidence

Verify every `AC-*` and applicable invariant on a clean working tree matching PR `HEAD` (`git status --short` empty; record exact `git rev-parse --short HEAD`):
- **Logic, API & static checks:** Run the project's own test runner, type-checker, linter, build, and request/response probes; record exact commands and observed outputs.
- **UI & browser changes:** Whenever a local dev/preview server and browser tooling (`browser-testing-with-devtools`, Chrome DevTools MCP, Playwright, or headless Chromium) are available, capture before/after screenshots or DOM snapshots of the changed views/states (plus light/dark and RTL/LTR when supported), exercise the primary UI interactions, and confirm `0` console/page errors. Never substitute `NOT RUN` for visual proof when targeted browser capture can run. Stage screenshots and a companion Markdown summary in gitignored `.engineering/artifacts/<pr-or-issue>/` in a repository the user owns, and embed the screenshots directly in the PR body's `## Evidence` section by pushing them to the orphan `engineering-artifacts` branch at the same path and linking them with `?raw=true` Markdown image links (or as PR attachment uploads) — keep binary screenshots out of the feature branch unless the repo versions visual snapshots.
- **Schema, flow, contract & structural changes:** Add the visual or table that matches the change (data model diagram and migration safety card, sequence or state diagram, API contract diff, before/after behaviour table, rollout timeline, review guide), labelling each as `Intent (drawn from the diff)` or `Evidence (on <short-sha>)` generated from real state. See `references/visual-evidence.md`.
- Report unexecutable checks honestly as `NOT RUN (<concrete environment reason>)`.

See `references/workflow-protocols.md#5-prove--clean-head-runtime--static-evidence`.

### Step 5: Debate — Escalate Trade-Offs to Human Authority

Record durable decisions in `.engineering/decisions/DEC-<NNN>-<slug>.md` following the `documentation-and-adrs` skill (in a repository the user does not own, that repository's own decision convention):
- Route every `Accepted Risk`, `Deferred` debt item, invariant exception, and architectural, security, or product trade-off to human review. In the `DEC-*` record, keep that skill's `Status: Proposed` until a human accepts it, with `approval: agent-recommended` and `decided_by: human-review-required` (or the approving `@human-owner`) in its frontmatter; see `references/record-templates.md#template-2-durable-decision-engineeringdecisionsdec-nnn-slugmd`.
- In the PR body, state each decision that needs a human as a plain question with the recommended option visible, followed by a collapsed decision brief (situation, before → after, why it matters, options with the ups and downs of each, recommendation) written for a reviewer who has not read the code. See `references/record-templates.md#decision-briefs`.
- Supersede prior `.engineering/decisions/DEC-*` records in place (set `## Status` to `Superseded by DEC-NNN` and fill `superseded_by`) so existing GitHub and vault links remain valid.

See `references/workflow-protocols.md#6-debate--own--human-decisions--stewardship`.

### Step 6: Own & Publish Proportional PR Body

1. **Vault hygiene (only when `.engineering/` is active):** Confirm every `Active` invariant and `Accepted Risk` names a human owner in `.engineering/OWNERSHIP.md`, update `INDEX.md` or `ARCHITECTURE.md`, where they exist, only when structural boundaries, active invariants, or durable decisions changed, and keep individual `CHG-*` entries out of `INDEX.md`.
2. **Publish PR body:** State `Merge Danger` (door + blast radius) and the risk level in every PR body, then emit `Template 3A` (`focused` mode) or `Template 3B` (`full` mode) from `references/record-templates.md`, converting any internal `[[wikilinks]]` into clickable relative Markdown links to tracked repository files.

## Writing an Issue

`issue` mode. The reader should understand the problem and be able to answer without opening the code. Use `references/record-templates.md#template-3c-issue-body`, or the repository's own issue form when it has one, with the same content in its fields.

1. **Check it is new.** Search open and closed issues for the same problem. If one exists, propose adding the evidence there instead.
2. **See the problem yourself.** Reproduce it, or read the state that proves it, and record the commit you checked. If you could not reproduce it, say so in the issue and label the cause as suspected.
3. **Show it.** Put the proof near the top: a screenshot for anything visible, otherwise the shortest real output, a before/after table, or a small diagram. Under each item, say in one line what to look at. See `references/visual-evidence.md#10-showing-the-problem-in-an-issue`.
4. **Explain each decision.** Give each open question its own decision brief, unfolded: what is happening, why it matters, 2–4 options with the ups and downs of each, and one recommendation. See `references/record-templates.md#decision-briefs`. If nothing needs deciding, leave the section out.
5. **Read it as a newcomer.** Replace or explain every term someone outside this code would not know. Move file paths and code detail to the last section.
6. **Publish only when asked.** Creating or editing an issue is visible to others: do it when the user asked for it, otherwise hand over the text.

## Orderings That Could Break It

When a PR or issue is about how locks, expiry, retries, queues or repeated or out-of-order webhooks work, or about concurrent requests that write the same record or spend the same balance or quota, name in the body the ordering of events that could break it, and suggest one check: a parallel test against the real code first, or a model with the `quint` skill when there are too many orderings to write by hand. It is a suggestion: don't require it, and don't download or install anything without asking.

## Arabic Part (on request)

When the user typed `ar`, or their or the project's instructions ask for Arabic in issues or PRs, add the [Egyptian Arabic part](references/shared/egyptian-arabic-part.md) to the PR or issue body. Otherwise don't load it.

## See Also

- `references/workflow-protocols.md` — Step-by-step protocols for repository reconciliation, `Capture`, `Argue`, `Codify`, `Prove`, `Debate & Own`, and opt-in `onboarding`
- `references/audit-protocol.md` — Read-only audit protocol: evidence labels, known-gaps sweep, cross-layer decisions, impact preconditions, money and quota checks, report shape
- `references/visual-evidence.md` — Which diagram or table fits which change (schema, flow, state, structure, rollout, contract, behaviour, review guide), how to show a problem in an issue, with Mermaid templates and the intent-vs-evidence rule
- `references/record-templates.md` — `Template 3A` (focused PR), `Template 3B` (full PR), `Template 3C` (issue), decision briefs, opt-in `.engineering/` layout, and YAML frontmatter templates
- `references/shared/definition-of-done.md` — Standing completion bar across all changes
- Use the `doubt-driven-development` skill for `ARTIFACT + CONTRACT` adversarial review mechanics
- Use the `constraint-driven-development` skill for establishing `CONSTRAINTS.md` thresholds
- Use the `documentation-and-adrs` skill for standalone ADRs and doc-drift checks
- Use the `browser-testing-with-devtools` skill for live DOM, console, network, and visual verification
- Use the `git-workflow-and-versioning` skill for atomic commit hygiene and release versioning
- Use the `code-review-and-quality` skill when reviewing an existing diff or pull request

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I should initialize `.engineering/` and commit `CHG-*.md` on every repo" | Unsolicited `.engineering/` files pollute un-onboarded repos and external PRs. Persist vault files only when `.engineering/` exists or the user opts in. |
| "Even a 10-line bugfix needs all 6 sections and a full dispute table" | Ceremony on trivial changes buries signal. Use `focused` mode (`Template 3A`) and omit empty optional sections. |
| "No subagent is available, so I'll script an Author vs. Challenger conversation" | Simulated two-agent dialogue is theater. Ask the user to run the challenge; only if they cannot be reached, run a single honest critique labelled `degraded single-agent self-check`, or state `No substantive objections` in one line. |
| "I can mark this `Accepted Risk` or `Deferred` item approved myself" | Agents advise; humans own risk, debt, invariant exceptions, and product/architecture trade-offs (`human-review-required`). |
| "The owner is `@alice`, so I'll write `Decided By: @alice`" | Name a human only after that human actually approved (a review, comment, or message you can cite). Until then write `human-review-required`. |
| "Tests passed two edits ago, so `HEAD` is verified" | Post-test edits invalidate prior runs. Capture evidence on a clean working tree at the exact PR `HEAD` SHA. |
| "Unit tests passed, so the UI change is proven" | Unit tests miss layout breaks, CSS regressions, and runtime console errors. Capture live screenshots and verify `0` console/page errors via browser tooling, then embed the images in the PR body. |
| "I drew the new schema in Mermaid, so the migration is proven" | A diagram the agent draws explains intent; it proves nothing. Label it `Intent (drawn from the diff)`, and back the claim with a schema dump, migration run, or test output captured on clean `HEAD`. |
| "My recommendation is clearly right, so it has no downs" | Every option costs something, even if only time or a limit. A missing down hides the trade-off the reader is being asked to accept. |
| "The issue describes the bug in detail, so it needs no proof" | A reader cannot check a description. One captioned screenshot or five lines of real output shows the point faster and proves it happened. |
| "Full-stack E2E isn't running, so I'll mark UI screenshots `NOT RUN`" | Targeted Playwright or DevTools capture against a local dev server or catalogue/preview route does not need the full backend stack. Capture and embed real screenshots whenever browser tooling is available. |

## Red Flags

- Committing `.engineering/` files into a repository that has not onboarded `.engineering/`, or emitting dead links to untracked `.engineering/...` paths in a PR body
- Emitting `full` 7-section ceremony, `Requirement Changes: None` boilerplate, or manufactured filler objections on a small `focused` fix
- Roleplaying fake multi-agent transcripts when running in a single-agent runtime, or filling `Decided By` with an agent on `Accepted Risk`, `Deferred`, or architectural decisions
- Creating a `.engineering/` glossary or standards doc (both live at the repository root), or writing decisions anywhere but `.engineering/decisions/`
- Leaving raw `[[wikilinks]]` in PR bodies or files outside `.engineering/`, committing `.obsidian/workspace*` state, or unapproved binary screenshot dumps in Git history
- Presenting an agent-drawn diagram as evidence, drawing the whole system instead of the touched part, or shipping a diagram that no longer matches the diff at `HEAD`
- Asking for a decision in jargon, listing options without ups and downs, or giving no recommendation
- Passing off a mockup, generated image, or invented output as a capture of the real problem
- Reporting evidence from a dirty working tree or claiming unexecuted checks passed instead of marking `NOT RUN`

## Verification

Before requesting human review on the pull request, confirm (`audit` mode uses the checks in `references/audit-protocol.md` instead; `issue` mode uses the issue checks below):

- [ ] Existing repository conventions (`CONSTRAINTS.md`, `.engineering/decisions/`, root `GLOSSARY.md` and `CODING_STANDARDS.md`, and the vault foundations if present) were inspected and reused, with no vault foundations committed unasked
- [ ] Mode matches blast radius (`focused` compact `Template 3A` vs. `full` 7-section `Template 3B`), with both stating `Merge Danger` (door + blast radius) and the risk level, and empty optional subsections omitted
- [ ] Non-trivial changes ran a fresh-context Challenger subagent (or an explicitly labeled `degraded single-agent self-check`) per the `doubt-driven-development` skill
- [ ] Every `Accepted Risk`, `Deferred` item, invariant exception, and architectural/product trade-off is marked `human-review-required` or names the approving `@human-owner` in `Decided By`
- [ ] Every `human-review-required` item in the PR body has a decision brief in plain words, with ups and downs for every option and a recommendation
- [ ] Every acceptance criterion and applicable invariant is backed by observed output on clean `HEAD` (`<short-sha>`), including embedded browser screenshots + `0` console/page errors for UI changes (when browser tooling is available) and honest `NOT RUN` notes for genuinely blocked checks
- [ ] Schema, flow, contract, and structural changes carry the matching visual or table from `references/visual-evidence.md`, each labelled intent or evidence and consistent with the diff at `HEAD`
- [ ] Every link in the PR body is a standard Markdown link resolving to an actual tracked file in the repository

Before handing over or publishing an issue, confirm:

- [ ] The opening says what is wrong, who it affects, and what is needed from the reader, in words a newcomer understands
- [ ] The problem is shown with real, captioned, redacted evidence that names the commit checked, or the issue says it was not reproduced
- [ ] Every open decision has a brief with ups and downs for every option, one recommendation, and a short way to answer
- [ ] Every image opens for the people who will read the issue
