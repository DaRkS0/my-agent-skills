# PR Templates & Opt-In `.engineering/` Vault Specification

Templates for proportional pull request bodies (`Template 3A` for `focused` changes, `Template 3B` for `full` changes), issue bodies (`Template 3C`), and the opt-in, Obsidian-compatible `.engineering/` knowledge vault.

## Persistence & Signal Rules

1. **Opt-In Vault Footprint:** Commit vault foundations (`INDEX.md`, `ARCHITECTURE.md`, `OWNERSHIP.md`, `invariants/`, `changes/`) only when they already exist or the user opts in through `/onboard`; per-work records (`decisions/`, `intent/`, `plans/`, `artifacts/`) follow the knowledge map in any repository the user owns. In repositories the user does not own, commit no `.engineering/` files: emit `Template 3A` or `Template 3B` directly and link existing repository files (`CONSTRAINTS.md`, the repository's own decision records, `GLOSSARY.md`, `CODING_STANDARDS.md`) so every link in the PR resolves.
2. **Signal-Only Sections:** Include optional subsections (`Requirement Changes`, `Unresolved Questions`, `Decisions / Risks` in `focused` mode, or `Argue` dispute tables) only when they carry real entries. Omit empty placeholders and boilerplate tables.
3. **Link Formatting by Surface:**
   - **Inside `.engineering/` notes:** Use Obsidian wikilinks (`[[DEC-001-timeout-policy]]`, `[[INV-001-http-timeouts]]`) for graph navigation and backlinks.
   - **Inside GitHub / GitLab PR bodies:** Use standard relative Markdown links (`[DEC-001](.engineering/decisions/DEC-001-timeout-policy.md)`) pointing only to tracked files in the repository.
4. **Human Authority on Trade-offs:** Populate `Decided By` with a named `@human-owner` only after that human has actually approved (cite the review, comment, or message); otherwise write `human-review-required`. This applies to every `Accepted Risk`, `Deferred` follow-up, invariant exception, or architectural/product trade-off.

---

## Opt-In `.engineering/` Directory Layout

```text
.engineering/
├── .gitignore                           # Ignores .obsidian/workspace*, artifacts/, and optionally changes/CHG-*.md
├── INDEX.md                             # Navigation map: architecture, glossary, standards, ownership, invariants, decisions
├── ARCHITECTURE.md                      # Repo map: areas, entry files, commands, pitfalls, and how a request flows
├── OWNERSHIP.md                         # Named human owners for domains, invariants, and accepted risks
├── decisions/
│   └── DEC-001-timeout-policy.md        # Durable decisions superseded in place via `## Status` + `superseded_by`
├── intent/
│   └── <topic>.md                       # Confirmed statements of intent
├── plans/
│   └── <feature>.md                     # Plan plus its task checklist
├── artifacts/
│   └── <pr-or-issue>/                   # Gitignored evidence staging (screenshots, evidence.md)
├── invariants/
│   ├── registry.md                      # Proposed / Shadow / Active / Deprecated rules table
│   └── INV-001-http-timeouts.md         # Optional deep-dive note when a rule requires code examples
└── changes/
    └── CHG-20261207-webhook-timeouts.md # Full-mode change record (tracked or gitignored per team preference)
```

**`.engineering/.gitignore`:**
```gitignore
# Personal Obsidian workspace state
.obsidian/workspace*
.obsidian/cache
.trash/

# Local staging folder for per-PR/issue screenshots and Markdown evidence notes (e.g., artifacts/pr-123/ or artifacts/issue-45/)
artifacts/

# Optional: uncomment if the team prefers keeping per-change logs only in Git/PR history
# changes/CHG-*.md
```

**`.engineering/INDEX.md`:**
```markdown
---
id: INDEX
type: index
title: Engineering Knowledge Map
status: active
updated: <YYYY-MM-DD>
---

# Engineering Knowledge Map

Entry map for progressive retrieval. Follow only links relevant to the active task; keep individual `CHG-*` notes in `changes/` out of this index so parallel branches merge cleanly.

## Core Maps
- [[ARCHITECTURE]] — Repo map: areas, entry files, commands, pitfalls, and how a request flows
- [GLOSSARY.md](../GLOSSARY.md) — Canonical domain terms (repository root)
- [CODING_STANDARDS.md](../CODING_STANDARDS.md) — Coding conventions (repository root; quality bar in [CONSTRAINTS.md](../CONSTRAINTS.md))
- [[OWNERSHIP]] — Human owners for domains, invariants, and risk sign-off
- [[registry|Invariant Registry]] — `Proposed`, `Shadow`, `Active`, and `Deprecated` engineering rules

## Active Domains & Key Decisions
- **API & Webhooks:** [[DEC-001-timeout-policy]], `INV-001`
```

---

## Template 1: Full-Mode Change Record (`.engineering/changes/CHG-<id>.md`)

Write this file only in `full` mode inside an onboarded `.engineering/` repository where `changes/` is tracked. Omit `Requirement Changes` and `Unresolved Questions` when none occurred, and collapse `Argue Log` to a single line when no substantive objection arose.

```markdown
---
id: CHG-<YYYYMMDD>-<slug>
type: change
title: "<Short Change Title>"
mode: full
status: intent | verified | approved | deployed
branch: "<branch>"
commit: "<short-sha>"
origin: "<Issue / Ticket / Request>"
owner: "<@human-owner>"
created: <YYYY-MM-DD>
updated: <YYYY-MM-DD>
related:
  - "[[DEC-001-timeout-policy]]"
tags:
  - change
---

# CHG-<id>: <Short Change Title>

## 1. Intent (WHY)
> "<Original user goal in 1–2 sentences using canonical domain terms.>"

### Requirement Changes (include only when scope changed mid-task)
- `<YYYY-MM-DD>` — <what changed and why> (Decided By: `<@human-owner>`)

### Unresolved Questions (include only while open questions remain)
- [ ] <question requiring human resolution>

## 2. Acceptance Criteria (HOW)
- [x] **AC-1:** Given <context>, when <action>, then <observable outcome>. — **PASS**
- [x] **AC-2:** <verifiable behavioral criterion>. — **PASS**

## 3. Argue Log
- **Review mode:** Fresh-context Challenger subagent | Degraded single-agent self-check
- **Context checked:** [GLOSSARY.md](../../GLOSSARY.md), [CODING_STANDARDS.md](../../CODING_STANDARDS.md), [[DEC-001-timeout-policy]], `INV-001`

*(If clean, write one line: `No substantive objections.` Otherwise record genuine disputes below:)*

| # | Disputed Point | Author Position | Challenger Critique | Outcome | Decided By |
|---|---|---|---|---|---|
| 1 | <issue> | <initial design> | <concrete risk or simpler option> | Fixed / Accepted / Accepted Risk / Deferred / Human Decision Required | `Fixed in diff` / `@human-owner` / `human-review-required` |

## 4. Invariants Checked
| Rule ID | Rule | Source | Owner | Status |
|---|---|---|---|---|
| INV-001 | <invariant summary> | `.engineering/invariants/registry.md` | `@owner` | PASS |

## 5. Evidence (on `<short-sha>`)
- **AC-1 / INV-001:** `<exact command or probe>` → **PASS** (`<observed output summary>`)
- **Browser / UI (when UI changed):** Before/after screenshots or DOM snapshot via `browser-testing-with-devtools` / Playwright / Chrome DevTools MCP; console errors: `0`

## 6. Audit Trail
- **Verified Commit:** `<short-sha>` (`git status --short` clean)
- **Human Sign-Off:** `<@human-owner or pending>`
```

---

## Template 2: Durable Decision (`.engineering/decisions/DEC-<NNN>-<slug>.md`)

Every decision in a repository the user owns goes here, onboarded or not (knowledge map rule 1); in a repository the user does not own, follow that repository's own decision convention. There is one `DEC-*` format: the body is the `documentation-and-adrs` decision template, including its `## Status` (`Proposed` until a human accepts, then `Accepted`, `Superseded by DEC-NNN` or `Deprecated`). On top, add the frontmatter below to record who decided and what the record links to. It never repeats the status. To supersede a decision, keep the old file at its original path, set its `## Status` to `Superseded by DEC-NNN` and its `superseded_by` field, and list `supersedes` on the new record.

```markdown
---
id: DEC-<NNN>
type: decision
title: "<Decision Title>"
approval: human-approved | agent-recommended
decided_by: "<@human-owner or human-review-required>"
origin: coding-session | argue-challenge | verification-pivot
created: <YYYY-MM-DD>
updated: <YYYY-MM-DD>
supersedes: []
superseded_by: null
related:
  - "[[CHG-<YYYYMMDD>-<slug>]]"
tags:
  - decision
---

# DEC-<NNN>: <Decision Title>

<Body: the `documentation-and-adrs` decision template, from `## Status` to `## Consequences`.>
```

---

## Template 3A: Compact Focused PR Body

Use for `focused` mode (small bugfixes ≤ ~30 lines and isolated improvements with no architectural or product trade-off). Skip committing `CHG-*.md` and omit `Decisions / Risks` altogether when no trade-off or residual risk exists.

```markdown
## Intent
<1–2 sentences stating why this change exists and which behavior or invariant it restores.>

## Evidence (on `<short-sha>`)
- `<test / lint / typecheck command>` → **PASS** (`<concise observed output>`)
- *(If UI changed)* Embedded before/after screenshots or DOM snapshots (via `engineering-artifacts` branch `?raw=true` links or PR uploads) + live DOM/console check (`0` console/page errors)
- *(If it is the clearest proof)* One item from `references/visual-evidence.md`, usually the before/after behaviour table for a bug fix
- **Invariants:** <applicable rule IDs or standards> → **PASS** *(omit when no repository invariant applies)*

## Merge Danger
**Door:** two-way · **Blast Radius:** <one word, e.g. `isolated`> · **Risk level:** <`exploration`, `routine`, or `critical` (a small fix in auth, payments, data, or security)>

## Decisions / Risks
*(Include only when an accepted risk, deferred item, or human decision exists, or the risk level is `critical`; omit this heading entirely when none apply.)*
- *(Risk level `critical`)* **Merge decision:** a human reads every line and decides the merge (Decided By: `human-review-required`).
- **Needs human sign-off:** <trade-off or residual risk> (Decided By: `human-review-required`, or the approving `@human-owner` once signed off)
  *(Follow with a collapsed decision brief, as in Template 3B.)*
```

---

## Template 3B: Full PR Body

Use for `full` mode (new features, multi-file changes, schema/auth/security/architecture work). Link `.engineering/` files only when tracked in the repository; otherwise link existing `CONSTRAINTS.md` / decision record files or inline the summary so zero broken links appear.

```markdown
*(Large or mixed PRs: open with the review guide from `references/visual-evidence.md#9-review-guide`.)*

## 1. Intent
> <1–2 sentence user or engineering goal using canonical repository terminology.>

*(Schema, flow, state, or structural change: add the matching diagram from `references/visual-evidence.md`, labelled `Intent (drawn from the diff)`, folded in `<details>` when long.)*

## 2. Acceptance Criteria
- [x] **AC-1:** <verifiable behavioral criterion> — **PASS**
- [x] **AC-2:** <verifiable behavioral criterion> — **PASS**

## 3. Decisions
- **Decision 1: <the question, in plain words>?** Recommended: **<option letter and name>**, because <one short reason>. <Link to `DEC-*` or `ADR-*` if tracked.> (Decided By: `human-review-required`)

  <details><summary>Decision brief: <the question, in a few words></summary>

  **Situation.** <What the code does here, in plain words, naming the files or endpoints a reviewer would open.>
  **Before → after.** <Behaviour before this PR → behaviour after it, for the case in question.>
  **Why it matters.** <Who or what is affected, how likely that is today, and what goes wrong if the choice is wrong.>
  **Options.**

  | Option | What happens | Ups | Downs |
  |---|---|---|---|
  | **A. <name>** (what this PR does now) | <result, in one sentence> | <what gets better, for whom> | <what it costs or risks> |
  | **B. <name>** | <result, in one sentence> | <what gets better, for whom> | <what it costs or risks> |

  **Recommendation.** <The option the agent would pick, why its ups are worth its downs, and what changes if the reviewer picks another one.>
  </details>

- **Settled within conventions:** <summary + link if tracked>

## 4. Invariants
| Rule | Source | Owner | Status |
|---|---|---|---|
| `<INV-001 or constraint>` | `CONSTRAINTS.md` / `.engineering/invariants/registry.md` | `@owner` | PASS |

## 5. Evidence (on `<short-sha>`)
- `<exact test / check command>` → **PASS** (`<observed result>`)
- *(If UI changed)* Embedded before/after screenshots or DOM snapshots (plus light/dark, RTL/LTR, or key interactive states when applicable, via `engineering-artifacts` branch `?raw=true` links or PR uploads) + live interaction & console check (`0` console/page errors):
  | Before | After | Dark / RTL *(when applicable)* |
  | --- | --- | --- |
  | ![view-before](<asset-url>) | ![view-after](<asset-url>) | ![view-dark-or-rtl](<asset-url>) |
- *(Schema, contract, or behaviour change)* Generated items from `references/visual-evidence.md`, labelled `Evidence (on <short-sha>)` with the command that produced them: schema dump, captured request/response, before/after behaviour table

## 6. Merge Danger
**Door:** <one-way or two-way> — <how to roll back, or why it cannot be rolled back>
**Blast Radius:** <one word, e.g. `isolated`, `module`, `cross-service`, `all-users`, `consumers`>
**Risk level:** <`exploration`, `routine`, or `critical`> — <what the human reviews at this level>
<Optional: what could break if this is wrong: data loss, consumer breakage, layout shift, mobile regressions, cost spikes.>
*(Migration or multi-deploy change: add the migration safety card and rollout timeline from `references/visual-evidence.md`.)*

## 7. Audit Trail
- **Verified Commit:** `<short-sha>` (`<branch>` → `<base>`)
- **Accountable Owner:** `<@human-owner or human-review-required>`
- *(Optional)* **Regression rate:** <reverted> ÷ <merged> PRs into `<base>` over <window> = <percent>. Count reverts as commits whose subject starts with `Revert "` (`git log <base> --since=<window> --grep='^Revert "' --oneline`). Count merged PRs from the host, not from merge commits, which squash and rebase merges never create and upstream syncs inflate: `gh api "repos/<owner>/<repo>/pulls?state=closed&base=<base>&per_page=100&page=<n>" --jq '[.[] | select(.merged_at != null and .merged_at >= "<window-start>")] | length'`, summed page by page until a page returns fewer than 100. Without host access, fall back to `git log <base> --since=<window> --first-parent --oneline` and say so, since it also counts direct pushes. For how reverts are made, see the `git-workflow-and-versioning` skill. Include it when the team tracks it; a rising rate is a reason to raise risk levels, not a verdict on this PR.
- *(Include only when tracked in Git)* **Change Record:** [`.engineering/changes/CHG-<id>.md`](.engineering/changes/CHG-<id>.md)
```

---

## Template 3C: Issue Body

Use for `issue` mode. Title: the problem or the question in plain words, about 70 characters at most. Leave out `Decisions needed` when there is nothing to decide.

```markdown
## In short
<2–3 short sentences: what is wrong, who it affects, and what you need from the reader.>

## What it looks like
![<what the image shows>](<asset-url>)
*Look at: <the one thing to notice>.*

| When you… | You should get | You get now |
|---|---|---|
| <action or input> | <expected result> | <actual result> |

**See it yourself:** <the shortest steps or command>. Checked on `<short-sha>`.

## Decisions needed

### Decision 1: <the question, in plain words>?

**Situation.** <What happens today.>
**Why it matters.** <Who is affected, how often, and what goes wrong if nobody decides.>

| Option | What happens | Ups | Downs |
|---|---|---|---|
| **A. <name>** | <result, in one sentence> | <what gets better, for whom> | <what it costs or risks> |
| **B. <name>** | <result, in one sentence> | <what gets better, for whom> | <what it costs or risks> |

**Recommendation: <letter>.** <Why its ups are worth its downs, and what would change the advice.>
**To answer:** reply `1A` or `1B`.

## Done when
- [ ] <result someone can check>

## For whoever picks it up
<Files and lines, suspected cause (marked as suspected unless proven), related issues and PRs.>
```

### Decision briefs

Every `human-review-required` item in a PR body, and every open question in an issue, gets a decision brief, so a reader who has not seen the code can still decide:

- **In a PR,** keep the question and the recommended option visible and fold the brief into a `<details>` block under them. **In an issue,** leave the brief unfolded: the decision is why the reader is there.
- Use the labels from the template, in that order. An issue has no change yet, so it drops `Before → after`.
- **One question per brief,** phrased so that picking an option answers it. Give 2–4 real options. Include "leave it as it is" when that is a real choice; in a PR, mark the option it implements now.
- **Every option gets at least one up and one down,** including the one you recommend. Make them concrete ("adds about a day of work", "a second user can still go over the limit"), not "cleaner" or "more complex". Say when a number is an estimate.
- **Always recommend one option,** and say what would change the advice. If a missing fact blocks a recommendation, name that fact and who can supply it.
- **Use simple words and short sentences.** Write for someone who knows the product but not this code: name the page, endpoint, or file, and explain any technical term the first time.
- When words are not enough, add one image, table, or diagram from [visual-evidence.md](visual-evidence.md) showing how the options differ.
- When one decision changes another (choosing B makes a test gap irrelevant), say so in both recommendations.
- When there are more than three decisions, or the briefs would push the body past GitHub's size limit, post them as one PR comment headed `Decisions for review` and link that comment from the Decisions section instead.
- A settled decision needs no brief.

---

## Template 4: Invariant Registry, Ownership & Domain Maps

**`.engineering/invariants/registry.md`:**
```markdown
---
id: INV-REGISTRY
type: invariant
title: Engineering Invariants Registry
status: active
updated: <YYYY-MM-DD>
---

# Engineering Invariants Registry

| Rule ID | Name | Description | Scope | Verification | Provenance | Owner | Severity | Status |
|---|---|---|---|---|---|---|---|---|
| INV-001 | Outbound HTTP timeout | Outbound HTTP calls set an explicit timeout | `src/**` | Deterministic (`scripts/check-timeouts`) | PRs #42, #51, #63 | @owner | Blocker | Active |
| INV-002 | Tenant-scoped queries | Queries scope reads and writes to the authenticated tenant | `src/db/**` | Integration suite + AST rule | Incident #19 | @owner | Blocker | Shadow |
```

**`.engineering/ARCHITECTURE.md`:** the repo map that `/onboard` drafts, in that command's format. If it already exists, keep it and link it from `INDEX.md`; never write a second one.

**`.engineering/OWNERSHIP.md`:**
```markdown
---
id: OWNERSHIP
type: ownership
title: Engineering Ownership Map
status: active
updated: <YYYY-MM-DD>
---

# Engineering Ownership Map

| Area / Asset | Primary Owner | Backup / Team | Accountability Scope |
|---|---|---|---|
| Invariant Registry & Gates | @owner | Platform | Signs off on `Shadow → Active` rule promotions |
| Auth & Data Boundaries | @owner | Backend | Owns `INV-001`, `INV-002`, and security risk sign-off |
```

**Root `GLOSSARY.md` & `CODING_STANDARDS.md`** *(propose only when they do not exist yet; never under `.engineering/`)*: write `GLOSSARY.md` in the entry format from the knowledge map's [Glossary](../references/shared/knowledge-map.md#glossary) section, and `CODING_STANDARDS.md` in the format from its [Coding standards](../references/shared/knowledge-map.md#coding-standards) section.
