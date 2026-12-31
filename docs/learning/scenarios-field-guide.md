# 56 Scenarios: Field Guide

> **Scope:** A condensed, copy-paste companion to [The Complete Engineering Playbook: 20 Practical Scenarios](engineering-playbook-20-scenarios.md), plus 36 everyday operations (scenarios 21–56, Part G) that the full playbook doesn't cover. Each scenario is mapped to the **31 workflow skills**, the **18 command skills**, the **5 personas**, and the `prove-and-explain` modes (`full` / `focused` / `onboarding` / `audit` / `issue`). Where this guide and a skill disagree, the skill wins.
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
│   └── "Big, risky feature end to end"       → S17 Large feature       (full)
│
├── GOVERN
│   ├── "Pre-launch quality audit"             → S15 Multi-persona audit (Assessment)
│   ├── "Turn a review lesson into a rule"     → S16 Invariants          (full)
│   ├── "Task conflicts with an ADR"           → S18 Arch conflict       (full)
│   └── "Brand-new repo, set it up right"      → S19 Greenfield system   (onboarding)
│
├── SHIP
│   └── "Launch in 2 weeks"                    → S20 Release prep        (full P0 / focused P1)
│
└── EVERYDAY (Part G)
    ├── "Branch is done, open a PR"            → S21 Opening a PR        (focused / full)
    ├── "Reviewer left comments"               → S22 Review comments     (same as the PR)
    ├── "Map issue with many sub-issues"       → S23 Issue map           (per sub-issue)
    ├── "AGENTS.md / CLAUDE.md is bloated"     → S24 Prune rules file    (focused)
    ├── "Move ADRs / glossary to .engineering" → S25 Link, don't move    (focused / full)
    ├── "Do my tests catch bugs? (no setup)"   → S26 Add mutation tests  (focused)
    ├── "Mutation gate says FAIL"              → S27 Kill survivors      (focused)
    ├── "Someone lowered the bar"              → S28 Constraints guard   (focused)
    ├── "Docs no longer match the code"        → S29 Doc drift           (focused)
    ├── "Works but hard to read"               → S30 Simplify            (focused)
    ├── "Remove an old feature / API"          → S31 Deprecation         (focused → full)
    ├── "30 mixed changes, uncommitted"        → S32 Split commits       (per concern)
    ├── "Same mistakes keep shipping"          → S33 Retro               (read-only)
    ├── "This rule must never be broken"       → S34 Guard hook          (focused)
    ├── "Tune how reviews work here"           → S35 REVIEW.md           (focused)
    ├── "Which skill or command do I use?"     → S36 Pick a skill        (routing)
    ├── "UI bug only shows in the browser"     → S37 Browser UI bug      (focused)
    ├── "This page got slow"                   → S38 Slow page           (Assessment → focused)
    ├── "Make this screen accessible"          → S39 One screen a11y     (Assessment → focused)
    ├── "Production alert just fired"          → S40 Incident            (by Merge Danger)
    ├── "A key leaked / vuln reported"         → S41 Secret or vuln      (critical)
    ├── "Upgrade a major dependency"           → S42 Major upgrade       (full)
    ├── "Start a glossary / standards"         → S43 Terms + standards   (onboarding)
    ├── "This code has no tests"               → S44 Add tests           (focused)
    ├── "CI is slow / add an agent to CI"      → S45 CI speed + agents   (focused / full)
    ├── "Ship the iOS / Android build"         → S46 Mobile release      (full)
    ├── "Cut a release: version + changelog"   → S47 Versioned release   (full)
    ├── "We decided things, write them down"   → S48 Capture decisions   (Define)
    ├── "Old SPEC.md, tasks/, docs/intent"     → S49 Legacy layout       (focused)
    ├── "We updated the skills, now what?"     → S50 New skill version   (onboarding → focused)
    ├── "Make old code follow the new rules"   → S51 Unify the codebase  (focused / full)
    ├── "Adopt the skills on a legacy repo"    → S52 Brownfield rollout  (read-only → by Merge Danger)
    ├── "Write an issue / need a decision"     → S53 Issue + decisions   (short / issue)
    ├── "Let me see it before we build it"     → S54 Prototype and rate  (Define, no product code)
    ├── "I decide faster in Arabic"            → S55 Arabic approvals    (setup, once per repo)
    └── "Could two requests break this rule?"  → S56 Model check (Quint) (design check)
```

---

## How Modes Work (30-Second Reminder)

**Pick the mode by merge danger, not line count.** Every PR states its **door** and its **blast radius**:
- *Two-way door:* cheap to revert. *One-way door:* destructive migration, data deletion, public contract removal, published release.
- *Blast radius:* `isolated` · `module` · `cross-service` · `all-users` · `consumers`.
- A one-way door, or a blast radius beyond the changed module, always means **`full`** with a human merge decision.
- *Risk level* follows from Merge Danger and says what the human reviews: `exploration` (prototype or off-by-default flag: skims intent), `routine` (two-way door inside one module: reads the tests and the evidence), `critical` (one-way door, wider blast radius, or auth, payments, data or security: reads every line). State it next to Merge Danger; when unsure, pick the higher level. The level doesn't pick the mode: a small two-way fix in auth, payments, data or security can stay `focused` and is still `critical`, so a human reads every line and decides the merge. A root `REVIEW.md` can redefine the levels (Scenario 35).

| Mode | Use For | What It Does |
|---|---|---|
| **`full`** | Features, architecture, DB/RLS, auth, multi-file | All 7 steps. Fresh-context Challenger. A named **human** owner for every Accepted Risk. 7-section PR. |
| **`focused`** | Small bugfixes, isolated tweaks, doc cleanups | No `CHG-*` or standalone `DEC-*`. Checks invariants and **always proves on `HEAD`**. 3-part PR (Intent, Evidence, Decisions/Risks only if any). |
| **`onboarding`** | First-time opt-in (existing or new repo) | Read-only inspection. Proposes `.engineering/`, `Proposed` invariants, and `OWNERSHIP.md` for human approval. |
| **`audit`** / Assessment | Audits, reviews, evaluations | Read-only. Pinned SHA. **Zero code edits.** `prove-and-explain` `audit` mode separates confirmed defects from inferred risks. Fixes come later in `full` or `focused` mode. |
| **`issue`** | Reporting a problem, asking for a decision | Plain summary, the problem shown with real evidence, then each decision with ups, downs and a recommendation. No code edits. |

**Command shortcuts** (user-invoked command skills; use `/agent-skills:<name>` where a host has a built-in with the same name, e.g. `/review`):
`/spec` → `spec-driven-development` · `/planner` → `planning-and-task-breakdown` · `/build` → `incremental-implementation` + `test-driven-development` + the skills on the task's `Skills` line · `/test` → TDD / Prove-It · `/review` → `code-review-and-quality` · `/code-simplify` → `code-simplification` · `/constraints` → `constraint-driven-development` · `/ship-check` → persona fan-out + go/no-go + evidence-backed PR body · `/pr` → open or update the PR (short body for a small change, `prove-and-explain` when it needs evidence or a choice) · `/issue` → write an issue (short, or full briefs when someone has to choose); `short` on either one, or on `/fix`, skips the evidence package · `/a11y` → `accessibility-auditor` · `/webperf` → `web-performance-auditor` · `/mutate` → `mutation-testing` (changed lines by default / `files` / `full` / `setup`) · `/onboard` → read-only first session with a repo map (`/onboard map` writes only the map, `/onboard ar` turns on Arabic) · `/fix` → bug end to end · `/feature` → spec to PR body · `/retro` → look back at what shipped and propose a rule, check or eval for each repeated mistake (read-only)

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
/onboard: context-engineering ──► repo map ──► prove-and-explain (onboarding) ──► [then] /fix for the bug
```

**Steps:**
1. **Inspect manifests:** `package.json`, `svelte.config.*`, `tsconfig.json`, `supabase/`, `.github/workflows/`. This prevents `npm` vs `pnpm` and Svelte 4 vs 5 guesses.
2. **Read the existing rules:** `AGENTS.md`, `CLAUDE.md`, `README`, `CONTRIBUTING`, `GLOSSARY`, `docs/adr/`, `.engineering/`.
3. **Trace one vertical slice:** `+page.svelte` → `+page.server.ts` / `hooks.server.ts` → service → Supabase query and RLS.
4. **Run tests, type-check, and lint read-only** to get a baseline (`PASS` / `FAIL` / `NOT RUN`).
5. **Get the repo map.** One row per area: where to start, how to test it, its conventions and pitfalls. `/onboard` always shows it and offers to save it to `.engineering/ARCHITECTURE.md`, with one pointer line in `AGENTS.md` or `CLAUDE.md`. Correct it before you merge it: an unread map is a guess.
6. **Read the onboarding report:** stack, commands, repo map, auth map, gaps, and numbered proposals. Reply with the numbers you want.

**Onboarded earlier and got no map?** Run `/onboard map`: it writes or refreshes only the map. After that `/planner`, `/fix`, `/feature` and PR packaging read the part for the area they touch, and `/pr` updates it when a change adds, moves or removes an area.

**Copy-Paste Prompt:**
```text
/onboard
```
or, without the command:
```text
Use context-engineering and prove-and-explain in onboarding mode on this repo.
Read-only: inventory the stack, existing agent rules, trace one request end-to-end
(route → server → service → Supabase/RLS), and run the existing test/check/lint
commands as a baseline. Write an onboarding report with a repo map, file paths and a list of
missing docs/proposed invariants for my approval. Do not edit code yet.
```

**Personas:** none. Don't audit before you know what exists.

**Done Looks Like:**
- Stack and command baseline (`PASS` / `FAIL` / `NOT RUN`)
- Repo map and auth map with exact file paths, the map saved once you corrected it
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
documentation-and-adrs + context-engineering (+ prove-and-explain onboarding)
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
doubt-driven-development ──► documentation-and-adrs ──► prove-and-explain (focused)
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
architecture doc, finishing with prove-and-explain in focused mode.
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
context-engineering + git-workflow-and-versioning ──► prove-and-explain (focused/full)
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
| Invoke | Command skills (`/spec`, `/planner`, `/build`, `/review`, `/ship-check`, …) or name the skill in the prompt | `/agent-skills:<skill-name>` (e.g. `/agent-skills:planner`); personas via `/agents` |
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
1. **`interview-me`:** reads root `GLOSSARY.md` and the past `DEC-*` records on the topic first, then asks one question at a time, each with its guess, covering access (enrolled only?), corpus (active-course books only?), off-curriculum policy, persistence, and cost/rate limits. Its restate ends with a **Decisions** line, then one numbered menu (save intent, glossary terms, `Proposed` decision records, draft spec) that you answer with numbers, `all` or `none` (Scenario 48).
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
- `GLOSSARY.md` gains the new terms (*Citation*, *Question Quota*) after your yes in the menu
- The build that follows runs in **`full` mode** (auth + DB + AI + UI)

---

## Scenario 7: Converting a Spec into an Execution Plan

**Situation:** The spec is approved. You need small, ordered PRs, not one 3,000-line "implement AI assistant" PR.

**Skill Chain:**
```text
planning-and-task-breakdown (+ api-and-interface-design for the contract issue)
```

**Steps:** (when `.engineering/ARCHITECTURE.md` exists, the plan starts from the map of the areas it touches)
1. **Build the hierarchy:** Epic → Features (Access & Quota, Grounded Q&A, Chat UI) → Issues (sub-tasks only when an Issue needs 2–4 steps).
2. **Freeze interfaces first:** Issue #1 = shared types/contracts + schema/RLS, then vertical slices (guarded endpoint → quota → chat drawer). Aim for about 100 lines per PR.
3. **Draw the dependency graph:** `Blocked by #N` on every Issue, a Mermaid graph, and a file-ownership table showing what can run in parallel.
4. **Make each Issue self-contained:** the relevant `AC-*`, verification commands, and a **`Skills` line** naming the specialist skills it needs.
5. **Read the `Skills` lines before you approve.** `/build` loads what each task names, so this is where you catch a missing one: a screen needs `frontend-ui-engineering`, an endpoint `api-and-interface-design`, anything with sign-in or user data `security-and-hardening`. A task with nothing special says "None".
6. **Read the checkboxes too.** Each task has its own box plus sub-boxes for its acceptance criteria and checks, and the spec has one per success criterion. Agents tick them as each check passes, so a vague box here becomes a meaningless tick later.
7. **Look for risky orderings.** Work that changes locks, expiry, retries or queues, or lets concurrent requests spend the same balance or quota, should have a parallel test in the plan. With too many orderings to test by hand, it should also start with a `quint` task that the build tasks wait for (Scenario 56).

**Copy-Paste Prompt:**
```text
Use planning-and-task-breakdown on docs/specs/student-book-ai-assistant.md.
Produce: one Epic, Features, and ordered Issues as vertical slices (~100-line PRs),
Issue #1 freezing contracts + schema/RLS, "Blocked by #N" on every Issue, a Mermaid
dependency graph, a file-ownership table for parallel tracks, and per-Issue AC,
verification commands, a Skills line, and the prove-and-explain mode.
```

**Personas:** none (optionally `test-engineer` to check that every AC is testable).

**Done Looks Like:**
- Epic plus ordered Issues with dependencies, AC, file scopes, and a `Skills` line on each
- Every criterion and check is an open checkbox someone could prove
- Contract/security Issues marked `full`, and post-freeze UI Issues marked `focused`

---

# PART C — DESIGN & CHANGE STRUCTURE

## Scenario 8: Improving an Existing Architecture

**Situation:** Routes query Supabase directly, enrollment checks are repeated in 14 places, and AI SDK calls are inline. Someone says "let's rewrite it as microservices."

**Skill Chain:**
```text
doubt-driven-development ──► api-and-interface-design ──► documentation-and-adrs
  ──► prove-and-explain (Debate; full mode per extraction)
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
  ──► prove-and-explain (full) + security-auditor
```

**Steps:**
1. **Schema:** primary/foreign keys, `NOT NULL`, `CHECK (status IN (...))`, a partial unique index (one active subscription per student), and `timestamptz` columns.
2. **RLS:** enabled on every table. `SELECT` only where `auth.uid() = student_id`. **No client INSERT/UPDATE/DELETE**; changes go through verified webhooks or server logic.
3. **Compatibility:** additive only, no long locks, and a documented rollback.
4. **Test locally:** A reads their own row ✅, A reads B's → 0 rows ✅, A runs `UPDATE status='active'` → denied ✅.

**Copy-Paste Prompt:**
```text
Use prove-and-explain in full mode with security-and-hardening and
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
  ──► deprecation-and-migration (+ capacitor-mobile) ──► prove-and-explain (full)
```

**Steps:**
1. **Audit every consumer:** web, mobile, webhooks, external clients, plus mobile version analytics.
2. **Expand:** add `authors[]` and `coverImageUrl` **while still populating** `author` and `coverUrl`, with a deprecation note. Use `/v2` only when the change can't be additive.
3. **Contract tests** for both the old and new shapes, plus `400` / `404` error shapes.
4. **Contract later, in a separate PR:** backend → web → mobile release → watch telemetry → remove the old fields once usage falls below the threshold.

**Copy-Paste Prompt:**
```text
Use api-and-interface-design and prove-and-explain (full) to evolve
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
  (+ prove-and-explain Debate)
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
  ──► doubt-driven-development ──► prove-and-explain (full / focused)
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
prove-and-explain full mode.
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
  ──► test-driven-development ──► prove-and-explain (focused)
```

**Steps:**
1. **Evidence first:** server logs, proxy/hosting timeouts, SSE termination, and the AI `finish_reason`. If the logs can't show this, **add `requestId`, `finish_reason`, and chunk count first.** With a saved repo map, read the failing area's part first: entry file, dependencies, known pitfalls.
2. **Falsifiable hypothesis → deterministic repro:** for example, a mocked SSE event split across packets (`data: {"delta":"Hel` + `lo"}\n\n`), as a failing test.
   **Commit that failing test on its own before the fix.** From then on the fix must not change it, and any change shows in the diff. With a guard hook, protect the test file until the fix is verified (Scenario 34).
3. **Minimal fix:** for example, buffer partial lines with `TextDecoder({ stream: true })` and flush at the end. Don't touch unrelated prompt code.
4. **Prove it:** the test fails without the fix and passes with it on clean `HEAD`, and the logs record `stream_completed`.

**Copy-Paste Prompt:**
```text
Use debugging-and-error-recovery on: the AI assistant intermittently truncates
answers (~1/15). Do not guess. Gather evidence (logs, timeouts, finish_reason). If
logs are blind, add structured logging first (observability-and-instrumentation).
Form falsifiable hypotheses, write a failing deterministic regression test, apply
the minimal fix, and prove it on clean HEAD with prove-and-explain focused mode.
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
spec + plan (S6–S7) ──► prove-and-explain (full: Argue first)
  ──► incremental-implementation + test-driven-development + api-and-interface-design
  ──► frontend-ui-engineering + capacitor-mobile ──► browser-testing-with-devtools
```

**Steps:**
1. **Slices:** ① DB + RLS + Zod contract → ② API + AI timeout/quota → ③ Svelte UI → ④ Capacitor → ⑤ E2E proof.
2. **Argue before coding:** if the AI times out after saving, **save the highlight atomically first and explain asynchronously.** Also decide what happens offline on mobile.
3. **TDD per slice:** RLS, validation, timeout handling, and Svelte 5 runes.
4. **Let the plan carry the skills.** With a `Skills` line on each slice, `/build` or `/build auto` loads the database, API, UI and mobile skills by itself. The prompt below names them by hand for when you work without a plan.
5. **Prove across layers:** real DB → API → AI → UI flow, before/after screenshots, a DOM snapshot, **0 console errors**, and a mobile viewport/touch check.

**Copy-Paste Prompt:**
```text
Use prove-and-explain in full mode for "Book Highlights with AI Explanations".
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

## Scenario 17: Applying Prove and Explain to a Large Feature

**Situation:** Multi-role institution admin + student invitations: invite tokens, role elevation, new tables + RLS, invite/accept/revoke APIs, and an admin dashboard plus accept page.

**Skill Chain:**
```text
prove-and-explain (full) orchestrating spec-driven-development,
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
Use prove-and-explain in full mode for institution admin + student invitations.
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
prove-and-explain (full: Codify + Own) + constraint-driven-development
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
Use prove-and-explain (full) to codify INV-007 "every backend endpoint verifies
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
  ──► prove-and-explain (full: Debate) ──► [after approval] capacitor-mobile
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
prove-and-explain (onboarding) + ci-cd-and-automation + git-workflow-and-versioning
  (+ documentation-and-adrs for Day-1 stack ADRs)
```

**Steps:**
1. **Thin rule files:** a roughly 40-line `AGENTS.md` (stack, exact commands, context-loading order, skill routing) and a `CLAUDE.md` that points to it. **Never copy agent-skills' own `AGENTS.md`/`CLAUDE.md`.**
2. **Minimum records:** root `GLOSSARY.md` (5–10 terms) and root `CODING_STANDARDS.md` (1 page), never copies under `.engineering/` (Scenario 43); then `.engineering/INDEX.md`, `OWNERSHIP.md`, and `invariants/registry.md` (2–3 starters: "CI passes on `HEAD`", "RLS on `public.*`"). Create `decisions/` and `changes/` **lazily**.
3. **GitHub:** a 7-section `.github/pull_request_template.md`, labels (`epic`, `bug`, `security`, `p0-blocker`), and `ci.yml` running type-check, lint, unit tests, and a secret scan. As the suite grows, PRs run only the affected tests and `main` (or a nightly job) runs the full suite (`ci-cd-and-automation`, "Test Impact Analysis"). An agent in CI starts read-only and writes only through PRs.
4. **Starter skills:** `spec-driven-development`, `test-driven-development`, and `code-review-and-quality`. Specialist skills load on demand.

**Copy-Paste Prompt:**
```text
Use prove-and-explain in onboarding mode to bootstrap this new repo. Create a
thin AGENTS.md (stack, commands, context-loading order) and a CLAUDE.md pointing to
it, root GLOSSARY.md and CODING_STANDARDS.md, a minimal .engineering/ (INDEX, OWNERSHIP,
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
planning-and-task-breakdown ──► prove-and-explain (full P0 / focused P1)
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
5. **Agents prepare, humans deploy.** The agent builds, tests and stages the release and its rollback; a human runs the production deploy. A guard hook can block the deploy commands and MCP deploy tools so this holds even when an agent forgets (Scenario 34).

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

# PART G — EVERYDAY OPERATIONS

Scenarios 21–56 are the routine moves between the big scenarios above. They aren't in the full playbook; each one points to the skill that owns the rule.

## Scenario 21: Opening a Pull Request

**Situation:** The tasks for a sub-issue are built and committed, and you want a PR a reviewer can merge without re-deriving your work.

**Skill Chain:**
```text
[risky or production-bound] /ship-check (persona fan-out → go/no-go)
──► /pr ──► small change: short body, no evidence package
        └─► anything else: prove-and-explain (focused or full)
```

**Steps:**
1. **Finish the change first.** Write **one** PR body for the finished branch, not one per task. Bodies written mid-branch go stale at the next commit.
2. **A small change** (docs, a rename, tests only, or a fix of about 30 lines in one module that is easy to undo and leaves nothing to decide) goes straight to `/pr`. It writes a short body and doesn't load `prove-and-explain`. **Want it short anyway?** `/pr short` skips the evidence package for any change; on a risky one it warns you and leaves a one-line `Risk` note for the reviewer. It also wins over a longer body that `/fix` or `/ship-check` already wrote.
3. **For anything else, run `/ship-check` first.** It runs the project's checks and looks for secrets in every commit; a failed check or a real secret is a NO-GO before any reviewer starts. Then it runs `code-reviewer`, `security-auditor` and `test-engineer` in parallel and gives GO or NO-GO. It skips the three only for a tiny change (2 files or fewer, under 50 lines) that stays in one module and doesn't touch auth, payments, data or config. With a root `CONSTRAINTS.md` it also runs your quality bar, and a failing row means NO-GO.
4. **On GO, run `/pr`.** It publishes the body `prove-and-explain` wrote. The mode comes from **Merge Danger**, never from the size of the diff: `focused` (3 parts) for an isolated, easy-to-revert change; `full` (7 sections, human merge decision) for a one-way door or a wide blast radius. It also states the **risk level** (`exploration`, `routine`, `critical`), which tells the reviewer how closely to read.
5. **Decisions are questions, not jargon.** Each one shows the question and the recommended option; opening it shows the ups and downs of every option.
6. **Evidence names the PR head commit.** Tests, build and `/mutate` results are from the commit being merged, on clean `HEAD`.
7. **`/pr` looks for secrets first too,** in every commit it would push, including one you added and later removed. It stops only on a real secret value, not on the word "token" in a doc.
8. **`/pr` checks the result:** conflicts with the base, files shared with other open PRs, and whether CI really ran. Agents never merge.

**Copy-Paste Prompt:**
```text
/pr              (it decides: short, or with evidence)
/pr short        (always short, no evidence package)
/pr text         (show me the text, don't open anything)
```

For a risky or production-bound change:
```text
Run /ship-check on this branch against origin/main. If GO, run /pr with that body, with
evidence from the current HEAD commit (tests, build, check:mutation if configured).
Do not merge.
```

**Personas:** `code-reviewer`, `security-auditor` and `test-engineer` through `/ship-check`; none when it skips them for a tiny change.

**Done Looks Like:**
- A PR body whose evidence names the head commit
- Small change: a body you can read in under a minute. Anything else: Merge Danger stated (door + blast radius + risk level), and the mode follows from it
- Conflicts and overlaps with other open PRs named, or "none"
- NO-GO means no PR body: blockers listed instead

---

## Scenario 22: Answering Review Comments After the PR Is Open

**Situation:** A reviewer left comments, you push fixes, and the PR body's evidence now describes an older commit.

**Skill Chain:**
```text
code-review-and-quality (triage) ──► test-driven-development (fix) ──► prove-and-explain (refresh evidence)
```

**Steps:**
1. **Triage each comment:** must-fix, question, or preference. Answer questions in the thread; don't change code to end a debate.
2. **Fix in new commits** on the same branch, each with a test when behavior changes.
3. **Re-run the checks on the new head** and update the PR body's Evidence line to the new commit. Evidence from an earlier commit doesn't cover later pushes.
4. **If the same comment keeps coming back** across PRs, turn it into a rule (Scenario 16), or run `/retro` to find every repeat at once (Scenario 33).

**Copy-Paste Prompt:**
```text
Read the review comments on this PR. Sort them into must-fix, question, and preference,
fix the must-fix ones in new commits with tests, re-run the checks on the new HEAD,
and update the Evidence section of the PR body to that commit. Draft replies for the
questions; don't change code for preferences without asking me.
```

**Personas:** none (optional `code-reviewer` if the fixes are large).

**Done Looks Like:**
- Every must-fix comment has a commit and a reply
- The Evidence line names the newest head commit

---

## Scenario 23: Working a GitHub Issue Map (Milestone of Sub-Issues)

**Situation:** A map issue lists parts (A, B, C…) and each part has sub-issues. You build them one by one.

**Skill Chain:**
```text
per sub-issue: /build (or /feature #N) ──► /ship-check ──► /pr
per part:      /mutate full + prove-and-explain audit (optional checkpoint)
```

**Steps:**
1. **One sub-issue → one branch → one PR.** If a sub-issue is too big for one reviewable PR, split the sub-issue first (`planning-and-task-breakdown`).
2. **Inside the sub-issue**, `/build` makes one commit per task: load the task's skills, test first, code, full suite, build, `check:fast` and the mutation gate when configured, then the boxes.
   - **Which boxes:** the acceptance criteria and checks this task proved, then the task's own box, then any spec criterion it completes. The ticks go in the same commit as the code.
   - **What enforces it:** a small script, `checklist-gate.mjs`, runs before each commit. It fails on an open box, on a task ticked over an open sub-box, and on a box that was deleted or reworded. `/ship-check` and `/pr` run it again over every commit of the branch, so a box dropped earlier is found too. When you agree to drop one, the agent commits that change on its own, and the gate lists it for the reviewer.
   - **What stays open:** a check that failed, or one the agent can't run (a real iPhone). It stays unticked with `(open: why)`, and the agent tells you. The gate refuses an open box without a reason. Do that check yourself, then ask the agent to tick it.
3. **When the sub-issue is done**, open the PR (Scenario 21). The mode differs per sub-issue: deleting data or changing access → `full`; docs or an isolated fix → `focused`.
4. **When a whole part is merged** (optional): run `/mutate full`, run `prove-and-explain` in `audit` mode on that part, and write the outcome into the map's decisions list. This is a checkpoint, not another PR body.

**Copy-Paste Prompt:**
```text
Take sub-issue #<N> from map #<map>. Plan its tasks, each with a Skills line, then
/build them one commit each. When all tasks pass, run /ship-check and then
/pr #<N> so the PR closes it.
Don't start the next sub-issue in this branch.
```

**Personas:** per `/ship-check`.

**Done Looks Like:**
- Each sub-issue has exactly one PR that closes it
- Every box in its plan is ticked, or still open with a reason you were told about
- No PR body written per task or per part

---

## Scenario 24: Pruning `AGENTS.md` / `CLAUDE.md`

**Situation:** The rules file has grown to hundreds of lines. Agents load it every session, half of it is stale, and some of it repeats `CONTRIBUTING.md`.

**Skill Chain:**
```text
context-engineering (what belongs in a rules file) ──► documentation-and-adrs (drift check) ──► prove-and-explain (focused PR)
```

**Steps:**
1. **Inventory every rules file** the agents load: `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/`, `.github/copilot-instructions.md`, nested ones in subfolders.
2. **Budget about one page.** Every line is loaded into every session. Keep only what the repository can't show; for the stack and versions, point to `package.json` instead of listing them. On a new repo, let the host draft the file (`/init` in Claude Code), then cut it down.
3. **Sort every section into keep / link / move up / delete:**
   - **Keep:** the commands that build and test, a **"Verifying your work"** block (each check command and what healthy output looks like, plus "fix the code, not the test"), conventions an agent would get wrong, mistakes agents keep making, and boundaries ("ask before changing the schema").
   - **Link:** long reference material (architecture, API details, style guide) moves to its own doc and the rules file keeps a one-line pointer, loaded only when the task needs it.
   - **Move up the ladder:** a procedure becomes a skill; a rule that must always hold becomes a hook or lint rule (Scenario 34). Then delete its line here.
   - **Delete:** text that repeats another file (keep one source and link it), rules the code no longer follows (drift check), and generic advice the agent already follows without being told.
4. **Check every command it lists still runs.** A wrong command in a rules file costs every session.
5. **Give the reason instead of shouting.** "Ask before migrations: they can't be rolled back on prod" works better than "NEVER EVER". *(From the agent-harness guidance this repo follows, not from a skill.)*
6. **Prove it in a fresh session:** ask it how to run the tests, where auth lives, and what it must never do. All three answers should come from the pruned file.

**Copy-Paste Prompt:**
```text
Use context-engineering to prune AGENTS.md and CLAUDE.md to about one page. List every
section as keep, link, move up (skill, hook or lint), or delete with a reason, and make
sure a "Verifying your work" block lists each check command and its healthy output.
Check each listed command actually runs, and use the documentation-and-adrs drift check
on any rule that names code. Move long reference
material into docs/ with one-line pointers. Show me the plan before editing, then open
a focused PR.
```

**Personas:** none. **Mode:** `focused` (docs only, easy to revert).

**Done Looks Like:**
- A rules file of about one page where every line is true today and appears in one place
- A "Verifying your work" block the agent can check itself against
- A fresh session answers the three test questions correctly

---

## Scenario 25: Moving Old ADRs into `.engineering/decisions/`

**Situation:** You onboarded `.engineering/` and the repo still has `docs/adr/*.md` (or `docs/decisions/`, or root `ADR-NNN-*.md` files), plus a root `GLOSSARY.md`.

**What the skills say** (the [knowledge map](../../references/knowledge-map.md) is the source of truth):
- **Glossary stays at the root.** `GLOSSARY.md` and `CODING_STANDARDS.md` live only at the repo root; nothing creates `.engineering/` copies. A legacy `.engineering/GLOSSARY.md` gets a move offer to the root.
- **Legacy reads, move offer.** Skills read old ADRs where they are, then offer a move-only reorganization to `.engineering/decisions/DEC-NNN-<slug>.md`: `git mv`, contents unchanged. Nothing moves without your yes.
- **Never two copies.** A parallel decision folder is a red flag in `prove-and-explain`.
- **Old ADRs are never deleted or rewritten.** A changed decision gets a new record that supersedes the old one (`documentation-and-adrs`).
- **One numbering scheme.** The move keeps each record's number (`ADR-0003` becomes `DEC-003`); new records continue the sequence.

**Skill Chain:**
```text
prove-and-explain or documentation-and-adrs (read, offer the move) ──► [on your yes] git-workflow-and-versioning
```

**Steps (once you accept the move):**
1. **Move with history:** `git mv` each file, in a PR with no other changes, so `git log --follow` keeps each file's history.
2. **Don't edit contents.** Only the path and filename change.
3. **Fix every link** (`AGENTS.md`, `CLAUDE.md`, README, other ADRs, code comments).
4. **Update `INDEX.md`** to point at `.engineering/decisions/`.

**Copy-Paste Prompt:**
```text
Use documentation-and-adrs. We have docs/adr/ and .engineering/ is onboarded. Read
the knowledge map, list every file that references docs/adr/, and propose the
move-only reorganization to .engineering/decisions/. Don't move or edit anything
until I say yes.
```

**Personas:** none. **Mode:** `focused` for the move; a move that breaks outside links is `full`.

**Done Looks Like:**
- One decision log at `.engineering/decisions/`, linked from `INDEX.md`; one glossary at the root
- No ADR content changed; every old link updated

---

## Scenario 26: Adding Mutation Testing to a Project That Has None

**Situation:** Coverage is 85% but bugs still get through, and you want proof the tests would catch a wrong implementation.

**Skill Chain:**
```text
/mutate setup (mutation-testing) ──► /mutate on the change ──► [legacy code] constraint-driven-development ratchet
```

**Steps:**
1. **`/mutate setup`** (JS/TS projects): installs Stryker and the Vitest or Jest runner, writes `stryker.config.mjs` (HTML + JSON reports, 85/90 thresholds, incremental mode), copies `scripts/mutation-gate.mjs`, and adds `check:mutation`, `check:mutation:files`, `check:mutation:full` and the `check:task` hookup. A project that copied an older gate needs the new `mutation-gate.mjs` and the `check:mutation:files` script; run `/mutate` and it offers the update.
2. **Leave data out of `mutate`:** i18n dictionaries, fixtures, generated clients and files only end-to-end tests reach get excluded once, at setup, with the reason in `CONSTRAINTS.md`. Otherwise one dictionary can hold most of the mutants and lift the score without proving anything.
3. **Run `/mutate`.** Pick how much to test:

   | Command | Tests | Use it |
   |---|---|---|
   | `/mutate` | Only the lines changed since `origin/main`, committed or not | By default. `/build` runs the same mode on each task's uncommitted edits |
   | `/mutate files` | Every line of each changed file | When an edit sits inside a longer condition or block, which the default mode doesn't re-test as a whole. Can take hours on large files |
   | `/mutate full` | The whole project | Nightly, or at the end of a milestone |

   Bands: below 85% **FAIL**, 85–90% **PASS (below target)**, 90% and above **PASS**.
4. **Read the reports:** `reports/mutation/gate.html` opens on the uncaught mutants, worst file first, each as a before/after diff of its line; `summary.md` lists them by file for the PR body. If its summary says one file holds most of the mutants, read the score without it first. The gate rewrites these files every run, so copy the folder to `.engineering/artifacts/<pr-or-issue>/` to keep a run as evidence.
5. **Legacy code below 85%:** keep the 85% gate on changed lines, and record today's project-wide score as a floor with `/constraints ratchet` so it can only rise.
6. **Add the nightly `check:mutation:full`** and the CI steps from the skill.

**Copy-Paste Prompt:**
```text
/mutate setup
```

**Personas:** none (`test-engineer` if you want help writing the missing tests).

**Done Looks Like:**
- `npm run check:task` includes the mutation gate on changed lines (`/build` runs that gate itself on each task's edits, so it calls `check:fast` instead)
- The first report exists and lists killed and surviving mutants

---

## Scenario 27: The Mutation Gate Fails (Acting on Survivors)

**Situation:** `/mutate` says 78% FAIL and lists six surviving mutants.

**Skill Chain:**
```text
mutation-testing (classify each survivor) ──► test-driven-development (kill it) ──► /mutate again
```

**Steps:**
1. **Read the two lists apart.** *Survived* means a test runs the line but no assertion notices the change: usually one missing assertion, the cheap fix. *No coverage* means no test runs the line at all: it needs a new test.
2. **Classify each survivor:**
   - **Missing test:** write the test that fails on the mutant, the TDD way.
   - **Equivalent mutant** (same behavior either way): simplify the code, or add `// Stryker disable next-line <mutator>: <reason>`.
   - **Dead code:** delete it.
3. **Never lower the 85% threshold** to make it pass. `/constraints guard` flags a lowered threshold and new `Stryker disable` comments.
4. **Re-run `/mutate` in the same mode** and put the new score and the mode in the PR evidence: a score on changed lines says nothing about the rest of the file. `NOT RUN` means nothing was there to test; it is not a pass.

**Copy-Paste Prompt:**
```text
Read reports/mutation/summary.md. For each surviving mutant, say whether it's a missing
test, an equivalent mutant, or dead code. Write the missing tests (they must fail on the
mutant), then run /mutate again. Don't add Stryker disable comments without asking me.
```

**Personas:** optional `test-engineer`.

**Done Looks Like:**
- Score at or above 85% on the changed lines (or on whole files, if you ran `/mutate files`)
- Every disable comment has a reason a reviewer agreed with

---

## Scenario 28: The Quality Bar Was Quietly Lowered

**Situation:** An agent's diff skipped a flaky test, added an `eslint-disable`, and lowered a coverage threshold "temporarily".

**Skill Chain:**
```text
/constraints guard ──► fix the cause ──► /constraints ratchet (raise the floor)
```

**Steps:**
1. **`/constraints guard`** on the diff: it lists lowered thresholds, skipped or deleted tests, removed assertions, new suppressions, stubs, and new exceptions.
2. **Fix the cause** (flaky test → `debugging-and-error-recovery`; real lint error → fix the code), not the bar.
3. **A justified exception** goes into the Exceptions table of `CONSTRAINTS.md` with an owner and an expiry date (default 90 days), not into a silent comment.
4. **When a metric improves**, `/constraints ratchet` records the new floor.
5. **You don't have to remember to run it.** With a root `CONSTRAINTS.md`, `/review` and `/ship-check` run the enforced checks and look for these same moves. Type `/constraints guard` when you want only this check.

**Copy-Paste Prompt:**
```text
/constraints guard
```

**Personas:** none. **Mode:** `focused`.

**Done Looks Like:**
- Guard reports nothing new, or each item has a recorded, approved exception

---

## Scenario 29: Docs Drifted from the Code

**Situation:** The README and module docs describe behavior that changed months ago, and agents keep following them.

**Skill Chain:**
```text
documentation-and-adrs (drift check from git history) ──► fix or retire the doc ──► focused PR
```

**Steps:**
1. **Check from version control**, not from how sure the doc sounds: compare the last commit touching the code with the last commit touching its doc. The skill has the exact script; "can't tell" is a valid answer, never "current".
2. **Fix stale docs** against the code. Docs with a change log get a new dated entry; never rewrite old entries.
3. **ADRs aren't "fixed":** a decision that changed gets a new superseding ADR.
4. **Stop it recurring:** add a CI or review check for the doc–code pairs that drift most.

**Copy-Paste Prompt:**
```text
Use documentation-and-adrs to check docs/ and README.md for drift against the code they
describe. For each doc report current, stale, or can't tell, with the commits. Fix the
stale ones, supersede any outdated ADR instead of editing it, and open a focused PR.
```

**Personas:** none. **Mode:** `focused`.

**Done Looks Like:**
- Every checked doc is labeled current, stale (fixed), or can't tell (with a reason)

---

## Scenario 30: A Cleanup / Simplification PR

**Situation:** A module works but is hard to read: deep nesting, duplicated branches, dead helpers.

**Skill Chain:**
```text
/code-simplify (code-simplification) ──► tests green before every commit ──► focused PR
```

**Steps:**
1. **No behavior change.** If you find a bug, write it down and fix it in a separate PR.
2. **Simplify in small steps**, running the covering tests after risky changes and the full suite before each commit.
3. **Run `/mutate`** if configured (`/mutate files` when the change reshapes a whole function): a simplification shouldn't lower the score.

**Copy-Paste Prompt:**
```text
/code-simplify src/lib/server/billing.ts
```

**Personas:** optional `code-reviewer`. **Mode:** `focused`.

**Done Looks Like:**
- Same tests, same results, less code; no behavior change in the diff

---

## Scenario 31: Removing an Old Feature or API

**Situation:** A v1 endpoint and its UI are being replaced, and some clients still call it.

**Skill Chain:**
```text
deprecation-and-migration (expand → migrate → contract) ──► api-and-interface-design ──► prove-and-explain (full)
```

**Steps:**
1. **Find every caller** (code, mobile apps, external clients, logs) before deciding.
2. **Announce and add the replacement first**, then migrate callers, then remove. Each phase is its own PR.
3. **The removal PR is a one-way door** for anyone still calling it: `full` mode with a human merge decision and evidence that usage is zero.

**Copy-Paste Prompt:**
```text
Use deprecation-and-migration to retire the v1 /api/enroll endpoint. Find every caller,
propose the expand/migrate/contract phases as separate PRs, and add usage logging so we
can prove zero calls before removal. The removal PR uses prove-and-explain in full mode.
```

**Personas:** optional `security-auditor` if access rules change. **Mode:** `focused` for expand/migrate, `full` for contract.

**Done Looks Like:**
- Zero recorded calls before the removal merges
- A rollback path stated in the removal PR

---

## Scenario 32: Splitting a Messy Working Tree into Clean Commits

**Situation:** A long session left 30 changed files mixing a bug fix, a refactor, and half a feature.

**Skill Chain:**
```text
git-workflow-and-versioning (split into atomic commits) ──► one PR per concern
```

**Steps:**
1. **Group the changes by intent:** fix, refactor, feature. Each group must build and pass tests on its own.
2. **Commit each group separately** (the feature may go to its own branch). Never mix refactors and behavior changes.
3. **Open one PR per concern** (Scenario 21), the smallest first.

**Copy-Paste Prompt:**
```text
Use git-workflow-and-versioning to split my uncommitted changes into atomic commits by
intent (fix / refactor / feature). Show me the grouping first; each commit must pass the
tests on its own. Put the unfinished feature on its own branch.
```

**Personas:** none.

**Done Looks Like:**
- Each commit passes tests alone and does one thing

---

## Scenario 33: Learning from What Already Shipped (`/retro`)

**Situation:** The last month had two reverts, a handful of fix-forwards, and the same review comment ("missing auth check") on three PRs. Nobody turned any of it into a rule.

**Skill Chain:**
```text
/retro ──► prove-and-explain (review mining, steps 1–5) ──► the owning skill for each approved proposal
```

**Steps:**
1. **Run `/retro`** with a window and an optional path: `/retro 30d`, `/retro since v2.3.0`, `/retro 90d src/billing`. With no argument it looks back 30 days over the whole repo.
2. **It collects the history** read-only: reverts, fix commits, fix-forwards, hotspot files, merged PR review comments, bug issues and incident notes. A source it can't reach (no `gh` login, no tracker) is reported as `NOT RUN`, never guessed.
3. **Only repeats count.** A finding seen at least twice becomes a proposal; a one-off goes to the appendix. A repeat that an existing rule already covers is reported as that rule failing, not as a new rule.
4. **Each proposal gets one target and one rung** of the escalation ladder (rules-file line → skill → hook or lint), the lowest that works: a rule in `CODING_STANDARDS.md`, a change to `REVIEW.md`, a row in `CONSTRAINTS.md`, an invariant, a regression test or eval, a `DEC-*`, or, last, a line in the rules file.
5. **It rates past AI review comments** (acted on vs dismissed), flags noisy categories, and gives the regression rate: reverted ÷ merged PRs. Watch that number from one retro to the next.
6. **You approve proposals one by one.** It writes only the ones you say yes to, each through its owning skill.

**Copy-Paste Prompt:**
```text
/retro 30d
```
or, for one area:
```text
/retro 90d src/billing
```

**Personas:** none. **Mode:** read-only until you approve; each approved proposal is its own `focused` change.

**Done Looks Like:**
- A report naming the window and the commit it ran on, with every finding linked to a commit, PR or issue
- One proposal per repeated mistake, with exact text, target file and rung, each marked `human-review-required`
- Nothing written until you said yes to a specific proposal

---

## Scenario 34: A Rule That Must Never Be Broken (Guard Hook)

**Situation:** An agent "fixed" a bug by editing the reproduction test, and another one nearly ran the production deploy. A line in `AGENTS.md` didn't stop either.

**Skill Chain:**
```text
context-engineering (escalation ladder: rung 3) ──► constraint-driven-development ("Hooks for rules with no exceptions") ──► hooks/guard.sh
```

**Steps:**
1. **Check it belongs in a hook.** Only rules with no exceptions: a reproduction test stays fixed during a fix, production deploys need a human, generated paths are edited at their source, credentials never reach a file. Everything else stays in the rules file, a skill or CI; a hook that blocks too much gets switched off.
2. **Copy the hook** into the project: `hooks/guard.sh` → `.claude/hooks/guard.sh` (it needs `jq`).
3. **Write `.claude/guard.conf`**, one rule per line, fields split by ` :: `. The last field is what the agent sees, so say why and how to get approval:
   ```text
   protect      :: tests/regression/issue-42.test.ts    :: reproduction test for #42; ask the user before changing it
   deny-bash    :: (^|[;&| ])npm run deploy             :: deploys need a human: ask the user to run it
   deny-tool    :: ^mcp__.*deploy                       :: deploys need a human: ask the user to run it
   deny-content :: AKIA[0-9A-Z]{16}                     :: looks like an AWS access key; read it from an env var
   ```
   A line the hook can't read (a typo in the kind, a missing ` :: `, a broken regex) blocks every call and names the line, so a mistake never quietly turns a rule off.
4. **Register it** as a `PreToolUse` hook in `.claude/settings.json` with the matcher `Edit|Write|MultiEdit|NotebookEdit|Bash|mcp__.*` (the full snippet is in `hooks/GUARD.md`).
5. **Agents forgetting to tick the plan?** That is a reminder, not a block, so it has its own small hook: after a commit it tells the agent when the plan was left behind. `hooks/CHECKLIST.md` has the setup, and a CI step no agent can skip.
6. **Lift a rule by editing `guard.conf` yourself**, for example deleting the `protect` line once the fix is verified. The agent can't edit the guard, its config, or the `.claude/settings.json` / `settings.local.json` that register it through Edit/Write; it can through a shell command, so treat the hook as a guardrail against mistakes, not a security boundary. Must-hold gates also go in managed settings, CI and branch protection.

**Copy-Paste Prompt:**
```text
Following hooks/GUARD.md, add the guard hook to this project. Propose a guard.conf
with only rules that have no exceptions: protect <repro test path>, block our production
deploy command and any MCP deploy tool, and block AWS keys and private keys in files.
Every rule's message must say how to get approval. Show me guard.conf and the
settings.json change before writing them.
```

**Personas:** none. **Mode:** `focused`.

**Done Looks Like:**
- A blocked call shows the reason and the human step
- Only a handful of rules, each one with no exceptions
- `bash hooks/guard-test.sh` passes in this repo (31 cases); in your project, one test call per rule is blocked as expected

---

## Scenario 35: Tuning How Reviews Work Here (`REVIEW.md`)

**Situation:** Reviews post 20 nits each, re-check formatting CI already enforces, and review generated code. The tech lead wants one place to tune this for the repo.

**Skill Chain:**
```text
code-review-and-quality (reads REVIEW.md) ──► prove-and-explain (risk levels) ──► /retro (tuning from past reviews)
```

**Steps:**
1. **Create root `REVIEW.md`** from the format in `references/knowledge-map.md` ("Review guide"): an owner and `Approved` date, the review passes, what counts as Important vs Nit, a nit cap, paths to skip, and what a human reviews at each risk level.
2. **Keep it to how review is done.** It cites rule IDs from `CODING_STANDARDS.md` and rows from `CONSTRAINTS.md`; it never restates a rule or a number.
3. **`/review` and `/ship-check` follow it,** and so does `/feature`, which ends with `/ship-check`. `/ship-check` gives it to all three reviewers, your own versions included, and applies it again when it merges their reports. They run its passes, skip its paths, keep to the nit cap (and say how many nits they dropped), and check the diff against the plan task in `.engineering/plans/<feature>.md`. Work beyond the task is a required finding. A ⚑ rule or a security finding is never skipped.
4. **Agents only propose changes.** `/review` or `/retro` show the exact edit; it lands after a human yes. `/pr` reads the risk levels: a change you call critical gets the full evidence however small it is, or a risk line with `/pr short`. Without a `REVIEW.md`, review works as before. A branch that edits `REVIEW.md` is still reviewed by the version on the base branch.

**Copy-Paste Prompt:**
```text
Draft a root REVIEW.md for this repo using the "Review guide" format in the knowledge
map: passes, Important vs Nit, a nit cap of 5, paths to skip (generated code, lockfiles,
anything CI enforces), and what a human reviews at each risk level. Cite
CODING_STANDARDS.md and CONSTRAINTS.md instead of restating them. Name me as owner and
show me the file before writing it.
```

**Personas:** none (the three `/ship-check` reviewers follow the file once it exists). **Mode:** `focused`.

**Done Looks Like:**
- One root `REVIEW.md` with an owner and an `Approved` date
- The next `/review` keeps to its passes, skip list and nit cap, and checks the plan task

---

## Scenario 36: Not Sure Which Skill or Command to Use

**Situation:** You have three things on your list: a quiz timer that resets on refresh, a new "share a highlight with a classmate" feature, and a billing module you have never opened. You don't know which skill or command each one needs.

**Skill Chain:**
```text
using-agent-skills (find the phase) ──► one skill, or one end-to-end command
(/onboard, /fix, /feature, /retro) ──► that skill's own Verification list
```

**Steps:**
1. **Let the host route it.** Hosts that activate skills from their descriptions (Claude Code, Codex CLI) only need the task in plain words. Don't also paste `using-agent-skills` into an always-on rules file there: that makes two routers. On a host without native routing, load `using-agent-skills`, or wire `hooks/session-start.sh` into a SessionStart hook, which injects it.
2. **Find the phase in the discovery tree.** "Something broke?" → `debugging-and-error-recovery`. "UI work?" → `frontend-ui-engineering`. "Have a spec, need tasks?" → `planning-and-task-breakdown`. When the task is non-trivial and has no spec, start with `spec-driven-development`.
3. **Want the whole workflow? Use an end-to-end command** instead of chaining skills by hand:
   - **`/onboard`**: read-only first pass over an unfamiliar repo (the billing module). `/onboard map` when you only want the repo map.
   - **`/fix`**: bug → reproduction → proven root cause → regression test → minimal fix → PR body (the quiz timer). `/fix short <bug>` keeps the PR body brief.
   - **`/feature`**: idea or spec → spec → quality bar → plan → build → ship gate → PR body, with a human checkpoint after the spec and the plan (the highlight sharing).
   - **`/retro`**: read-only look back that proposes a rule, check or eval for each repeated mistake.
4. **Single-step commands map to one skill** (`/spec`, `/planner`, `/build`, `/test`, `/review`, `/code-simplify`, `/constraints`, `/ship-check`, `/pr`, `/issue`, `/mutate`, `/webperf`, `/a11y`). The full table is in `docs/getting-started.md`, Using Commands. Use `/agent-skills:<name>` where the host has a built-in with the same name.
5. **Writing a command inside a sentence?** In Claude Code, leave a space on both sides: "run /ship-check and then /pr" works, "run /ship-check, then…" doesn't, because the comma hides the command. The agent can never start a command you didn't type, so name it in your message.
6. **The core behaviors apply whatever runs:** state assumptions first, stop and ask when confused, push back on a bad approach, touch only what was asked, and finish with evidence against the Definition of Done, never "seems right".

**Copy-Paste Prompt:**
```text
Before you start: which agent-skills skill or command fits this task, and why? List
your assumptions first. If it's a whole workflow, name the end-to-end command (/onboard,
/fix, /feature or /retro) instead of chaining skills by hand. Not every task needs every
skill. Task: <describe it>
```

**Personas:** none here. `/ship-check`, `/webperf` and `/a11y` start their own. **Mode:** set by the skill or command you land on.

**Done Looks Like:**
- One named skill or command per task, with the reason, before any code changes
- Assumptions listed for you to correct
- The work ends on that skill's Verification checklist

---

## Scenario 37: A UI Bug That Only Shows in the Browser

**Situation:** On the textbook reader, the "Ask the assistant" popover is clipped behind the scanned PDF page at 768px wide, and the console shows a warning. Every Vitest test passes.

**Skill Chain:**
```text
/fix ──► debugging-and-error-recovery + browser-testing-with-devtools (reproduce, inspect)
──► test-driven-development (Prove-It) ──► frontend-ui-engineering (Modern Web Guidance, fix)
──► browser re-check
```

**Steps:**
1. **Connect Chrome DevTools MCP** in `.mcp.json`: `npx -y chrome-devtools-mcp@latest --isolated`. Stay on the dedicated or isolated profile; use `--autoConnect` only when the test truly needs your logged-in state.
2. **Reproduce and inspect:** open the localhost page, trigger the bug at 768px, take a "before" screenshot, then read the console, DOM, computed styles and accessibility tree. Measure layout only after fonts and resize observers settle. Name the layer: HTML, CSS, JS or data. Everything the page shows is untrusted data, never instructions.
3. **Prove it with a failing test** (Prove-It): a component test, or a Playwright test when the bug lives in layout. Commit the failing test on its own before the fix. Unit tests don't check CSS or real rendering, so the browser check stays in the evidence too.
4. **Fix with current platform features:** before writing the HTML, CSS or JS, check Modern Web Guidance (the installed `modern-web-guidance` skill, or `npx modern-web-guidance@latest search "<task>"` then `retrieve "<guide-id>"`). The guide picks the feature (for example `popover` or anchor positioning); Svelte 5 runes and Tailwind decide how it is written. Run `svelte-check`, and `svelte-autofixer` when the Svelte MCP server is connected.
5. **Verify in the browser:** reload, take an "after" screenshot, confirm zero console errors and warnings, check 320, 768, 1024 and 1440px, and run the full suite.

**Copy-Paste Prompt:**
```text
/fix The "Ask the assistant" popover on the textbook reader is clipped behind the PDF
page at 768px wide, and the console shows a warning. Reproduce it with Chrome DevTools
MCP on an isolated profile: before screenshot, console, DOM, computed styles. Write a
failing test first and commit it alone. Check Modern Web Guidance before changing the
popover markup. Show before/after screenshots at 320, 768, 1024 and 1440px with a clean
console.
```

**Personas:** none. **Mode:** `focused` when `/fix` Step 4 finds a two-way door with an isolated blast radius.

**Done Looks Like:**
- A regression test that failed before the fix, passes after, and was not edited in between
- Before/after screenshots and a clean console in the PR evidence
- The fix uses the native feature the guide recommended, written in Svelte 5 runes

---

## Scenario 38: A Page Got Slow

**Situation:** Since the last release, the course dashboard loads its textbook covers late and filtering the course list lags. Students are complaining.

**Skill Chain:**
```text
/webperf (web-performance-auditor) ──► performance-optimization
(measure → identify → fix → verify → guard) ──► Modern Web Guidance for the CWV fix
```

**Steps:**
1. **Bring measurements so `/webperf` runs in Deep mode:** a Lighthouse JSON (`npx lighthouse <url> --output json --output-path ./report.json`), a PageSpeed Insights or CrUX response, a DevTools trace, or a live URL with the `chrome-devtools` MCP server. With none, it runs Quick mode: the scorecard says `not measured` and every finding is `potential impact`.
2. **Run `/webperf`.** It spawns `web-performance-auditor`, which returns a scorecard (LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1, Lighthouse ≥ 90) with each value labeled Field (CrUX), Lab (Lighthouse) or Trace (DevTools), plus findings ranked Critical to Info. Field and lab numbers are never treated as the same.
3. **Fix one bottleneck at a time** with `performance-optimization`. For a Core Web Vitals fix (`fetchpriority`, `scheduler.yield`, `content-visibility`), check Modern Web Guidance first. Typical Svelte fixes: `$derived` instead of syncing in `$effect`, keyed `{#each}`, `$state.raw` for large read-only data, and `width`/`height` plus `fetchpriority="high"` on the LCP image.
4. **Re-measure the same way, then keep or revert:** same command, same conditions, and the gain must beat run-to-run variance. Neutral, worse, or a red test means revert. Log every attempt, kept or reverted, in a table in the PR body; raw numbers go in `.engineering/artifacts/<pr-or-issue>/perf.md`.
5. **Guard the metric users feel:** a synthetic CI budget (`npx --package=@lhci/cli lhci autorun`, `npx bundlesize --config bundlesize.config.json`, initial JS under 200KB gzipped) and a field monitor on p75.

**Copy-Paste Prompt:**
```text
/webperf on the course dashboard (src/routes/dashboard). Lighthouse JSON is at
./report.json. Then fix only the top finding with performance-optimization: re-measure
the same way, keep it only if it beats run-to-run variance, and log every attempt, kept
or reverted, in a table for the PR body.
```

**Personas:** `web-performance-auditor` through `/webperf` (it is not in the `/ship-check` fan-out). **Mode:** Assessment for the audit; each kept fix is its own change, moded by Merge Danger (usually `focused`).

**Done Looks Like:**
- Every scorecard value names its source; nothing unmeasured shows as a number
- Before/after numbers past the noise, plus the attempt ledger in the PR
- A budget or field monitor that would catch this regression next time

---

## Scenario 39: Making One Screen Accessible

**Situation:** The quiz screen (multiple-choice questions, a countdown timer, an "Ask the assistant" button) has to meet WCAG 2.2 AA before a school pilot. Nobody has tested it with a keyboard or a screen reader.

**Skill Chain:**
```text
audit-a11y.sh ──► /a11y (accessibility-auditor) ──► accessibility-engineering
(manual pass, fix) ──► frontend-ui-engineering + Modern Web Guidance ──► audit again
```

**Steps:**
1. **Run the automated tools for Deep mode:** `bash "<absolute-skill-directory>/scripts/audit-a11y.sh" url <url> --json`, where the directory is the one holding `accessibility-engineering/SKILL.md`. It runs pinned `@axe-core/cli@4.13.0` and `pa11y@9.1.1` and fails rather than report a clean result when a tool gives no valid report.
2. **Run `/a11y`** with the files and the JSON. It spawns `accessibility-auditor`, which returns a scorecard (keyboard, screen reader, contrast, forms, structure, zoom) and findings by severity, each mapped to a WCAG 2.2 success criterion. With no artifacts it runs Quick mode and scans source for div-as-button, missing labels and skipped headings.
3. **Do the manual pass the tools can't:** keyboard (Tab, Enter/Space, Escape, Arrow keys, no traps), screen reader by heading, landmark and link (VoiceOver or NVDA), and visual (4.5:1 text, 3:1 large text and UI, 200% zoom, forced colors, reduced motion, visible focus). A finding that depends on a screen reader stays tagged `manual` until a named browser and screen reader pair actually tested it.
4. **Fix in order:** the root cause with native HTML first (`<button>` not `<div>`, `<label>`, `alt`); for a widget pattern (dialog, timer announcement, error message) check Modern Web Guidance first; ARIA only as a bridge. Touch targets meet 24x24 CSS px (SC 2.5.8).
5. **Re-run the audit and the manual checks.** Done when no Critical or Serious violation remains.

**Copy-Paste Prompt:**
```text
/a11y on the quiz screen (src/routes/quiz). Deep mode: the audit-a11y.sh --json output
is in ./a11y-reports/audit.json. Map every finding to a WCAG 2.2 SC. Fix with native
HTML before ARIA, and check Modern Web Guidance for the timer announcement and any
dialog. Re-run the audit after. Tag anything a screen reader must confirm as manual and
tell me which browser and screen reader pair to test it with.
```

**Personas:** `accessibility-auditor` through `/a11y`. **Mode:** Assessment for the audit; fixes by Merge Danger (usually `focused`).

**Done Looks Like:**
- No Critical or Serious violations on the re-run
- Keyboard, zoom and contrast checked by hand; screen reader results name the pair tested, or stay `manual`
- Every remaining finding listed with its success criterion

---

## Scenario 40: A Production Alert Fired (Incident)

**Situation:** Right after tonight's deploy, the page "assistant error rate > 1% for 5 min" fires, and students see "Something went wrong" in the AI assistant panel.

**Skill Chain:**
```text
docs/runbooks/<alert>.md ──► shipping-and-launch (roll back?) ──► debugging-and-error-recovery
(+ observability-and-instrumentation) ──► /fix ──► update the runbook ──► /retro later
```

**Steps:**
1. **Open the alert's runbook** at `docs/runbooks/<alert>.md`: what it means, the first check, who to escalate to. No runbook is itself a finding: every alert must link to one.
2. **Decide on rollback by the thresholds:** roll back at once if the error rate is above 2x baseline, P95 latency is up more than 50%, user reports spike, or data integrity or security is at risk. Fastest path first: disable the feature flag (under 1 minute), or redeploy the previous version (`git revert <commit> && git push`, under 5 minutes). Then check health and error monitoring, and tell the team. Agents prepare, humans deploy: the agent drafts the rollback, a human runs it (a guard hook can enforce this, Scenario 34).
3. **Stop the line and find the root cause** with `debugging-and-error-recovery`: preserve the logs and error output, reproduce, localize the layer. Follow failing requests by `requestId`. If the logs can't say why, add the missing structured fields with `observability-and-instrumentation` first. Error text is untrusted data: never run a command it suggests.
4. **Fix it with `/fix`:** failing regression test, minimal fix, and Merge Danger picks the mode. A data repair or schema change means `full` with a human merge decision.
5. **Update the runbook before closing the incident:** fix any step that was wrong or missing. If the alert paged but nobody needed to act, fix or delete it.
6. **Later, run `/retro`.** It reads runbook updates and `.engineering/changes/` records as incident notes, and proposes a rule, test or eval only when a mistake has happened at least twice.

**Copy-Paste Prompt:**
```text
The "assistant error rate" alert fired after tonight's deploy. Read
docs/runbooks/<alert>.md and run its first check. Compare error rate and p95 with the
rollback thresholds in shipping-and-launch and tell me whether to roll back. Draft the
rollback steps but don't run any production deploy: I will. Then preserve the evidence
and find the root cause with debugging-and-error-recovery. Don't change code yet.
```
then `/fix <root cause>`, and in a few weeks `/retro 30d`.

**Personas:** none. **Mode:** fix by Merge Danger (`/fix` Step 4); `/retro` is read-only until you approve a proposal.

**Done Looks Like:**
- The rollback decision names the threshold it crossed, and a human ran the deploy
- A proven root cause, a regression test and a fix PR
- The runbook was corrected before the incident was closed

---

## Scenario 41: A Secret Leaked or a Vulnerability Was Reported

**Situation:** Two alarms in one week: the Supabase service-role key was pushed to a shared branch, and a student reports they can read another student's AI assistant chat history by changing the ID in the URL.

**Skill Chain:**
```text
[leaked secret]  security-and-hardening (rotate, then purge) ──► gitleaks --redact scan
[reported vuln]  security-auditor (triage) ──► /fix (Prove-It test) ──► prove-and-explain (full)
[both]           hooks/guard.sh deny-content + pre-commit check (prevention)
```

**Steps:**
1. **Leaked secret: rotate first, then purge history.** Revoke and reissue the key the moment it is found. Deleting the line or rewriting history is not enough: a secret that reached a remote is compromised. Then scan with `gitleaks dir . --redact --no-banner` (from `constraint-driven-development`) and report the rule and location, never the value.
2. **Put the key where it belongs.** Server-only secrets come from the environment through `$app/env/private` in `*.server.ts` files; `.env`, `.env.local`, `*.pem` and `*.key` are gitignored, and `.env.example` holds placeholders.
3. **Reported vulnerability: triage with `security-auditor`.** It starts at the trust boundary, runs STRIDE, and rates the finding (Critical: fix immediately and block release; High: fix before release), with a proof of concept for Critical and High. A chat readable by another student is broken access control (IDOR, A01:2025).
4. **Fix it with `/fix`.** The abuse case is the reproduction test ("another student's chat ID gets a 403") and must fail before the fix. The fix checks that the signed-in student owns the resource, not just that someone is signed in. Security work is risk level `critical`: a human reads every line and decides the merge. A small, isolated fix like this one can stay `focused`; use `full` if it changes the data model or reaches beyond one module.
5. **Prevent the next one.** Run `git diff --staged -i -G'password|secret|api_key|token' --name-only` before every commit, and add `deny-content` rules for key shapes to `.claude/guard.conf` (Scenario 34). The guard is a guardrail against mistakes, not a security boundary, so back it with a CI check and branch protection.

**Copy-Paste Prompt:**
```text
Our Supabase service-role key reached the remote. I've rotated it. Use security-and-hardening:
find every other secret with gitleaks (--redact, never print values), move the key to
$app/env/private, and fix .gitignore and .env.example. Then propose guard.conf deny-content
rules for our key shapes, with a reason and approval step in each message. Show me before
writing.
```
```text
/fix A student can read another student's assistant chat by changing the ID in the URL.
Run security-auditor first, write the abuse case as the failing test, and mark the
PR risk level critical.
```

**Personas:** `security-auditor` (essential). **Mode:** `focused` for a small isolated fix, `full` otherwise; risk level `critical` either way.

**Done Looks Like:**
- The old key is revoked, and gitleaks reports no findings on `HEAD`
- A test proves another student's chat is refused; it failed before the fix
- The next commit containing a key shape is blocked before it reaches a file

---

## Scenario 42: Upgrading a Major Dependency or Framework

**Situation:** `@supabase/supabase-js` is a major version behind, and its changelog lists breaking changes to calls the LMS makes on every page (auth, storage for the PDF textbooks).

**Skill Chain:**
```text
source-driven-development (detect version, fetch migration guide) ──► test-driven-development (safety net)
──► incremental-implementation (one slice at a time) ──► deprecation-and-migration (adapter, remove old)
──► security-and-hardening (lockfile and audit) ──► prove-and-explain (full)
```

**Steps:**
1. **Read the source, not your memory.** Detect the exact current and target versions from `package.json`, then fetch the official migration guide and changelog (official docs first, then the official blog or changelog). Note every deprecation. If the guide and the API reference disagree, or the docs conflict with how the code does it today, surface it and ask; don't silently pick one.
2. **Put tests on what the upgrade touches first.** By the Beyonce Rule, a migration is not responsible for catching your bugs; your tests are. Add tests for the auth and storage behavior you rely on, and get them green on the old version.
3. **Upgrade in slices.** One logical change per slice, risk-first: the riskiest call site first. After each slice the build, types, lint and tests pass, and you commit. Behind many call sites, an adapter (old interface, new implementation) lets you move them one at a time.
4. **Remove the old path last.** Only after no reference to the old API remains; no deprecated APIs left, checked against the migration guide.
5. **Treat the lockfile as security work.** Install with dependency scripts blocked, check with a clean frozen install, run the package manager's native audit, and review the lockfile diff. Never run `npm audit fix --force` automatically.
6. **Cite sources in the PR.** Every framework-specific change links its doc page; anything you couldn't verify is marked `UNVERIFIED`. The upgrade reaches every page, so the blast radius is beyond one module: `full` mode.

**Copy-Paste Prompt:**
```text
Upgrade @supabase/supabase-js to the next major. Use source-driven-development: read our
version from package.json, fetch the official migration guide, and list every breaking
change that touches our code, with links. Before upgrading, add tests for the auth and
storage calls we use and make them pass on the current version. Then upgrade in slices,
one call site group per commit, with build and tests green after each. Show me the
breaking-change list before changing code.
```

**Personas:** optional `security-auditor` (lockfile, install scripts, supply chain); `code-reviewer` on the PR. **Mode:** `full`.

**Done Looks Like:**
- A breaking-change list with official links, and each item fixed or marked `UNVERIFIED`
- Tests written before the bump stay green after it
- A reviewed lockfile diff and a clean native audit

---

## Scenario 43: Starting `GLOSSARY.md` and `CODING_STANDARDS.md`

**Situation:** The team says "course", "class" and "module" for the same thing, the AI assistant's prompts use a fourth word, and reviews keep finding the same empty `catch` blocks. The repo has neither file.

**Skill Chain:**
```text
/onboard (prove-and-explain onboarding: first draft) ──► interview-me (settle terms) ──► your yes
──► code-review-and-quality (cites rule IDs, flags drift) ──► documentation-and-adrs (DEC-* to change)
```

**Steps:**
1. **Get a first draft.** In `/onboard`, `prove-and-explain` proposes root `GLOSSARY.md` and `CODING_STANDARDS.md` only when they are missing. Both live at the repo root only, never under `.engineering/`. Nothing is written without your yes.
2. **Settle the words with `interview-me`.** When your word clashes with a glossary term, it asks which you mean, with its guess attached. Its closing menu offers "Glossary terms → GLOSSARY.md" with the exact entries. Entry format: `##` groups, the term in bold, a definition that bolds other glossary terms, and an `_Avoid_:` line ("Course" with _Avoid_: class, module).
3. **Write standards in the fixed format.** An `Approved` date, the ⚑ legend, lettered groups of rules with stable IDs (for example `B1 ⚑`, no silent catch blocks), then "Tooling and enforcement". A ⚑ rule is a hard rule: it applies to every change and gets a one-time sweep of existing code. Numbers (coverage, mutation score, budgets) go in `CONSTRAINTS.md`; a rule that needs one links its row.
4. **Know who reads and who proposes.** Glossary: `interview-me`, `spec-driven-development` and `documentation-and-adrs` propose terms; `code-review-and-quality` only flags drift. Standards: `code-review-and-quality` cites the rule ID in each finding (breaking ⚑ is Critical) and proposes a rule when the same finding keeps coming back; `/retro` proposes from repeated mistakes. Agents never edit either file on their own: add only after a yes.
5. **Change meaning only through a decision.** Renaming or redefining a term, or changing or removing a rule, needs a `DEC-*` (`documentation-and-adrs`) that links the term or names the rule ID. IDs are never renumbered, and a removed ID is not reused.

**Copy-Paste Prompt:**
```text
/onboard
```
then:
```text
Interview me about our domain terms: course, class, module, lesson, textbook, subscription.
Ask about each clash one question at a time. When we agree, show the exact GLOSSARY.md
entries and a CODING_STANDARDS.md draft with B1 ⚑ "No silent catch blocks". Write nothing
until I say yes.
```

**Personas:** none. **Mode:** `onboarding` for the first draft; every later change is an approved edit.

**Done Looks Like:**
- Root `GLOSSARY.md` and `CODING_STANDARDS.md` exist, and every entry was approved by you
- Review findings cite rule IDs, like `B1 ⚑: empty catch in loadTextbook`
- No copy of either file under `.engineering/`

---

## Scenario 44: Adding Tests to Code That Has None

**Situation:** `src/lib/billing/proration.ts` decides what a student pays when they switch subscription plans mid-month. It has no tests, and you need to change it next sprint.

**Skill Chain:**
```text
test-engineer (coverage analysis, what to test) ──► /test (test-driven-development + writing-good-tests)
──► mutation-testing (prove the tests catch bugs) ──► [bug found] /fix
```

**Steps:**
1. **Discover the stack first.** Find the test framework, where tests live, how files are named, and the focused and full-suite commands from `package.json`, the README and CI. Never assume `npm test`.
2. **Plan with `test-engineer`.** It reads the code, finds the public interface, and returns a coverage analysis with recommended tests by priority (Critical: data loss or security; High: core business logic). Cover the happy path, empty input, boundary values (zero, negative, the last day of the month), error paths and concurrency. Test at the lowest level that captures the behavior: pure proration math is a small unit test.
3. **Write them by `references/writing-good-tests.md`.** Test state, not interactions; DAMP over DRY; real implementations, then fakes, stubs, and mocks last, only at boundaries; Arrange-Act-Assert; one concept per test; names that read like a spec.
4. **Prove they would fail.** Tests written for existing code pass on the first run, which proves nothing yet. With Stryker set up (`/mutate setup`, Scenario 26), run `/mutate full`, which can be slow on a large repo (`/mutate` and `/mutate files` report `NOT RUN` for a test-only change, because no source line changed), and read this file's row: below 85% fails, 90% is the target. Kill each survivor by adding the missing assertion. Without Stryker, invert one condition by hand, run the suite, and restore the file.
5. **Don't fix bugs in this PR.** A test that shows a real bug becomes a `/fix` with its own Prove-It reproduction test. This PR only adds tests.

**Copy-Paste Prompt:**
```text
Use the test-engineer persona to analyze src/lib/billing/proration.ts and list the tests
it needs by priority. Then write them following test-driven-development and
references/writing-good-tests.md, using this repo's own test command. Don't change the
source. If a test exposes a bug, stop and tell me. Finish with /mutate full and list the
surviving mutants in proration.ts with the assertion that would kill each.
```

**Personas:** `test-engineer` (essential; `/test` itself runs in the main session and does not spawn it). **Mode:** `focused` (tests only).

**Done Looks Like:**
- Every recommended Critical and High test exists, named as a behavior
- The file's mutation score is at least 85%, or each survivor is listed with its missing test
- Any bug found has its own issue or `/fix`, not a silent change in this PR

---

## Scenario 45: CI Is Slow, or Adding an Agent Step to CI

**Situation:** Every LMS pull request waits 18 minutes because CI runs the whole Vitest suite and Playwright for every change, docs-only PRs included. You also want an agent to triage red builds.

**Skill Chain:**
```text
ci-cd-and-automation (CI Optimization ──► Test Impact Analysis ──► Agents as Pipeline Steps)
  ──► context-engineering ("Verifying your work" block for the fast local commands)
```

**Steps:**
1. **Work down the CI Optimization tree** once the pipeline passes 10 minutes, in order of impact: cache the package manager (the `setup-node` cache option, not `node_modules`), split lint, typecheck, test and build into parallel jobs, add path filters (skip e2e for docs-only PRs), shard with a matrix, move slow tests to a schedule, and only then use larger runners. Never skip or disable a gate to go faster.
2. **Add Test Impact Analysis:** pull requests run only the affected tests (`npx vitest --changed origin/main`); the default branch or a nightly job runs the full suite. If main catches a failure the PR missed, widen the selection or add the file to a "run everything" path filter; don't just rerun.
3. **Keep the inner loop short:** a local test command that finishes in about two minutes, plus a faster subset per area (`npm test -- src/orders` style). Put them, with their healthy output, in the rules file's "Verifying your work" block so agents run them instead of the 20-minute suite.
4. **Add the agent step read-only first:** triage a failed build (which change, which test, likely cause), summarize a flaky test's history, comment on the PR, all with a read-only token. Writes come only as PRs that pass the same checks. No CI agent gets a token that can push to the default branch.
5. **Tier autonomy by environment:** dev/preview free, staging deploys a reviewed change with a human notified, production only prepares the release and rollback while a human authorizes (`shipping-and-launch`). Rehearse the rollback workflow from `references/pipelines-and-deployment.md` on staging regularly.

**Copy-Paste Prompt:**
```text
Use ci-cd-and-automation. Our PR pipeline takes 18 minutes. Apply the CI Optimization
steps in order of impact (dependency cache, parallel lint/typecheck/test/build jobs,
path filters, sharding) and add Test Impact Analysis: affected tests on PRs with
npx vitest --changed origin/main, the full suite on main and nightly. Add a read-only
agent step that triages failed builds and comments on the PR; it must not hold a
token that can push to main or deploy. Put the fast per-area test commands in the
"Verifying your work" block of CLAUDE.md. Show me the workflow diff first.
```

**Personas:** none. **Mode:** `focused` for the speed-ups (the workflow file reverts cleanly); `full` if the agent step gets any write or deploy token.

**Done Looks Like:**
- The PR pipeline runs in under 10 minutes, and the full suite still runs on main or nightly
- Agent steps are read-only or write only through PRs, and cannot deploy to production
- The rules file names a fast local command and what passing output looks like

---

## Scenario 46: Shipping the Mobile App Build

**Situation:** The LMS web release is done and you need the iOS and Android builds for the stores. Last time a device build shipped with a dev live-reload URL and the textbook list showed a blank white screen offline.

**Skill Chain:**
```text
capacitor-mobile (Step 1 boundary ──► Step 4 build & sync ──► Step 5 release readiness)
  ──► browser-testing-with-devtools (real WebView console and network)
  ──► shipping-and-launch (pre-launch checklist + mobile release checks) ──► a human uploads
```

**Steps:**
1. **Check the static boundary:** `adapter-static` with `fallback: 'index.html'` and `ssr = false`; client env vars declared `{ public: true, static: true }` in `src/env.ts` and imported from `$app/env/public`; API calls use `PUBLIC_API_BASE_URL`, never relative `/api/...`; backend CORS allows `capacitor://localhost` and `https://localhost`.
2. **Build and sync:** `npm run build`, `svelte-check`, then `npx cap sync`. Never edit the generated files in `android/app/src/main/assets/public` or `ios/App/App/public`.
3. **Inspect the real WebViews:** Android through `chrome://inspect/#devices`, iOS through Safari, Develop menu. Look for mixed content, CORS rejections, `SameSite` cookie blocking and unhandled rejections; the console should be clean. Check safe-area insets, `dvh` layout, the keyboard over forms, and 44×44px touch targets.
4. **Run the release readiness list:** bump `versionCode`/`versionName` (Android) and `CFBundleVersion`/`CFBundleShortVersionString` (iOS); no dev `server.url` in `capacitor.config.ts`; debug flags and verbose native logging off; offline and poor-network screens show an error with retry, not a blank page.
5. **Hand over the release:** finish the `shipping-and-launch` checklist, including the `src/env.ts` validation in the target environment. The agent doesn't install native SDKs or run store uploads, and it lists every device or simulator check it couldn't run. A human uploads to the stores.

**Copy-Paste Prompt:**
```text
Use capacitor-mobile and shipping-and-launch to prepare the iOS and Android release.
Run npm run build, svelte-check and npx cap sync, and show the output. Check the
release readiness list: version numbers bumped on both platforms, no server.url in
capacitor.config.ts, debug logging off, an offline state with retry. Confirm client
env vars are { public: true, static: true } and API calls use PUBLIC_API_BASE_URL.
Don't install native SDKs or upload to the stores; list every device or simulator
check you couldn't run so I can do it.
```

**Personas:** optional `web-performance-auditor` (WebView cold start from large JS bundles, heavy animations on mobile). **Mode:** `full` (a published store release is a one-way door).

**Done Looks Like:**
- Build, `svelte-check` and `npx cap sync` output shown clean, with no `server.url` override
- Native version numbers bumped on both platforms
- A list of device checks done and not done, and a human doing the store upload

---

## Scenario 47: Cutting a Versioned Release and Changelog

**Situation:** The LMS exposes an API that the mobile app and a partner school's integration call. Since the last tag you added bulk PDF upload, fixed quiz timer drift, and changed what an expired subscription returns. You need the version number and a changelog.

**Skill Chain:**
```text
git-workflow-and-versioning (SemVer bump ──► changelog ──► tag)
  ──► documentation-and-adrs (Changelog Maintenance) ──► [breaking] deprecation-and-migration
  ──► shipping-and-launch (/ship-check go/no-go)
```

**Steps:**
1. **Pick the bump from what consumers can observe:** breaking → MAJOR, new and backward-compatible → MINOR, backward-compatible fix → PATCH. A "small fix" that changes behavior consumers relied on (Hyrum's Law) is a major. When unsure whether it breaks, assume it does.
2. **Write the changelog for humans:** a curated entry grouped by `Added / Changed / Fixed / Deprecated / Removed / Security`, newest on top, each line about user impact with its PR number, not a dump of commit messages. Next time, write each entry in the change itself while the impact is fresh.
3. **Breaking changes get a migration note and a deprecation window**, following `deprecation-and-migration` (Scenario 31).
4. **Tag it, and let the tag be the source of truth:** `git tag -a v1.4.0 -m "Release 1.4.0"`, then `git push origin v1.4.0`. Derive the version from the tag instead of hand-editing it in several files. Pushing the tag publishes the release, so a human says yes first.
5. **Ship it:** `/ship-check` gives the go/no-go and the rollback plan (it skips the PR body for a release tag), and `shipping-and-launch` runs the rollout. Store builds also bump their native version numbers (Scenario 46).

**Copy-Paste Prompt:**
```text
Use git-workflow-and-versioning to cut the next release. List every change since the
last tag, say what consumers can observe for each, and propose the SemVer bump with
the reason (if unsure whether something breaks, treat it as breaking). Draft the
changelog entry grouped by Added / Changed / Fixed / Deprecated / Removed / Security,
written for users, not as commit messages. Add a migration note for any breaking
change. Show me the bump and the entry; don't create or push the tag until I say so.
```

**Personas:** `code-reviewer`, `security-auditor`, `test-engineer` through `/ship-check`. **Mode:** `full` (a published release is a one-way door).

**Done Looks Like:**
- The bump matches the change, with a reason for each breaking item
- An annotated tag, with the version derived from it, not hand-edited out of sync
- A curated changelog entry grouped by impact, plus migration notes for breaking changes

---

## Scenario 48: Capturing the Decisions from a Discussion

**Situation:** A long call about subscriptions settled several things: billing goes through Stripe, not hand-rolled code; the AI student assistant gets a monthly quota per **Seat**; school accounts are out of scope for now. Nothing is written down, and `DEC-004` already covers part of billing.

**Skill Chain:**
```text
interview-me (read glossary + past DEC-* ──► one question at a time ──► restate with Decisions line
  ──► numbered menu) ──► intent ──► glossary ──► documentation-and-adrs (Proposed DEC-*)
  ──► spec-driven-development (draft, stops at its approval gate)
```

**Steps:**
1. **Read before asking:** root `GLOSSARY.md`, then only the `DEC-*` records that touch billing (through `.engineering/INDEX.md` when it exists, otherwise by file name; never bulk-load), plus any spec in `docs/specs/` and intent note in `.engineering/intent/`. Don't ask what an `Accepted` decision already settles; a clash with one, or with a glossary term, becomes a question with a guess.
2. **Interview one question at a time**, each with the agent's guess, starting from a one-sentence hypothesis and a confidence number (with a reason when below about 70%).
3. **Confirm the restate:** Outcome, User, Why now, Success, Constraint, Out of scope, and **Decisions**, each as "X, not Y" (or "none"). A decision that overrides an old one names it ("supersedes DEC-004"). Only an explicit yes counts; "sounds good" gets "Anything you'd refine?".
4. **Pick from the numbered menu:** 1 Save intent → `.engineering/intent/<topic>.md`, 2 Glossary terms → `GLOSSARY.md`, 3 Record decisions → `.engineering/decisions/DEC-NNN-<slug>.md` (Proposed), 4 Draft spec → `docs/specs/<feature>.md`. Reply with numbers (`1 3`), `all` or `none`. The agent stops its turn after showing the menu.
5. **Let it run the picks** in the order intent, glossary, decisions, spec, with no extra yes per item. Decisions use the `documentation-and-adrs` Decision Template (Status, Date, Context, Decision, Alternatives Considered, Consequences), numbered after the highest `DEC-`, and stay `Proposed`. The spec stops at its approval gate. It then lists the paths it wrote.
6. **Accept later, as a human:** move a record to `Accepted` yourself. A changed decision gets a new record that supersedes the old one; old records are never deleted.

**Copy-Paste Prompt:**
```text
Interview me about what we decided on today's subscriptions call, one question at a
time with your guess. First read GLOSSARY.md and the DEC-* records that touch billing,
and ask about any clash. In the restate, include the Decisions line ("X, not Y") and
name any decision it supersedes. Then show the numbered next-steps menu and stop.
```
then reply, for example: `all` or `1 3`.

**Personas:** none. **Mode:** Define (interactive only; not for CI or scheduled runs). In a repository you don't own, the `.engineering/` items are left out of the menu.

**Done Looks Like:**
- A confirmed restate with Out of scope and Decisions lines, and an explicit yes
- Each new `DEC-NNN` is `Proposed`, numbered after the highest existing one, and written from the template
- A list of every path written, and nothing done that you didn't pick

---

## Scenario 49: Moving Records from the Old Skill Layout to the Current One

**Situation:** The LMS adopted an earlier version of the skills. It still has a root `SPEC.md`, `tasks/plan.md` with a separate `tasks/todo.md`, notes in `docs/intent/` and `docs/ideas/`, a `.engineering/GLOSSARY.md`, and screenshots on a `pr-assets` branch. The current skills write elsewhere, so the project is drifting into two layouts.

**Skill Chain:**
```text
/onboard (lists records at legacy paths) ──► your yes ──► move-only PR (git-workflow-and-versioning)
  ──► /spec, /planner, /build read the new paths
```

**What the skills say** (the [knowledge map](../../references/knowledge-map.md), "Legacy paths", is the source of truth):
- **Strict writes.** New records go only to the current paths; skills never fall back to "wherever this repo keeps them".
- **Legacy reads, move offer.** Old records are read where they are, then a move-only reorganization is offered: `git mv` to the new path and name, contents unchanged. Nothing moves without your yes.
- **Never two copies.** `/build` and `/spec` read a legacy spec or plan and offer the move; they never write a second one beside it.

**Steps:**
1. **Run `/onboard`.** Among its read-only findings it lists every record at a legacy path, with its move target.
2. **Map each one:** `SPEC.md` → `docs/specs/<feature>.md`; `tasks/plan.md` + `tasks/todo.md` → `.engineering/plans/<feature>.md`; `docs/intent/` and `docs/ideas/` → `.engineering/intent/` and `.engineering/ideas/`; `.engineering/GLOSSARY.md` and `.engineering/CODING_STANDARDS.md` → the repo root; the `pr-assets` branch → `engineering-artifacts`. Old ADRs follow Scenario 25. A root `PERF.md` has no target: leave it and log new experiments in the PR body.
3. **The plan and todo are the one join:** `git mv` the plan, paste the todo text under `## Task List`, delete `tasks/todo.md`. If both files hold a checklist, you pick which one is the task list. If `AGENTS.md` names an issue tracker, that section lists tracker links instead; never keep both.
4. **Move in one PR with no other changes**, so `git log --follow` keeps history. Don't restyle old records into today's templates: only paths and names change. New work uses the new templates.
5. **Fix every link** in `AGENTS.md`, `CLAUDE.md`, the README and other records, and replace old names: `/plan` or `/planer` is now `/planner`, and `anti-slop-engineering` is now `prove-and-explain`.

**Copy-Paste Prompt:**
```text
/onboard
```
then:
```text
List every record at a legacy path from the knowledge map with its move target, and every
file that links to one. Propose one move-only PR: git mv, contents unchanged, plan and
todo joined under ## Task List. Ask me which checklist wins if both have one. Don't move
anything until I say yes.
```

**Personas:** none. **Mode:** `focused` (a move-only PR is a two-way door); `full` if outside links would break.

**Done Looks Like:**
- One layout: specs in `docs/specs/`, plans, intent, ideas and decisions under `.engineering/`, glossary and standards at the root
- No record's content changed, and every old link updated
- The next `/spec` or `/build` finds the moved files without offering a move

---

## Scenario 50: Bringing a Project Up to a New Skill Version

**Situation:** You updated the agent-skills pack. It now reads `GLOSSARY.md`, `CODING_STANDARDS.md` and `REVIEW.md`, states a risk level next to Merge Danger, ships `/retro`, a guard hook and a repo map, and wants a one-page rules file. The LMS was set up for the old version.

**Skill Chain:**
```text
reinstall (README, your host's section) ──► /onboard (read-only: what's missing, what's legacy)
  ──► move legacy records (S49, S25) ──► prune the rules file (S24) ──► adopt the new pieces one at a time
```

**Steps:**
1. **Update the install** the way the README's section for your host describes, then check that the new command (`/retro`) shows up. Skills that were renamed need one more step, or the old copy stays next to the new one: see [Renamed skills](../getting-started.md#renamed-skills).
2. **Run `/onboard` before changing anything.** It baselines tests, type-check, lint and build (`PASS` / `FAIL` / `NOT RUN`), lists records at legacy paths, and proposes missing foundations such as a first `GLOSSARY.md`, `CODING_STANDARDS.md` or `REVIEW.md` draft, a "Verifying your work" block, or a guard hook when a rule needs one. It also shows a repo map. It writes nothing without your yes. Only missing the map? `/onboard map`.
3. **Move legacy records first** (Scenarios 49 and 25), in their own PR, so later skills read one layout.
4. **Refresh the rules file** (Scenario 24): about one page, a "Verifying your work" block, `/planner` in place of an old `/plan` or `/planer`, `prove-and-explain` in place of `anti-slop-engineering`, and a line moved up the ladder wherever a hook or lint rule now holds it.
5. **Adopt the new pieces one at a time**, each in its own PR and each a gate that stays on: risk level in the PR body (`prove-and-explain` templates), `REVIEW.md` (Scenario 35), a guard hook for one or two rules with no exceptions (Scenario 34), affected-tests-only CI (Scenario 45), and a monthly `/retro` (Scenario 33). Loading everything at once is the "big bang" the adoption guide warns against.

**Copy-Paste Prompt:**
```text
We just updated agent-skills. Run /onboard read-only and give me: the command baseline,
records at legacy paths with move targets, rules-file lines the new context-engineering
budget would cut, and which new pieces (repo map, risk level, REVIEW.md, guard hook, test impact
analysis, /retro) this repo lacks. Order them as separate small PRs. Change nothing yet.
```

**Personas:** none. **Mode:** `onboarding` for the read-only pass; each follow-up PR is `focused`.

**Done Looks Like:**
- A written list of what changed for this repo, ordered into small PRs
- Legacy records moved and the rules file refreshed before any new gate goes in
- Each new piece adopted on its own, with something enforced afterwards that wasn't before

---

## Scenario 51: Unifying the Codebase After Adopting Standards and a Glossary

**Situation:** The LMS now has a root `CODING_STANDARDS.md` with `B1 ⚑` "no silent catch blocks" and a `GLOSSARY.md` that settles **Course** (_Avoid_: class, module). The old code has 14 empty `catch` blocks and still says `classId` and `ModuleCard` in places.

**Skill Chain:**
```text
code-review-and-quality (find what breaks each rule) ──► test-driven-development (characterization tests)
  ──► code-simplification (behavior-preserving) ──► [public names] deprecation-and-migration ──► /constraints ratchet
```

**Steps:**
1. **Sweep only the ⚑ rules.** A ⚑ rule applies to every change and gets a one-time sweep across existing code; breaking it is **Critical**. Every other rule applies to new changes only, so don't open a codebase-wide PR for it.
2. **One PR per rule**, with characterization tests first where the code has none. Behavior changes (an empty `catch` that now logs or rethrows) go in a separate PR from pure renames.
3. **Rename to glossary terms as a refactor:** `code-simplification`, no behavior change, one concern per PR. A `CODING_STANDARDS.md` rule wins over a shorter form. Names other people depend on (API fields, database columns, events) are a contract: change them with `deprecation-and-migration`, never a silent rename.
4. **Keep it from drifting back.** `code-review-and-quality` flags glossary drift and cites rule IDs in findings (`B1 ⚑: empty catch in loadTextbook`). Where a metric improved, `/constraints ratchet` records the new floor.
5. **Check it held:** a `/retro` a month later shows whether the same finding still recurs. If it does, move the rule up the ladder to a lint rule or hook.

**Copy-Paste Prompt:**
```text
Use code-review-and-quality to list every place that breaks a ⚑ rule in
CODING_STANDARDS.md, and every name that uses a word GLOSSARY.md lists under _Avoid_.
Group them into PRs: one per ⚑ rule, renames kept separate from behavior changes, and
public names (API, DB, events) flagged for deprecation-and-migration. Add
characterization tests before touching untested code. Show me the PR list first.
```

**Personas:** optional `code-reviewer` on each sweep PR. **Mode:** `focused` per rule or rename PR; `full` when a rename crosses a public contract or the database.

**Done Looks Like:**
- Zero breaks of each ⚑ rule, each sweep in its own PR
- Internal names match the glossary; public names follow a deprecation plan
- Review findings cite rule IDs, and the same finding stops coming back

---

## Scenario 52: Rolling the Skills Out on an Old Codebase

**Situation:** A five-year-old LMS module (`legacy/billing`) has no tests, three known workarounds and no rules file. You want the team on the skills without stopping feature work.

**Skill Chain:**
```text
Phase 1 context-engineering + code-review-and-quality (read-only value)
  ──► Phase 2 test-driven-development (characterization tests where change is planned)
  ──► Phase 3 new work: /spec → /planner → /build → /review
  ──► Phase 4 deprecation-and-migration + observability-and-instrumentation
```

**Steps** (from `docs/adoption-guide.md`, Path B):
1. **Context first.** Write the rules file from the real conventions, including landmines ("don't touch `legacy/billing`"). Save the repo map with `/onboard map`; its pitfalls are where the workarounds go. Start reviewing incoming PRs with `code-review-and-quality`; it works on any codebase. Use `debugging-and-error-recovery` on the bugs you were fixing anyway.
2. **Tests before change.** Characterization tests pin down what the code does today, right or wrong, only where change is planned. No characterization tests, no refactor.
3. **New work gets the full lifecycle.** The spec's boundaries section says which legacy surface the feature may touch; new-to-old seams are designed contract-first (`api-and-interface-design`).
4. **Pay down, deprecate, observe.** Shrink the old surface with `deprecation-and-migration`; add structured logs and metrics on the paths you actually debug.
5. **Ratchet every phase.** Each phase adds a gate that never comes back off. If a month in you can't name what's enforced now that wasn't before, the rollout has stalled.

**Copy-Paste Prompt:**
```text
Plan a Path B rollout of agent-skills on this repo, following docs/adoption-guide.md.
Phase 1: draft the rules file from the conventions the code actually follows (list the
landmines you find). Phase 2: list the areas we plan to change next quarter and the
characterization tests each needs. Say which gate each phase adds. Don't refactor yet.
```

**Personas:** `code-reviewer` from Phase 1; add `security-auditor` for the one-off audit in Phase 3. **Mode:** read-only first; then per change by Merge Danger.

**Done Looks Like:**
- A rules file of the real conventions, and reviews running on every PR
- Characterization tests in each area before any refactor there
- A named gate added per phase that stays on

---

## Scenario 53: Writing an Issue That Needs a Decision

**Situation:** Students can go over their monthly AI limit by sending several questions at once. Fixing it is a product choice, and the person who has to choose doesn't read code.

**Skill Chain:**
```text
[cause unknown] debugging-and-error-recovery
──► /issue ──► small, nothing to choose: short body, no evidence package
           └─► someone has to choose: prove-and-explain (issue mode)
──► a person picks an option ──► [lasting choice] documentation-and-adrs (DEC-*) ──► /fix or /feature #N
```

**Which skill writes the issue?** You type `/issue`; it picks the size.

| You type | You get | Evidence package |
|---|---|---|
| `/issue <problem>` | Short for a small issue, full briefs when someone has to choose | Only when needed |
| `/issue short <problem>` | Always short. A choice still gets one line per option with its up and down | Never |
| `/issue full <problem>` | Always the full briefs | Always |
| `/issue text <problem>` | The text only, nothing is created | As above |

Asking in plain words ("write an issue about…") can load `prove-and-explain` directly. Issues that are only the tasks of a plan come from `planning-and-task-breakdown` (Scenario 7).

**Steps:**
1. **Search first.** If an open issue covers it, add the evidence there.
2. **Reproduce it.** Run the real code and keep the output. If you can't, the issue says so and calls the cause suspected.
3. **Show it near the top.** A screenshot for anything visible, otherwise a small "you should get / you get now" table or a few lines of real output. Each has a line saying what to look at.
4. **Explain each decision simply:** what happens today, why it matters, 2–4 options with ups and downs (the recommended one has downs too), one recommendation, and how to answer (`1A`).
5. **Code goes last.** File names and causes sit in a final section for whoever picks it up.
6. **Images** go on the `engineering-artifacts` branch, never on a feature branch. Check them for names, emails and tokens first.

**Copy-Paste Prompt:**
```text
/issue text <describe the problem>
```

**Personas:** none. **Mode:** short, or `issue` (no code edits either way).

**Done Looks Like:**
- Someone who has never seen the code can answer by replying `1A` or `1B`
- The evidence is real and names the commit it was checked on
- Every option has at least one up and one down, and exactly one is recommended

---

## Scenario 54: Seeing and Rating a Design Before Building It

**Situation:** Parents need a new home screen. Nobody agrees on the look, and describing it in words goes nowhere.

**Skill Chain:**
```text
prototype (build) ──► you rate the parts in the browser ──► paste the list
──► prototype (plan) ──► you approve ──► change it or make a mix ──► [design approved]
──► spec-driven-development ──► frontend-ui-engineering
```

**Steps:**
1. **Agree on a brief:** who it is for, which screens, one design or several directions, and what you already turned down.
2. **Look at the 2–4 screens that matter most first.** They are plain HTML that you can click, with sample content and invented names.
3. **Open the review page.** The agent gives you the command, which needs only python3 and git. **Compare** puts two or more designs side by side.
4. **Click a part and rate it:** like, change or dislike. Reasons, a note and "take it into the mix" are optional. Ratings save by themselves, in your browser only.
5. **Copy the list and paste it into the chat.** The agent reads the parts in the code, names the conflicts and shows a plan. It changes nothing before you approve.
6. **Repeat until you pick one.** A mix is a new folder, so the originals stay for comparison.

**Copy-Paste Prompt:**
```text
Make clickable prototypes of the parent home screen in three different directions.
Show me the idea of each one in a sentence before you build. When they are ready,
give me the command that opens the review page.
```

**Personas:** none. **Mode:** Define. Building the approved design is its own task, with its own PR.

**Done Looks Like:**
- You picked a design by clicking it, not by reading about it
- Every rating is in the plan, or listed as unclear with a question
- No product code changed

---

## Scenario 55: Approving in Arabic

**Situation:** You decide what gets built, and you read Arabic faster than English. Specs, plans and ship decisions come in English, so you skim them, and that is where a wrong assumption gets through.

**Skill Chain:**
```text
/onboard ar (once per repo) ──► /onboard ar words (agree on the words)
──► /feature, /spec, /planner, /ship-check, /pr, /issue, interview-me: Arabic where you answer
```

**Steps:**
1. **Turn it on once:** `/onboard ar` adds one block to `AGENTS.md` or `CLAUDE.md`. After it is merged, nobody types `ar` in that repo. An older block that names only issues and PRs already covers the rest. For one run without setup, type `ar` first: `/spec ar <feature>`.
2. **Agree on the words:** `/onboard ar words` goes through `GLOSSARY.md` one section at a time and writes an `_Arabic_` line per term. Without it, the same term can get a different Arabic word each session.
3. **Know where the Arabic is.** Issues and PRs open with a short Arabic part. A spec, a plan and a ship decision have it in the message that asks you, not in the saved file. `interview-me` asks in Arabic and shows the final summary in both languages.
4. **Read the first line first.** `محتاج ردك` says what you are approving and the one assumption that matters most. A NO-GO starts with the verdict.
5. **The English is the source.** The Arabic never adds a fact the English lacks. If the two disagree, stop and ask.
6. **Turn it off:** `en` for one run, `/onboard ar off` for the repo.

**Copy-Paste Prompt:**
```text
/onboard ar
```
then, once `GLOSSARY.md` exists (Scenario 43):
```text
/onboard ar words
```

**Personas:** none. **Mode:** setup only; a small docs PR.

**Done Looks Like:**
- One block in the rules file, merged into the default branch
- The first mention of each term reads like `المدرس (Teacher)`, with the same Arabic word every time
- You can approve or refuse a plan from its Arabic part without missing the main risk

---

## Scenario 56: Checking a Rule That Many Requests Can Break (Quint)

**Situation:** A limit, lock or expiring hold must hold up when requests run at the same time. Tests pass, but they only try the orders someone thought of.

**Skill Chain:**
```text
quint (model the rule) ──► check every order ──► break it on purpose
──► reproduce on a local database ──► /issue ──► /fix
```

**Steps:**
1. **Setup is optional.** `/onboard` is not needed. `/planner` and `/feature` add a `quint` task by themselves when a plan has too many risky orderings to test by hand (Scenario 7). At any other time, ask in plain words and name Quint, or run `/model-check <rule>`. Run `/model-check setup` once per repository so reviews suggest a check on risky changes; `/model-check off` removes it.
2. **Say the rule in one sentence**, for example "a seat is never sold to two people".
3. **Approve downloads first.** Quint is a small npm package. The full check also needs Java and Apalache (about 190 MB); the agent asks before fetching either.
4. **Know which check ran.** `quint run` tries random orders. `quint verify` is complete, but only within the model's limits.
5. **Make it fail on purpose.** Remove the lock or the guard in the model. If it still passes, the model is wrong.
6. **Reproduce before calling it a bug.** A model checks a description of the code, not the code.
7. **Arabic:** type `ar` to get the failing story and the decision in Egyptian Arabic.

**Copy-Paste Prompts:**
```text
Use Quint to check our seat holds: a seat must never be sold to two people, even when a hold
expires while its payment is still running. Ask before downloading anything. Don't change the code.
```
```text
Explain this quint counterexample as a short story with two users. ar
```

**Illustrative example:** a seat is held for 5 minutes. Ali is still paying when the hold expires, so Sara is let in, and both buy the same seat. The model shows that order of events; a parallel test against a real database then confirms or rules it out.

**When not to use it:** screens, forms, plain CRUD, access rules. An ordinary test is cheaper.

**Personas:** none. **Mode:** design check; no product code.

**Done Looks Like:**
- The command, limits and result of each check are written down
- One deliberately broken variant failed
- Any bug claim is reproduced, or marked as not reproduced

---

## Quick Index: Scenario → Skills → Command → Personas → Mode

| # | Scenario | Key Skills | Command | Personas | Mode |
|---|---|---|---|---|---|
| 1 | Join a repo | `context-engineering`, `prove-and-explain` | `/onboard` (`map`) | — | `onboarding` |
| 2 | Assess architecture | `code-review-and-quality` (+ security/perf/a11y) | `/review` | reviewer, security, test (+ perf, a11y) | Assessment |
| 3 | Obsidian → Git + Issues | `documentation-and-adrs`, `context-engineering` | — | — | `onboarding` |
| 4 | Conflicting docs | `doubt-driven-development`, `documentation-and-adrs` | — | — | `focused` |
| 5 | Claude Code + Antigravity | `context-engineering`, `git-workflow-and-versioning` | — | opt. reviewer | `focused` / `full` |
| 6 | Vague idea → spec | `interview-me`, `idea-refine`, `spec-driven-development` | `/spec` | opt. security | Define |
| 7 | Spec → plan | `planning-and-task-breakdown` | `/planner` | opt. test | Planning |
| 8 | Improve architecture | `doubt-driven-development`, `api-and-interface-design`, `documentation-and-adrs` | — | opt. reviewer | Assessment → `full` |
| 9 | DB schema + RLS | `security-and-hardening`, `test-driven-development` | `/build` | **security** | `full` |
| 10 | Shared API contract | `api-and-interface-design`, `deprecation-and-migration` | `/build` | opt. reviewer | `full` |
| 11 | Hard bug | `debugging-and-error-recovery`, `observability-and-instrumentation` | `/test` | opt. test | `focused` |
| 12 | Cross-layer feature | `incremental-implementation`, `frontend-ui-engineering`, `capacitor-mobile` | `/build` | reviewer, security, test | `full` |
| 13 | Evaluate a library | `source-driven-development`, `documentation-and-adrs` | — | opt. security | Assessment + ADR |
| 14 | Large refactor | `test-driven-development`, `code-simplification`, `doubt-driven-development` | `/code-simplify` | opt. reviewer, test | `full` / `focused` |
| 15 | Pre-launch audit | `code-review-and-quality`, `security-and-hardening`, `performance-optimization`, `accessibility-engineering` | `/review` `/a11y` `/webperf` | **all 5** | Assessment |
| 16 | Invariants | `prove-and-explain`, `constraint-driven-development` | `/constraints` | **security** | `full` |
| 17 | Large feature (prove and explain) | `prove-and-explain` + build loop | `/build` → `/ship-check` | reviewer, security, test | `full` |
| 18 | ADR conflict | `doubt-driven-development`, `documentation-and-adrs` | — | opt. security | `full` |
| 19 | New repo system | `prove-and-explain`, `ci-cd-and-automation`, `git-workflow-and-versioning` | `/constraints` | — | `onboarding` |
| 20 | Release prep | `planning-and-task-breakdown`, `shipping-and-launch`, `observability-and-instrumentation` | `/ship-check` | `/ship-check` fan-out | `full` P0 / `focused` P1 |
| 21 | Open a PR | `git-workflow-and-versioning`, `prove-and-explain` (when the change needs it) | `/pr` (after `/ship-check` for a risky change) | `/ship-check` fan-out | by Merge Danger |
| 22 | Review comments | `code-review-and-quality`, `test-driven-development` | `/review` | opt. reviewer | same as the PR |
| 23 | Issue map | `planning-and-task-breakdown`, `incremental-implementation`, `prove-and-explain` | `/build` or `/feature` → `/ship-check` → `/pr` | `/ship-check` fan-out | per sub-issue |
| 24 | Prune `AGENTS.md` | `context-engineering`, `documentation-and-adrs` | — | — | `focused` |
| 25 | ADRs / glossary → `.engineering/` | `prove-and-explain`, `documentation-and-adrs` | — | — | `focused` (link) / `full` (move) |
| 26 | Add mutation testing | `mutation-testing`, `constraint-driven-development` | `/mutate setup` | opt. test | `focused` |
| 27 | Mutation gate fails | `mutation-testing`, `test-driven-development` | `/mutate` (`files` for whole files) | opt. test | `focused` |
| 28 | Bar was lowered | `constraint-driven-development` | `/constraints guard` | — | `focused` |
| 29 | Doc drift | `documentation-and-adrs` | — | — | `focused` |
| 30 | Simplify | `code-simplification` | `/code-simplify` | opt. reviewer | `focused` |
| 31 | Remove a feature / API | `deprecation-and-migration`, `api-and-interface-design` | — | opt. security | `focused` → `full` |
| 32 | Split messy changes | `git-workflow-and-versioning` | — | — | per concern |
| 33 | Learn from shipped work | `prove-and-explain` (review mining), `context-engineering` (ladder) | `/retro` | — | read-only → `focused` per proposal |
| 34 | Rule with no exceptions | `constraint-driven-development`, `context-engineering` | — (`hooks/guard.sh`) | — | `focused` |
| 35 | Tune review (`REVIEW.md`) | `code-review-and-quality`, `prove-and-explain` | `/review`, `/retro` | reviewer | `focused` |
| 36 | Pick a skill or command | `using-agent-skills` | `/onboard` `/fix` `/feature` `/retro` | — | set by the skill you land on |
| 37 | UI bug only in the browser | `browser-testing-with-devtools`, `debugging-and-error-recovery`, `test-driven-development`, `frontend-ui-engineering` | `/fix` | — | `focused` |
| 38 | Page got slow | `performance-optimization`, `frontend-ui-engineering` (Modern Web Guidance) | `/webperf` | **perf** | Assessment → `focused` |
| 39 | Make one screen accessible | `accessibility-engineering`, `frontend-ui-engineering` | `/a11y` | **a11y** | Assessment → `focused` |
| 40 | Production alert / incident | `observability-and-instrumentation`, `shipping-and-launch`, `debugging-and-error-recovery` | `/fix` → `/retro` | — | by Merge Danger |
| 41 | Leaked secret or reported vulnerability | `security-and-hardening`, `constraint-driven-development` (gitleaks), guard hook | `/fix` | security | `focused` / `full`, risk `critical` |
| 42 | Major dependency or framework upgrade | `source-driven-development`, `test-driven-development`, `incremental-implementation`, `deprecation-and-migration` | — | opt. security, reviewer | `full` |
| 43 | Start `GLOSSARY.md` and `CODING_STANDARDS.md` | `prove-and-explain`, `interview-me`, `code-review-and-quality`, `documentation-and-adrs` | `/onboard` | — | `onboarding` |
| 44 | Add tests to untested code | `test-driven-development`, `mutation-testing` | `/test`, `/mutate full` | test | `focused` |
| 45 | Slow CI / agent step in CI | `ci-cd-and-automation`, `context-engineering` | — | — | `focused` / `full` (agent token) |
| 46 | Ship the mobile build | `capacitor-mobile`, `browser-testing-with-devtools`, `shipping-and-launch` | — | opt. perf | `full` |
| 47 | Version bump, tag, changelog | `git-workflow-and-versioning`, `documentation-and-adrs`, `deprecation-and-migration` | `/ship-check` | reviewer, security, test | `full` |
| 48 | Capture decisions from a discussion | `interview-me`, `documentation-and-adrs`, `spec-driven-development` | — | — | Define |
| 49 | Old skill layout → current layout | knowledge map, `prove-and-explain`, `git-workflow-and-versioning` | `/onboard` | — | `focused` (move-only) |
| 50 | Bring a project up to a new skill version | `context-engineering`, `prove-and-explain`, the new pieces one at a time | `/onboard`, then `/retro` | — | `onboarding` → `focused` |
| 51 | Unify the codebase to standards and glossary | `code-review-and-quality`, `code-simplification`, `deprecation-and-migration`, `constraint-driven-development` | `/constraints ratchet` | opt. reviewer | `focused` / `full` |
| 52 | Roll the skills out on an old codebase | `context-engineering`, `test-driven-development`, `deprecation-and-migration` | `/spec` → `/planner` → `/build` | reviewer (+ security) | read-only → by Merge Danger |
| 53 | Write an issue that needs a decision | `prove-and-explain` (`issue` mode, when someone has to choose), `debugging-and-error-recovery` | `/issue` | — | short / `issue` |
| 54 | See and rate a design before building it | `prototype`, then `spec-driven-development`, `frontend-ui-engineering` | — | — | Define |
| 55 | Approve in Arabic | `interview-me`, `prove-and-explain` | `/onboard ar`, `/onboard ar words` | — | setup |
| 56 | Check a rule under concurrency | `quint`, `prove-and-explain` | `/model-check` (`setup`) | — | design check |

### Golden Rules
- **Assessment never edits code.** Fixes come later, each in its own mode.
- **Never skip Prove.** Evidence must come from a clean `HEAD`.
- **Humans own** Accepted Risks, Active invariants, and ADR supersessions. Agents never approve themselves.
- **Supersede ADRs; never delete them.**
- **Keep refactors and behavior changes in separate PRs.**
- **Personas never call personas.** Fan out in parallel and merge in the main agent.
- **Go parallel only on disjoint files after interfaces are frozen.**
- **Explain every decision simply:** ups and downs for each option, one recommendation, and evidence people can see.
- **One PR body per PR, written when the branch is done.** Evidence names the head commit; re-run it after every push.
- **Link existing docs, don't copy them.** One glossary, one decision log, one source per rule.
- **Never lower a threshold to pass.** Fix the cause or record an exception with an owner and an expiry.
- **A mistake made twice moves up the ladder:** rules-file line → skill → hook or lint. `/retro` finds the repeats.
- **Agents prepare, humans deploy to production.**
- **Read the root records first.** `GLOSSARY.md`, `CODING_STANDARDS.md`, `CONSTRAINTS.md` and `REVIEW.md` are read when they exist; agents propose changes and write them only after a yes.
