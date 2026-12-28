# Prove and Explain Workflow Protocols

Detailed step protocols for packaging accountable changes and managing an opt-in `.engineering/` knowledge vault. Keep the five accountability dimensions distinct:

| Dimension | Question Answered | Where It Lives (Vault Absent vs. Vault Present) |
|---|---|---|
| **Intent** | Why does this change exist? | Session scratch notes + PR body vs. `changes/CHG-*.md` + PR body |
| **Acceptance Criteria** | What observable behaviors prove completion? | Session scratch notes + PR body vs. `changes/CHG-*.md` + PR body |
| **Invariants** | Which standing engineering rules apply? | `CONSTRAINTS.md` / `AGENTS.md` / `CODING_STANDARDS.md` vs. `.engineering/invariants/registry.md` |
| **Decisions** | Which trade-offs were settled or require human sign-off? | External repo's own decision records + PR body vs. `.engineering/decisions/DEC-*.md` + PR body |
| **Evidence** | What runtime/test output on `HEAD` proves the claim? | PR body attachments & command summaries vs. `changes/CHG-*.md` + PR body |

---

## 1. Repository Reconciliation & Opt-In Vault Persistence

Treat `.engineering/` as an **opt-in** persistence layer rather than an automatic footprint:

1. **Detect existing conventions first:** Inspect the repository for `.engineering/`, `CONSTRAINTS.md` (managed by the `constraint-driven-development` skill), `.engineering/decisions/` or a legacy decision location listed in the knowledge map (managed by the `documentation-and-adrs` skill), `GLOSSARY.md`, `CODING_STANDARDS.md`, `CONTRIBUTING.md`, `AGENTS.md`, and `CLAUDE.md`.
2. **In a repository the user does not own** (external open-source PRs), leave no trace:
   - Hold working notes (`AC-*`, challenge notes, evidence commands) in untracked session scratch space outside the Git working tree.
   - Reuse the repository's native decision records, `CONSTRAINTS.md`, and root glossary/standards files directly.
   - Publish a self-contained PR body with zero unsolicited `.engineering/` files committed and zero links to non-existent `.engineering/` paths.
3. **In a repository the user owns:** write per-work records (decisions, intent, plans, artifacts, specs) at their knowledge-map paths. When the vault foundations exist (or the user opts in through `/onboard`):
   - Start at `.engineering/INDEX.md` (when only the repo map was saved, at `ARCHITECTURE.md`) and progressively load only affected sections of `ARCHITECTURE.md`, root `GLOSSARY.md`, root `CODING_STANDARDS.md`, `invariants/registry.md`, and linked `decisions/DEC-*` notes.
   - Respect `.engineering/.gitignore`: some teams gitignore `changes/CHG-*.md` to keep per-change logs solely in Git/PR history while tracking durable `decisions/DEC-*` and `invariants/registry.md`.
   - Surface any conflict between the requested task and an active invariant, domain term, coding standard, or prior decision before writing implementation code.

---

## 2. Capture — Intent & Behavioral Acceptance Criteria

Record intent and behavioral criteria at the start of the task and refine them inline as facts emerge:

- **Original Intent (WHY):** Capture the user goal, issue context, or bug impact in 1–2 sentences using canonical `GLOSSARY.md` terms. Preserve the initial intent statement intact; if scope shifts mid-task, record a dated `Requirement Changes` entry naming who approved the shift.
- **Acceptance Criteria (HOW):** Write individually verifiable behavioral statements (`AC-1`, `AC-2`, …), using `Given / When / Then` whenever state transitions, boundaries, or error paths matter. Scale criteria to the change: 1–2 criteria for a focused fix, comprehensive criteria for a feature.
- **Ambiguity Escalation:** When product behavior, security boundaries, or public contracts remain underspecified, record explicit `Unresolved Questions` and resolve them with the user before shipping guesses.
- **Glossary Alignment:** Keep code identifiers, test descriptions, and PR prose aligned with canonical repository domain terms throughout execution.

---

## 3. Argue — Fresh-Context Pre-Implementation Challenge

Run an adversarial design challenge before finalizing code in `full` mode (or whenever a change crosses module, schema, auth, or public API boundaries). Follow the `doubt-driven-development` skill protocol:

1. **Extract `ARTIFACT + CONTRACT`:** Package the Intent, Acceptance Criteria, applicable invariants/standards, and proposed design or diff, stripping out the author's persuasive rationale so the reviewer evaluates the artifact on its own merits.
2. **Dispatch by runtime capability:**
   - **Subagent available:** Spawn a fresh-context, read-only Challenger subagent instructed to disprove safety, hunt edge cases, flag `GLOSSARY.md` or `CODING_STANDARDS.md` drift, and propose simpler designs.
   - **Subagent unavailable:** Surface this to the user first and prefer their escalation path. As a last resort only, when the user cannot be reached, run a single-pass self-review with a hard context boundary and label it explicitly as `degraded single-agent self-check` (per the `doubt-driven-development` skill). Present one honest critique block rather than scripting simulated two-agent dialogue.
3. **Record only substantive outcomes:**
   - If the challenge uncovers no real flaw, write one line: `Argue: No substantive objections (<fresh-context subagent | degraded single-agent self-check>).`
   - For each genuine dispute, classify the resolution and record human decision authority:

| Outcome | When to Use | Required `Decided By` Authority |
|---|---|---|
| `Accepted` | Existing proposal holds within established conventions and invariants | Author rationale only when no risk, exception, or trade-off is involved; otherwise `@human-owner` or `human-review-required` |
| `Fixed` | Plan or code updated to eliminate the flaw | Verified in diff and `Prove` step |
| `Accepted Risk` | Known limitation shipped intentionally with bounded blast radius | `@human-owner` (or `human-review-required` until human sign-off) |
| `Deferred` | Valid follow-up scoped out to a tracked issue/task | `@human-owner` + linked issue/follow-up ID (or `human-review-required`) |
| `Human Decision Required` | Product, architecture, security, or invariant exception trade-off | `human-review-required` — highlighted at the top of the PR |

---

## 4. Codify — Invariant Checks & Deterministic Promotion

Reconcile repository quality bars with the `constraint-driven-development` skill (`CONSTRAINTS.md`, linter configs, CI gates, and `.engineering/invariants/registry.md` when present):

### Checking Active Rules on a Change
- Evaluate every applicable invariant against the diff and record `PASS` or `FAIL` with its rule ID, source file, and human owner.
- Fix any `FAIL` before opening the PR, or escalate an explicit exception request marked `human-review-required` to the named rule owner.

### Mining & Promoting Recurring Review Feedback (6-Step Pipeline)
When converting repeated review comments, postmortems, or recurring corrections into standing rules (the `/retro` command runs steps 1–5 over a time window of git history, merged PR reviews and issues):
1. **Mine:** Gather accessible PR review comments, incident notes, or user-supplied excerpts (state clearly when PR history is inaccessible).
2. **Extract:** Isolate concrete, repeatable engineering findings.
3. **Classify:** Bucket each item into `Engineering Rules` (target for invariants), `Bugs / Correctness`, `Architectural / Product Decisions` (route to ADRs / `DEC-*`), `Nice-to-have`, or `Noise`.
4. **Reduce & Merge:** Drop one-off style preferences and combine duplicate findings into one canonical statement.
5. **Distill:** Record `Rule ID`, `Name`, `Description`, `Scope`, `Verification`, `Provenance`, `Owner`, `Severity`, and `Status: Proposed`.
6. **Promote deterministically (`Proposed → Shadow → Active`):**
   - **`Proposed`:** Draft a deterministic check (linter rule, compiler flag, `ast-grep` / Semgrep rule, architecture test, or script) with true-positive and true-negative fixtures.
   - **`Shadow`:** Run non-blocking against real code to measure false positives against the plain-English rule.
   - **`Active`:** Enable blocking enforcement only after the named human owner approves precision. If a rule proves noisy or obsolete later, transition it to `Deprecated` with a reason and date.

---

## 5. Prove — Clean-HEAD Runtime & Static Evidence

Verify every `AC-*` and applicable invariant on a clean working tree matching PR `HEAD` (`git status --short` empty; record `git rev-parse --short HEAD`):

| Change Surface | Required Proof on `HEAD` |
|---|---|
| **Logic / Data / State** | Focused and full automated test suite commands + observed pass counts |
| **Browser / UI / CSS** | Before/after screenshots or DOM snapshots (plus light/dark, RTL/LTR, and interactive states as applicable) embedded in the PR body + `0` console/page errors via `browser-testing-with-devtools`, Chrome DevTools MCP, or Playwright |
| **API / Auth / Webhooks** | Request/response status codes, headers, and payload assertions covering happy and rejection paths |
| **Static / Guardrails** | Type-checker, linter, build, and deterministic invariant script outputs |
| **Performance / DB** | Measured before/after timings, query plans, or bundle deltas |
| **Schema / Flow / Contract / Structure** | The matching diagram or table from `visual-evidence.md` (data model + migration safety card, sequence/state diagram, API contract diff, behaviour table, rollout timeline, review guide), labelled intent or evidence |

- **UI screenshot publishing:** Stage raw binary screenshots and a companion Markdown summary (e.g., `evidence.md` or `README.md` documenting routes, states, and before/after notes) in gitignored scratch space — specifically `.engineering/artifacts/<pr-or-issue>/` (such as `.engineering/artifacts/pr-123/` or `.engineering/artifacts/issue-45/`) in a repository the user owns — and publish the images to the PR body rather than committing binaries into the feature branch (unless the repository versions visual regression snapshots). Push the screenshots to the orphan `engineering-artifacts` branch at the same `.engineering/artifacts/<pr-or-issue>/` path (or use PR attachment uploads), and embed them in `## Evidence` as Markdown image links (`![label](https://github.com/<owner>/<repo>/blob/engineering-artifacts/.engineering/artifacts/<pr-or-issue>/<file>.png?raw=true)`). If a legacy asset branch listed in the knowledge map exists, read it and offer to move its files; publish new images only to `engineering-artifacts`. Do not mark UI visual proof `NOT RUN` when a local dev/preview server and Playwright or DevTools MCP are available.
- Report every check honestly as `PASS`, `FAIL`, or `NOT RUN (<concrete environment reason>)`. Iterate on any `FAIL` before requesting review.

---

## 6. Debate & Own — Human Decisions & Stewardship

Keep humans in control of architecture, product behavior, risk acceptance, and invariant governance:

- **Reconcile with existing ADRs:** Follow the `documentation-and-adrs` skill: write `.engineering/decisions/DEC-<NNN>-<slug>.md` in any repository the user owns; in an external repository, use its own decision convention.
- **Explicit approval state:** Distinguish `approval: agent-recommended` proposals (`Status: Proposed`, `decided_by: human-review-required`) from `approval: human-approved` decisions signed off by a named `@human-owner`.
- **Supersede in place:** Preserve stable GitHub and vault links by keeping older decision files at their original paths; update the old record's `## Status` to `Superseded by DEC-NNN` and its `superseded_by` field to the new decision, and list `supersedes` on the replacement record.
- **Conflict-free `INDEX.md` stewardship:** Update `.engineering/INDEX.md`, `ARCHITECTURE.md`, and `OWNERSHIP.md` only when module boundaries, glossary/standards pointers, active invariants, or durable decisions change. Keep individual `CHG-*` files out of `INDEX.md` so parallel branches merge cleanly.

---

## 7. Onboarding — Bootstrap an Opt-In `.engineering/` Vault

Run `onboarding` mode only when a user explicitly asks to adopt `.engineering/` in a repository:

1. **Inspect stack & boundaries:** Read package manifests, directory layout, build/test scripts, and CI workflows.
2. **Inventory existing governance docs:** Locate `AGENTS.md`, `CLAUDE.md`, `CONSTRAINTS.md`, `CONTRIBUTING.md`, `GLOSSARY.md`, `CODING_STANDARDS.md`, and existing ADRs so `.engineering/INDEX.md` links directly to existing files instead of duplicating them.
3. **Mine accessible review history:** Query recent PR comments (for example via `gh` when authenticated) to surface recurring review rules; if PR history is unavailable, report that clearly and derive candidates from repository configs and user input.
4. **Draft vault foundations:** Propose `.engineering/.gitignore`, `INDEX.md`, `ARCHITECTURE.md` (the repo map `/onboard` drafted; keep an existing one), `OWNERSHIP.md`, `invariants/registry.md` (every mined rule in `Proposed` status with provenance), and root `GLOSSARY.md` / `CODING_STANDARDS.md` when they do not exist yet (never copies under `.engineering/`).
5. **Seed unsettled decisions & shadow checks:** Draft candidate `DEC-*` notes as `Status: Proposed` with `approval: agent-recommended`, and identify deterministic linter or AST checks ready for `Shadow` evaluation.
6. **Pause for human sign-off:** Present the proposed files, candidate rule owners, and verification command inventory to the human team before marking any invariant `Active` or any decision `human-approved`.
