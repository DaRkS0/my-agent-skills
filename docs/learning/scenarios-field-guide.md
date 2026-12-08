# 20 Scenarios: Field Guide

> **Scope:** A condensed, copy-paste companion to [The Complete Engineering Playbook: 20 Practical Scenarios](engineering-playbook-20-scenarios.md). Each scenario is mapped to the **28 workflow skills**, the **10 command skills**, the **5 personas**, and the `anti-slop-engineering` modes (`full` / `focused` / `onboarding` / `audit`).
> **Designed for:** Quick lookup: pick your scenario, copy the prompt, follow the chain. For the reasoning behind each step, read the full playbook.
> **Example stack:** SvelteKit 5 · TypeScript · Tailwind v4 · Node.js · Supabase Postgres · external AI · Capacitor (an LMS with scanned PDF textbooks, an AI student assistant, and subscriptions).

---

## 0. Master Decision Tree ("Which Scenario Am I In?")

```text
What are you facing?
│
├── UNDERSTAND
│   ├── "New to this repo"                     → S1  Onboarding          (onboarding)
│   ├── "Is the whole codebase healthy?"       → S2  Assessment          (Assessment)
│   ├── "Notes live in Obsidian, move to Git"  → S3  Knowledge migration (onboarding)
│   ├── "Docs say X, code does Y"              → S4  Conflicting docs    (focused)
│   └── "Using Claude Code + Antigravity"      → S5  Multi-tool          (focused / full)
│
├── DEFINE & PLAN
│   ├── "I have a vague idea"                  → S6  Requirements        (Define)
│   └── "Spec approved, need issues/PRs"       → S7  Execution plan      (Planning)
│
├── DESIGN & CHANGE STRUCTURE
│   ├── "Architecture is a big ball of mud"    → S8  Architecture        (Assessment → full)
│   ├── "Schema / RLS change"                  → S9  Database + RLS      (full)
│   ├── "Changing an API that clients use"     → S10 Shared contract     (full)
│   ├── "Pick a new library / framework"       → S13 Library evaluation  (Assessment + ADR)
│   └── "Huge module needs refactoring"        → S14 Safe refactor       (full / focused)
│
├── BUILD & FIX
│   ├── "Weird intermittent bug"               → S11 Hard bug            (focused)
│   ├── "Feature across DB/API/UI/mobile"      → S12 Cross-layer feature (full)
│   └── "Big, risky feature end to end"       → S17 Anti-Slop large     (full)
│
├── GOVERN
│   ├── "Pre-launch quality audit"             → S15 Multi-persona audit (Assessment)
│   ├── "Turn a review lesson into a rule"     → S16 Invariants          (full)
│   ├── "Task conflicts with an ADR"           → S18 Arch conflict       (full)
│   └── "Brand-new repo, set it up right"      → S19 Greenfield system   (onboarding)
│
└── SHIP
    └── "Launch in 2 weeks"                    → S20 Release prep        (full P0 / focused P1)
```

---

## How Modes Work (30-Second Reminder)

**Pick the mode by merge danger, not line count.** Every PR states its **door** and its **blast radius**:
- *Two-way door:* cheap to revert. *One-way door:* destructive migration, data deletion, public contract removal, published release.
- *Blast radius:* `isolated` · `module` · `cross-service` · `all-users` · `consumers`.
- A one-way door, or a blast radius beyond the changed module, always means **`full`** with a human merge decision.

| Mode | Use For | What It Does |
|---|---|---|
| **`full`** | Features, architecture, DB/RLS, auth, multi-file | All 7 steps. Fresh-context Challenger. A named **human** owner for every Accepted Risk. 7-section PR. |
| **`focused`** | Small bugfixes, isolated tweaks, doc cleanups | No `CHG-*` or standalone `DEC-*`. Checks invariants and **always proves on `HEAD`**. 3-part PR (Intent, Evidence, Decisions/Risks only if any). |
| **`onboarding`** | First-time opt-in (existing or new repo) | Read-only inspection. Proposes `.engineering/`, `Proposed` invariants, and `OWNERSHIP.md` for human approval. |
| **`audit`** / Assessment | Audits, reviews, evaluations | Read-only. Pinned SHA. **Zero code edits.** `anti-slop-engineering` `audit` mode separates confirmed defects from inferred risks. Fixes come later in `full` or `focused` mode. |

**Command shortcuts** (user-invoked command skills; use `/agent-skills:<name>` where a host has a built-in with the same name, e.g. `/review`):
`/spec` → `spec-driven-development` · `/planer` → `planning-and-task-breakdown` · `/build` → `incremental-implementation` + `test-driven-development` · `/test` → TDD / Prove-It · `/review` → `code-review-and-quality` · `/code-simplify` → `code-simplification` · `/constraints` → `constraint-driven-development` · `/ship-check` → persona fan-out + go/no-go + anti-slop PR body · `/a11y` → `accessibility-auditor` · `/webperf` → `web-performance-auditor`

**The 7 steps (`full`):**
```text
0 Discover → 1 Capture (CHG-*: Intent + AC) → 2 Argue (Author vs Challenger)
→ 3 Codify (INV-* check/propose) → 4 Prove (clean HEAD evidence)
→ 5 Debate (DEC-* human sign-off) → 6 Own & PR (OWNERSHIP + 7-section PR)
```

**The 5 concepts (never mix them):** **Intent** = why · **Acceptance Criteria** = how it behaves · **Invariant** = rule that always holds · **Decision** = why X over Y · **Evidence** = proof on `HEAD`.

> Commit `.engineering/` files only in repos that opted in via `onboarding`. In other repos, keep notes in scratch and put everything in a self-contained PR body.

---

# PART A — UNDERSTAND

## Scenario 1: Joining an Existing Repository

**Situation:** You inherit a sparsely documented SvelteKit + Supabase repo, and someone asks you to "just fix the signup bug right away."

**Skill Chain:**
```text
context-engineering ──► anti-slop-engineering (onboarding) ──► [then] focused mode for the bug
```

**Steps:**
1. **Inspect manifests:** `package.json`, `svelte.config.*`, `tsconfig.json`, `supabase/`, `.github/workflows/`. This prevents `npm` vs `pnpm` and Svelte 4 vs 5 guesses.
2. **Read the existing rules:** `AGENTS.md`, `CLAUDE.md`, `README`, `CONTRIBUTING`, `GLOSSARY`, `docs/adr/`, `.engineering/`.
3. **Trace one vertical slice:** `+page.svelte` → `+page.server.ts` / `hooks.server.ts` → service → Supabase query and RLS.
4. **Run tests, type-check, and lint read-only** to get a baseline (`PASS` / `FAIL` / `BLOCKED`).
5. **Write an onboarding report** with stack, module map, auth flow, commands, and missing docs.

**Copy-Paste Prompt:**
```text
Use context-engineering and anti-slop-engineering in onboarding mode on this repo.
Read-only: inventory the stack, existing agent rules, trace one request end-to-end
(route → server → service → Supabase/RLS), and run the existing test/check/lint
commands as a baseline. Write an onboarding report with file paths and a list of
missing docs/proposed invariants for my approval. Do not edit code yet.
```

**Personas:** none. Don't audit before you know what exists.

**Done Looks Like:**
- Stack and command baseline (`PASS` / `FAIL` / `NOT RUN`)
- Module and auth map with exact file paths
- Missing docs and proposed invariants awaiting approval
- Only *then* is the signup bug fixed in `focused` mode

---

## Scenario 2: Assessing Architecture & Code Quality

**Situation:** After 9 months of rapid delivery the code feels brittle: duplicated logic, leaky boundaries, inconsistent errors, slow pages, and missing tests.

**Skill Chain:**
```text
code-review-and-quality (+ security-and-hardening / performance-optimization /
accessibility-engineering as scoped) ──► persona fan-out ──► roadmap
```

**Steps:**
1. **Pin the SHA** (`git rev-parse --short HEAD`) and list the subsystems in scope.
2. **Collect objective evidence first:** type-check, lint, `pnpm audit`, coverage, bundle size, and the largest files (`wc -l`).
3. **Review structure:** coupling, duplicated domain logic, auth/RLS boundaries, error handling, and test gaps, each with a `file:line` citation.
4. **Classify** findings as Critical/High/Medium/Low, with impact and effort, keeping correctness/security apart from maintainability.
5. **Write a roadmap** (Quick Wins / Security Must-Fix / Structural / Deferred). Issues are created only after approval.

**Copy-Paste Prompt:**
```text
Run a read-only architecture and quality assessment pinned to the current SHA.
Collect metrics first (type-check, lint, audit, coverage, bundle, file sizes), then
fan out code-reviewer, security-auditor, and test-engineer in parallel. Merge into
one report with file:line evidence, a severity matrix, and a phased roadmap.
Do not modify any application files.
```

**Personas:** `code-reviewer`, `security-auditor`, `test-engineer` (essential). Add `web-performance-auditor` and `accessibility-auditor` if UX is in scope.

**Done Looks Like:**
- Pinned-SHA report, severity matrix, and phased roadmap
- `git status --short` is clean (nothing edited)

---

## Scenario 3: Replacing Obsidian with Markdown + GitHub Issues

**Situation:** Specs, decisions, and checklists live in an Obsidian vault. You want plain Markdown in Git plus GitHub Issues, with no Obsidian required.

**Skill Chain:**
```text
documentation-and-adrs + context-engineering (+ anti-slop-engineering onboarding)
```

**Steps:**
1. **Give each kind of information one source of truth:** Issues = task status. Markdown in Git = specs, ADRs, invariants, architecture, glossary. PRs and CI = evidence.
2. **Migrate durable knowledge** into Markdown with YAML frontmatter.
3. **Move all tasks to GitHub Issues**, linked back to their spec/ADR, and remove status checklists from the Markdown.
4. **Keep Obsidian optional:** gitignore `.obsidian/workspace*` and `.obsidian/cache`, don't depend on Dataview or plugins, and use standard Markdown links.

**Copy-Paste Prompt:**
```text
Use documentation-and-adrs and context-engineering to migrate this Obsidian vault
into repo Markdown + GitHub Issues. Propose a source-of-truth table first, then move
durable knowledge (ADRs, architecture, glossary, standards, invariants) to Markdown
with frontmatter, convert open checklists into linked GitHub Issues, and gitignore
Obsidian UI state. No task status may remain in Markdown.
```

**Personas:** none.

**Done Looks Like:**
- Markdown knowledge tree in Git, with `.obsidian/workspace*` ignored
- Active tasks in Issues, with back-links to specs/ADRs
- Exactly one task tracker

---

## Scenario 4: Conflicting or Outdated Documentation

**Situation:** The docs and `AGENTS.md` say "use Redis", but the code, `package.json`, and Docker files contain no Redis at all.

**Skill Chain:**
```text
doubt-driven-development ──► documentation-and-adrs ──► anti-slop-engineering (focused)
```

**Steps:**
1. **Verify against the code and its history:** `rg redis`, `.env.example`, Docker/CI, and `git log -S "redis"`.
2. **Check the ADRs** to classify the problem as a **stale doc** or **unapproved drift**.
3. **Ask the human** if intent is unclear: "Was Redis retired on purpose?"
4. **Supersede, don't delete:** mark the old ADR `superseded_by: DEC-NNN`, then update `AGENTS.md` and the architecture doc.

**Copy-Paste Prompt:**
```text
Use doubt-driven-development: docs say we use Redis, but I can't find it in code.
Gather evidence (code search, env/Docker/CI, git log -S) and classify this as stale
doc vs. unapproved drift. Ask me before deciding intent. After I confirm, use
documentation-and-adrs to supersede the old ADR in place and fix AGENTS.md and the
architecture doc, finishing with anti-slop-engineering in focused mode.
```

**Personas:** none, unless the drift looks like a security regression (`security-auditor`).

**Done Looks Like:**
- Git/code evidence for the discrepancy
- Superseding `DEC-*`, with the old ADR kept and marked `superseded`
- No Redis instructions left anywhere
- Switch to `full` mode only if the answer is "removed by mistake, put it back"

---

## Scenario 5: Working Across Claude Code and Antigravity

**Situation:** Claude Code handles the backend/API and Antigravity handles the SvelteKit UI and browser checks, in the same repo, sometimes in parallel.

**Skill Chain:**
```text
context-engineering + git-workflow-and-versioning ──► anti-slop-engineering (focused/full)
(+ code-reviewer for a fresh-context review)
```

**Steps:**
1. **Keep one shared knowledge layer:** specs, ADRs, invariants, glossary, and standards in neutral Markdown. `CLAUDE.md` and `AGENTS.md` stay thin pointers.
2. **Work sequentially** while the schema/contract is still moving. **Go parallel** only on disjoint files once interfaces are frozen.
3. **Give each tool its own branch or worktree** (`feat/api-…` / `feat/ui-…`).
4. **Write a handoff packet** on every tool switch: pushed SHA, completed AC, open questions, touched files, and the next verification command, posted on the Issue or in `CHG-*`.
5. **Hold both tools to the same bar:** same CI, invariants, and reviews regardless of which tool wrote the code.

**Copy-Paste Prompt:**
```text
I'm switching this task from Claude Code to Antigravity. Commit current work, then
write a handoff note on the GitHub Issue with: commit SHA, completed vs. remaining
AC, frozen contract file paths, touched files, open questions, and the exact
verification command to run next.
```

**Done Looks Like:**
- A disjoint branch/file ownership plan, or a committed handoff note with its SHA
- No conflicting rules between `CLAUDE.md` and `AGENTS.md`
- Identical proof on both PRs

**Tool cheat sheet:**
| | Claude Code | Antigravity (`agy`) |
|---|---|---|
| Rule file | `CLAUDE.md` | `AGENTS.md` |
| Install | Plugin auto-discovers `skills/` & `agents/` | `agy plugin install` → `~/.gemini/config/plugins/agent-skills/` |
| Invoke | Command skills (`/spec`, `/planer`, `/build`, `/review`, `/ship-check`, …) or name the skill in the prompt | `/agent-skills:<skill-name>` (e.g. `/agent-skills:planer`); personas via `/agents` |
| Personas | `Agent` tool (`subagent_type`) | `/agents` + `invoke_subagent` |

---

# PART B — DEFINE & PLAN

## Scenario 6: Turning a Vague Idea into Requirements

**Situation:** "I want students to ask questions about their books and get useful answers." Access, corpus, guardrails, RAG, fallback, persistence, and quotas are all undefined.

**Skill Chain:**
```text
interview-me ──► idea-refine ──► spec-driven-development (+ constraint-driven-development)
```

**Steps:**
1. **`interview-me`:** clusters of questions covering access (enrolled only?), corpus (active-course books only?), off-curriculum policy, persistence, and cost/rate limits.
2. **`idea-refine`:** V1 vs V2 (V1 = single-book Q&A with citations), failure modes (hallucinated citations, prompt injection from book text, latency), and an explicit **Out of Scope** list.
3. **`spec-driven-development`:** `docs/specs/student-book-ai-assistant.md` with Intent, Actors & Permissions, Functional and Non-Functional requirements (p95 < 5s, quota, no cross-tenant leaks), Security, Fallback, and Given/When/Then AC.

**Copy-Paste Prompt:**
```text
Use interview-me first: I want students to ask questions about their books and get
useful answers. Ask one cluster at a time (access, corpus, off-curriculum, history,
cost/limits). Then use idea-refine to cut V1 scope and list failure modes and
non-goals. Finally use spec-driven-development to write
docs/specs/student-book-ai-assistant.md with Given/When/Then acceptance criteria.
No code.
```

**Personas:** none (optionally `security-auditor` on the finished spec).

**Done Looks Like:**
- Human-approved spec with FR/NFR, Out of Scope, and testable AC
- `GLOSSARY.md` updated with new terms (*Citation*, *Question Quota*)
- The build that follows runs in **`full` mode** (auth + DB + AI + UI)

---

## Scenario 7: Converting a Spec into an Execution Plan

**Situation:** The spec is approved. You need small, ordered PRs, not one 3,000-line "implement AI assistant" PR.

**Skill Chain:**
```text
planning-and-task-breakdown (+ api-and-interface-design for the contract issue)
```

**Steps:**
1. **Build the hierarchy:** Epic → Features (Access & Quota, Grounded Q&A, Chat UI) → Issues (sub-tasks only when an Issue needs 2–4 steps).
2. **Freeze interfaces first:** Issue #1 = shared types/contracts + schema/RLS, then vertical slices (guarded endpoint → quota → chat drawer). Aim for about 100 lines per PR.
3. **Draw the dependency graph:** `Blocked by #N` on every Issue, a Mermaid graph, and a file-ownership table showing what can run in parallel.
4. **Make each Issue self-contained:** the relevant `AC-*`, verification commands, and suggested skills.

**Copy-Paste Prompt:**
```text
Use planning-and-task-breakdown on docs/specs/student-book-ai-assistant.md.
Produce: one Epic, Features, and ordered Issues as vertical slices (~100-line PRs),
Issue #1 freezing contracts + schema/RLS, "Blocked by #N" on every Issue, a Mermaid
dependency graph, a file-ownership table for parallel tracks, and per-Issue AC,
verification commands, and suggested skills + anti-slop mode.
```

**Personas:** none (optionally `test-engineer` to check that every AC is testable).

**Done Looks Like:**
- Epic plus ordered Issues with dependencies, AC, file scopes, and skills
- Contract/security Issues marked `full`, and post-freeze UI Issues marked `focused`

---

# PART C — DESIGN & CHANGE STRUCTURE

## Scenario 8: Improving an Existing Architecture

**Situation:** Routes query Supabase directly, enrollment checks are repeated in 14 places, and AI SDK calls are inline. Someone says "let's rewrite it as microservices."

**Skill Chain:**
```text
doubt-driven-development ──► api-and-interface-design ──► documentation-and-adrs
  ──► anti-slop-engineering (Debate; full mode per extraction)
```

**Steps:**
1. **Map the coupling:** which routes and `lib` code touch the DB directly or duplicate rules.
2. **Design the target boundaries:** `src/lib/modules/{enrollment,books,ai-tutor}/` with an `index.ts` entrypoint and one-way flow `routes → modules → db`.
3. **Write an ADR comparing a modular monolith with microservices** on team size, ops cost, latency, and transactions. It is marked `human-review-required`.
4. **Plan a strangler migration:** one domain at a time (enrollment guard first), plus an import-boundary lint rule (see S16).

**Copy-Paste Prompt:**
```text
Use doubt-driven-development and api-and-interface-design to assess our architecture.
Map current coupling with real file paths, propose modular-monolith boundaries with
one-way dependencies, and write a draft ADR (documentation-and-adrs) comparing
modular monolith vs. microservices, marked human-review-required. Then propose an
incremental strangler migration plan. Do not edit code.
```

**Personas:** optionally `code-reviewer` to critique the boundaries.

**Done Looks Like:**
- Coupling map citing real files
- ADR with consequences and a rollback path
- Migration Epic with no premature edits

---

## Scenario 9: Database Schema & RLS Changes

**Situation:** You're adding `plans`, `subscriptions`, and `subscription_events` with foreign keys, checks, RLS, migrations, and API hooks.

**Skill Chain:**
```text
spec-driven-development ──► security-and-hardening ──► test-driven-development
  ──► anti-slop-engineering (full) + security-auditor
```

**Steps:**
1. **Schema:** primary/foreign keys, `NOT NULL`, `CHECK (status IN (...))`, a partial unique index (one active subscription per student), and `timestamptz` columns.
2. **RLS:** enabled on every table. `SELECT` only where `auth.uid() = student_id`. **No client INSERT/UPDATE/DELETE**; changes go through verified webhooks or server logic.
3. **Compatibility:** additive only, no long locks, and a documented rollback.
4. **Test locally:** A reads their own row ✅, A reads B's → 0 rows ✅, A runs `UPDATE status='active'` → denied ✅.

**Copy-Paste Prompt:**
```text
Use anti-slop-engineering in full mode with security-and-hardening and
test-driven-development to add student subscriptions in Supabase. Write a versioned
migration with constraints and a partial unique index, enable RLS on every table
(own-row SELECT only, no client mutations), and write positive + negative RLS tests
run locally. Record migration safety and rollback in CHG-*. Run security-auditor
before merge.
```

**Personas:** `security-auditor` (essential), `test-engineer` (optional).

**Done Looks Like:**
- Versioned migration with RLS enabled
- Isolation and blocked-mutation tests passing on `HEAD`
- `security-auditor` sign-off and human approval before production

---

## Scenario 10: Changing a Shared API Contract

**Situation:** `GET /api/books/:id` serves both the web app and Capacitor binaries that stay installed for weeks. `author` must become `authors[]`, and `coverUrl` must become `coverImageUrl`.

**Skill Chain:**
```text
api-and-interface-design ──► test-driven-development (contract tests)
  ──► deprecation-and-migration (+ capacitor-mobile) ──► anti-slop-engineering (full)
```

**Steps:**
1. **Audit every consumer:** web, mobile, webhooks, external clients, plus mobile version analytics.
2. **Expand:** add `authors[]` and `coverImageUrl` **while still populating** `author` and `coverUrl`, with a deprecation note. Use `/v2` only when the change can't be additive.
3. **Contract tests** for both the old and new shapes, plus `400` / `404` error shapes.
4. **Contract later, in a separate PR:** backend → web → mobile release → watch telemetry → remove the old fields once usage falls below the threshold.

**Copy-Paste Prompt:**
```text
Use api-and-interface-design and anti-slop-engineering (full) to evolve
GET /api/books/:id with expand-and-contract. List all consumers first. Add authors[]
and coverImageUrl while keeping author and coverUrl populated, add Zod/OpenAPI
schemas and contract tests for both shapes, record the compatibility decision as
DEC-*, and open a follow-up deprecation Issue with retirement criteria
(deprecation-and-migration).
```

**Personas:** optionally `code-reviewer` (nullability, enums, status codes).

**Done Looks Like:**
- Backward-compatible PR with dual-shape contract tests passing
- Follow-up "Contract" Issue with telemetry-based criteria
- Old mobile apps keep working

---

## Scenario 13: Evaluating a New Library or Framework

**Situation:** You need OCR for scanned Arabic + English textbooks with tables and diagrams. The candidates are Docling, Mistral/cloud OCR, Tesseract.js, and pdf.js + a vision LLM.

**Skill Chain:**
```text
source-driven-development ──► throwaway PoC ──► documentation-and-adrs
  (+ anti-slop-engineering Debate)
```

**Steps:**
1. **Weighted criteria:** Arabic/English accuracy, layout and tables, runtime (Node vs Python worker), license (MIT/Apache vs AGPL), cost per 1k pages, and maintenance.
2. **Official sources only:** versions, languages, license, and breaking changes, cited.
3. **Time-boxed PoC** of the top 2 on 5 real pages (clean English, noisy Arabic, table, formula, diagram), measuring accuracy, time, memory, and cost.
4. **Write the ADR** `DEC-NNN-pdf-ocr-engine.md`: candidates, metrics, choice, rejected options, license/cost, and exit strategy. It is marked `human-review-required`.

**Copy-Paste Prompt:**
```text
Use source-driven-development to evaluate OCR options for scanned Arabic+English
textbooks. Build a weighted rubric, compare candidates from official docs with
citations (license, languages, runtime, cost), run a time-boxed PoC of the top two
on 5 sample pages in a scratch folder, and write a DEC-* ADR marked
human-review-required. Add no production dependency.
```

**Personas:** optionally `security-auditor` (supply chain, license, sending PDFs to a cloud provider).

**Done Looks Like:**
- Cited comparison matrix and reproducible PoC numbers
- Draft ADR, with **zero** dependencies added until it is approved (integration then runs in `full` mode)

---

## Scenario 14: Safely Refactoring a Large Module

**Situation:** `course-access.ts` is about 1,050 lines of nested subscription/trial/override/email logic with almost no tests. It must keep **identical behavior**.

**Skill Chain:**
```text
test-driven-development (characterization) ──► code-simplification
  ──► doubt-driven-development ──► anti-slop-engineering (full / focused)
```

**Steps:**
1. **Inventory behavior:** every export, caller, side effect (DB writes, emails, error types), and odd edge case.
2. **PR #1 = characterization tests** on the unmodified code, covering every branch, all green.
3. **PR #2 = refactor in small steps:** extract a pure `evaluateAccessDecision()` away from I/O, run the tests after each move, and keep the public exports (re-export if needed).
4. **Verify there is no behavior change.** If you find a real bug, open a **separate Issue** and don't fix it inside the refactor.

**Copy-Paste Prompt:**
```text
Refactor src/lib/server/course-access.ts with zero behavior change. First inventory
every export, caller, and side effect. Then use test-driven-development to write
characterization tests on the current code (PR #1). Then use code-simplification to
extract one responsibility at a time, running tests after each step (PR #2). Use
doubt-driven-development on any "dead" branch. Log real bugs as separate Issues.
anti-slop-engineering full mode.
```

**Personas:** optionally `code-reviewer` and `test-engineer`.

**Mode:** `full` for billing/security or multi-file modules. `focused` only for a well-tested single helper.

**Done Looks Like:**
- Characterization tests green before **and** after
- Lower complexity with identical behavior
- Separate Issues for any bugs found

---

# PART D — BUILD & FIX

## Scenario 11: Investigating a Difficult Bug

**Situation:** The AI assistant sometimes stops mid-sentence (about 1 in 15 requests). It won't reproduce locally and the console shows no errors.

**Skill Chain:**
```text
debugging-and-error-recovery + observability-and-instrumentation
  ──► test-driven-development ──► anti-slop-engineering (focused)
```

**Steps:**
1. **Evidence first:** server logs, proxy/hosting timeouts, SSE termination, and the AI `finish_reason`. If the logs can't show this, **add `requestId`, `finish_reason`, and chunk count first.**
2. **Falsifiable hypothesis → deterministic repro:** for example, a mocked SSE event split across packets (`data: {"delta":"Hel` + `lo"}\n\n`), as a failing test.
3. **Minimal fix:** for example, buffer partial lines with `TextDecoder({ stream: true })` and flush at the end. Don't touch unrelated prompt code.
4. **Prove it:** the test fails without the fix and passes with it on clean `HEAD`, and the logs record `stream_completed`.

**Copy-Paste Prompt:**
```text
Use debugging-and-error-recovery on: the AI assistant intermittently truncates
answers (~1/15). Do not guess. Gather evidence (logs, timeouts, finish_reason). If
logs are blind, add structured logging first (observability-and-instrumentation).
Form falsifiable hypotheses, write a failing deterministic regression test, apply
the minimal fix, and prove it on clean HEAD with anti-slop-engineering focused mode.
```

**Personas:** optionally `test-engineer` (if the repro is flaky or heavily mocked).

**Done Looks Like:**
- Root cause backed by trace evidence
- Regression test (red → green) on clean `HEAD`
- Minimal diff plus stream-completion logging
- Escalate to `full` only if the fix becomes architectural (for example, replacing SSE)

---

## Scenario 12: Implementing a Cross-Layer Feature

**Situation:** "Book Highlights with AI Explanations" spans a DB table + RLS, two API endpoints, an AI call with timeout and quota, a Svelte 5 popover, and Capacitor touch selection with offline retry.

**Skill Chain:**
```text
spec + plan (S6–S7) ──► anti-slop-engineering (full: Argue first)
  ──► incremental-implementation + test-driven-development + api-and-interface-design
  ──► frontend-ui-engineering + capacitor-mobile ──► browser-testing-with-devtools
```

**Steps:**
1. **Slices:** ① DB + RLS + Zod contract → ② API + AI timeout/quota → ③ Svelte UI → ④ Capacitor → ⑤ E2E proof.
2. **Argue before coding:** if the AI times out after saving, **save the highlight atomically first and explain asynchronously.** Also decide what happens offline on mobile.
3. **TDD per slice:** RLS, validation, timeout handling, and Svelte 5 runes.
4. **Prove across layers:** real DB → API → AI → UI flow, before/after screenshots, a DOM snapshot, **0 console errors**, and a mobile viewport/touch check.

**Copy-Paste Prompt:**
```text
Use anti-slop-engineering in full mode for "Book Highlights with AI Explanations".
Run Argue on contracts and failure modes before coding (AI timeout after save,
offline mobile). Build in vertical slices with incremental-implementation and
test-driven-development: DB+RLS+contract, API+AI timeout/quota, Svelte 5 UI
(frontend-ui-engineering), Capacitor (capacitor-mobile), and E2E proof with
browser-testing-with-devtools screenshots and 0 console errors.
```

**Personas:** `code-reviewer`, `security-auditor`, `test-engineer` in a parallel fan-out before merge.

**Done Looks Like:**
- Green slice PRs of about 100 lines each
- RLS, timeout/quota, and UI proof (0 console errors)
- Complete 7-section PR audit trail

---

## Scenario 17: Applying Anti-Slop to a Large Feature

**Situation:** Multi-role institution admin + student invitations: invite tokens, role elevation, new tables + RLS, invite/accept/revoke APIs, and an admin dashboard plus accept page.

**Skill Chain:**
```text
anti-slop-engineering (full) orchestrating spec-driven-development,
planning-and-task-breakdown, incremental-implementation, test-driven-development,
security-and-hardening, frontend-ui-engineering, browser-testing-with-devtools
```

**The 7 steps, applied:**
| Step | What Happens Here |
|---|---|
| **0 Discover** | Read `INDEX.md`, `GLOSSARY`, `CODING_STANDARDS`, `ARCHITECTURE`, and relevant `DEC-*` / `INV-*` (for example, `INV-007` server authz) |
| **1 Capture** | `CHG-…-institution-invites.md`. AC-1: token expires in 72h and is single-use. AC-2: no self role-elevation. AC-3: an expired token shows an actionable error. |
| **2 Argue** | Fresh-context Challenger: store a **SHA-256 hash** of the token, never plaintext; race on concurrent accept; email mismatch |
| **3 Codify** | `PASS`/`FAIL` per invariant. A new rule ("never store raw tokens") is logged as `Proposed`. |
| **4 Prove** | Clean `HEAD`: unit, integration, and RLS tests, type-check, lint, an API probe (reused token → `410`), screenshots + DOM snapshot, 0 console errors |
| **5 Debate** | `DEC-NNN-hashed-single-use-invite-tokens.md`. Open product/security questions are escalated to a human. |
| **6 Own & PR** | Human owners in `OWNERSHIP.md`, `INDEX`/`ARCHITECTURE` updated only for durable decisions, 7-section PR |

**Copy-Paste Prompt:**
```text
Use anti-slop-engineering in full mode for institution admin + student invitations.
Discover existing DEC/INV first, capture CHG-* with testable AC, run a fresh-context
Argue (token hashing, concurrent accept, email mismatch), check invariants, prove
everything on clean HEAD (tests, RLS, API probes, browser screenshots), record DEC-*
for trade-offs needing my sign-off, and open the 7-section PR. Fan out code-reviewer,
security-auditor, and test-engineer before merge.
```

**Done Looks Like:**
- `CHG-*`, `DEC-*`, RLS + API + browser evidence on clean `HEAD`, and a 7-section PR
- Reviewers read **intent, decisions, rules, and evidence**, not 800 lines of raw diff

---

# PART E — GOVERN

## Scenario 15: Security, Performance, Testing & Accessibility Audits

**Situation:** Before a major public launch you want an objective audit of quality, security, tests, Core Web Vitals, and WCAG 2.2 AA, with **no agent editing code mid-audit**.

**Skill Chain:**
```text
pin SHA ──► 5 personas in parallel (read-only) ──► merge + resolve conflicts ──► P0/P1/P2
```

**Persona matrix:**
| Persona | Inspects | Evidence |
|---|---|---|
| `code-reviewer` | 5 review axes | Severity + `file:line` |
| `security-auditor` | RLS, auth, input validation, secrets, OWASP | Attack vectors + code/SQL citations |
| `test-engineer` | Critical paths, negative auth tests | Coverage gap map + missing cases |
| `web-performance-auditor` | LCP / INP / CLS, bundle, waterfall, DB/API latency | Measured metrics + bottlenecks |
| `accessibility-auditor` | Keyboard, focus traps, ARIA, contrast, screen reader | WCAG criterion + DOM/URL |

**Steps:**
1. **Pin** the SHA or staging URL and the key journeys (Login, Reader, AI Assistant, Checkout).
2. **Fan out all 5 personas**, each in a fresh context. Personas never invoke other personas.
3. **Merge and resolve conflicts:** for example, lazy-loading (perf) vs. immediate focus (a11y), or strict CSP (security) vs. inline optimization. Architectural trade-offs become `DEC-*`.
4. **Prioritize without auto-fixing:** P0 blocker / P1 pre-launch / P2 post-launch, approved by a human.

**Copy-Paste Prompt:**
```text
Run a pre-release read-only audit pinned to <SHA / staging URL> covering Login,
Reader, AI Assistant, and Checkout. Fan out code-reviewer, security-auditor,
test-engineer, web-performance-auditor, and accessibility-auditor in parallel. Merge
into one deduplicated report, resolve cross-persona conflicts explicitly, and
classify P0/P1/P2. Do not modify any files.
```

**Done Looks Like:**
- 5 reports pinned to the same SHA, plus 1 merged P0/P1/P2 report
- Zero modified files (fixes come later: `full` for security, `focused` for isolated a11y/perf)

---

## Scenario 16: Creating & Activating Engineering Invariants

**Situation:** Three API routes relied on the UI hiding buttons instead of checking authorization on the server. You want the rule "every endpoint verifies authz" enforced permanently.

**Skill Chain:**
```text
anti-slop-engineering (full: Codify + Own) + constraint-driven-development
  + security-and-hardening + doubt-driven-development (+ security-auditor)
```

**Lifecycle:** `Proposed → Shadow → Active` (→ `Deprecated`)

**Steps:**
1. **Propose `INV-007`** in `invariants/registry.md` with ID, description, scope (`src/routes/api/**/+server.ts` minus a **public allowlist** such as `/api/health`), verification method, provenance, a **named human owner**, severity `Blocker`, and status `Proposed`. In a repo that hasn't opted in, propose it in `CONTRIBUTING`/`AGENTS` or the PR body instead.
2. **Write a deterministic check** (script, ESLint, or Semgrep): every handler calls `requireAuth(...)` or declares `PUBLIC_ROUTE = { reason }`, with true-positive and true-negative fixtures.
3. **Run it in Shadow** (non-blocking) in CI, measure precision, and fix the 3 existing violations through Issues.
4. **A human owner approves `Shadow → Active`**, and only then does it become a blocking CI check.

**Copy-Paste Prompt:**
```text
Use anti-slop-engineering (full) to codify INV-007 "every backend endpoint verifies
authorization". Draft it as Proposed with scope, public allowlist, provenance,
severity, and me as owner. Write a deterministic check with true-positive and
true-negative fixtures, run it in non-blocking Shadow mode, report precision and
existing violations, and have security-auditor review the allowlist. Do not
activate it until I approve.
```

**Done Looks Like:**
- `INV-007` with provenance, scope, and a human owner
- Deterministic check with passing fixtures
- Shadow report with zero false positives, waiting for sign-off to become `Active`

---

## Scenario 18: Architectural Conflict During Implementation

**Situation:** While building offline reading (#240), the agent finds `DEC-008`: "content is never cached persistently on devices (DRM)."

**Skill Chain:**
```text
doubt-driven-development (STOP) ──► documentation-and-adrs
  ──► anti-slop-engineering (full: Debate) ──► [after approval] capacitor-mobile
```

**Steps:**
1. **Stop immediately.** Don't work around the ADR; stash or save on the branch.
2. **Read `DEC-008` fully:** owner, legal rationale, linked `INV-*`, and whether it was already superseded.
3. **Draft options for a human:**
   - **A:** Supersede `DEC-008`: encrypted secure-storage cache with a 7-day license (needs legal sign-off).
   - **B:** Narrow scope: cache only open-license books (`license_type = 'open'`).
   - **C:** Defer or close #240.
4. **After approval**, mark `DEC-008` `superseded_by: DEC-026` (kept in place), update #240's AC, and resume with tests proving publisher books are never cached.

**Copy-Paste Prompt:**
```text
Stop: issue #240 conflicts with DEC-008. Use doubt-driven-development to verify
DEC-008's context, owner, linked invariants, and whether it was superseded. Then
draft DEC-026 (human-review-required, agent-recommended) with options A/B/C and
their trade-offs for my decision. Make no code changes until I choose.
```

**Personas:** optionally `security-auditor` (the threat model for option A).

**Done Looks Like:**
- Conflict report with concrete options
- Human-approved `DEC-026`, with `DEC-008` superseded in place
- Implementation and tests enforce the approved boundary

---

## Scenario 19: Engineering System for a New Repository

**Situation:** A greenfield SvelteKit 5 + Supabase + Tailwind v4 project. You want a clean system from day one without 40 empty doc files.

**Skill Chain:**
```text
anti-slop-engineering (onboarding) + ci-cd-and-automation + git-workflow-and-versioning
  (+ documentation-and-adrs for Day-1 stack ADRs)
```

**Steps:**
1. **Thin rule files:** a roughly 40-line `AGENTS.md` (stack, exact commands, context-loading order, skill routing) and a `CLAUDE.md` that points to it. **Never copy agent-skills' own `AGENTS.md`/`CLAUDE.md`.**
2. **Minimum `.engineering/`:** `INDEX.md`, `GLOSSARY.md` (5–10 terms), `CODING_STANDARDS.md` (1 page), `OWNERSHIP.md`, and `invariants/registry.md` (2–3 starters: "CI passes on `HEAD`", "RLS on `public.*`"). Create `decisions/` and `changes/` **lazily**.
3. **GitHub:** a 7-section `.github/pull_request_template.md`, labels (`epic`, `bug`, `security`, `p0-blocker`), and `ci.yml` running type-check, lint, unit tests, and a secret scan.
4. **Starter skills:** `spec-driven-development`, `test-driven-development`, and `code-review-and-quality`. Specialist skills load on demand.

**Copy-Paste Prompt:**
```text
Use anti-slop-engineering in onboarding mode to bootstrap this new repo. Create a
thin AGENTS.md (stack, commands, context-loading order) and a CLAUDE.md pointing to
it, a minimal .engineering/ (INDEX, GLOSSARY, CODING_STANDARDS, OWNERSHIP,
invariants/registry with 2-3 starters), a 7-section PR template, Issue labels, and
a minimal CI workflow (ci-cd-and-automation). No empty placeholder files.
```

**Personas:** none (no code to audit yet).

**Done Looks Like:**
- Green CI on commit #1
- Thin, synchronized `AGENTS.md` and `CLAUDE.md`, PR template, and lean `.engineering/`
- Skills discovered in Claude Code and/or Antigravity

---

# PART F — SHIP

## Scenario 20: Preparing an Existing Project for Release

**Situation:** Launch is in **2 weeks**. The audit (S15) found 15 items: 1 critical IDOR (P0), 1 urgent email-verification feature (P0), 6 approved fixes (P1), and 8 nice-to-haves (P2). Stakeholders keep adding "quick ideas."

**Skill Chain:**
```text
planning-and-task-breakdown ──► anti-slop-engineering (full P0 / focused P1)
  ──► observability-and-instrumentation ──► shipping-and-launch (+ /ship-check fan-out)
```

**Steps:**
1. **Lock the scope:** milestone `v1.0 Launch Gate` = **8 Issues** (2 P0 + 6 P1). All P2s and every new idea go to `v1.1 Post-Launch`, each with a reason.
2. **2-week schedule:**
   ```text
   Days 1–3   Risk burn-down: P0 IDOR (full) + API/RLS gaps (Track A, backend)
              ∥ email-banner UI contract + checkout focus trap (Track B, frontend)
   Days 4–7   P0 email verification (full), SSE fix + LCP image (focused)
   Day 8      HARD FEATURE FREEZE
   Days 9–11  Full regression + E2E, re-run security/a11y auditors, test rollback
   Days 12–14 shipping-and-launch checklist, alerts live, Go/No-Go, launch
   ```
3. **Disjoint ownership:** Claude Code = Track A (backend/RLS/API), Antigravity = Track B (UI/a11y/browser proof). Every PR proves on clean `HEAD`.
4. **Go/No-Go gate:** 0 open P0s, all 8 Issues closed with evidence, rollback tested, migrations verified on a staging clone, alerts active, and a **human release owner signs off**.

**Copy-Paste Prompt:**
```text
Use planning-and-task-breakdown to turn the audit into a 2-week release plan:
v1.0 milestone with only the 2 P0s + 6 approved P1s, everything else deferred to
v1.1 with reasons. Schedule P0s first, a hard freeze on Day 8, regression and
re-audit on Days 9-11, and Go/No-Go on Days 12-14 with shipping-and-launch and
observability-and-instrumentation. Mark each Issue full (P0) or focused (P1) mode
and assign disjoint file ownership per track.
```

**Personas:** `security-auditor`, `test-engineer`, `code-reviewer` for the final `/ship-check`; targeted re-checks by `accessibility-auditor` and `web-performance-auditor`.
**Don't:** run `code-simplification` on unrelated modules right before launch.

**Done Looks Like:**
- Frozen `v1.0` with 8 closed, verified Issues and 8 explicitly deferred to `v1.1`
- Tested rollback, live observability, and a signed Go/No-Go report

---

## Quick Index: Scenario → Skills → Command → Personas → Mode

| # | Scenario | Key Skills | Command | Personas | Mode |
|---|---|---|---|---|---|
| 1 | Join a repo | `context-engineering`, `anti-slop-engineering` | — | — | `onboarding` |
| 2 | Assess architecture | `code-review-and-quality` (+ security/perf/a11y) | `/review` | reviewer, security, test (+ perf, a11y) | Assessment |
| 3 | Obsidian → Git + Issues | `documentation-and-adrs`, `context-engineering` | — | — | `onboarding` |
| 4 | Conflicting docs | `doubt-driven-development`, `documentation-and-adrs` | — | — | `focused` |
| 5 | Claude Code + Antigravity | `context-engineering`, `git-workflow-and-versioning` | — | opt. reviewer | `focused` / `full` |
| 6 | Vague idea → spec | `interview-me`, `idea-refine`, `spec-driven-development` | `/spec` | opt. security | Define |
| 7 | Spec → plan | `planning-and-task-breakdown` | `/planer` | opt. test | Planning |
| 8 | Improve architecture | `doubt-driven-development`, `api-and-interface-design`, `documentation-and-adrs` | — | opt. reviewer | Assessment → `full` |
| 9 | DB schema + RLS | `security-and-hardening`, `test-driven-development` | `/build` | **security** | `full` |
| 10 | Shared API contract | `api-and-interface-design`, `deprecation-and-migration` | `/build` | opt. reviewer | `full` |
| 11 | Hard bug | `debugging-and-error-recovery`, `observability-and-instrumentation` | `/test` | opt. test | `focused` |
| 12 | Cross-layer feature | `incremental-implementation`, `frontend-ui-engineering`, `capacitor-mobile` | `/build` | reviewer, security, test | `full` |
| 13 | Evaluate a library | `source-driven-development`, `documentation-and-adrs` | — | opt. security | Assessment + ADR |
| 14 | Large refactor | `test-driven-development`, `code-simplification`, `doubt-driven-development` | `/code-simplify` | opt. reviewer, test | `full` / `focused` |
| 15 | Pre-launch audit | `code-review-and-quality`, `security-and-hardening`, `performance-optimization`, `accessibility-engineering` | `/review` `/a11y` `/webperf` | **all 5** | Assessment |
| 16 | Invariants | `anti-slop-engineering`, `constraint-driven-development` | `/constraints` | **security** | `full` |
| 17 | Large feature (Anti-Slop) | `anti-slop-engineering` + build loop | `/build` → `/ship-check` | reviewer, security, test | `full` |
| 18 | ADR conflict | `doubt-driven-development`, `documentation-and-adrs` | — | opt. security | `full` |
| 19 | New repo system | `anti-slop-engineering`, `ci-cd-and-automation`, `git-workflow-and-versioning` | `/constraints` | — | `onboarding` |
| 20 | Release prep | `planning-and-task-breakdown`, `shipping-and-launch`, `observability-and-instrumentation` | `/ship-check` | `/ship-check` fan-out | `full` P0 / `focused` P1 |

### Golden Rules
- **Assessment never edits code.** Fixes come later, each in its own mode.
- **Never skip Prove.** Evidence must come from a clean `HEAD`.
- **Humans own** Accepted Risks, Active invariants, and ADR supersessions. Agents never approve themselves.
- **Supersede ADRs; never delete them.**
- **Keep refactors and behavior changes in separate PRs.**
- **Personas never call personas.** Fan out in parallel and merge in the main agent.
- **Go parallel only on disjoint files after interfaces are frozen.**
