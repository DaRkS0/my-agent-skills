# Spec: Option A knowledge map and host cleanup — V1

Status: implemented (2026-12-16)
Branch: `chore/option-a-knowledge-map` (cut from `origin/main`)
Intent: confirmed in session on 2026-12-16 (interview-me)

## Objective

Every skill, command skill, agent persona, hook, and doc in this repo tells agents to read from and write to **one** layout (Option A below). Today the same kind of record has two or three homes (decisions in `docs/decisions/`, `docs/adr/`, and `.engineering/decisions/`; specs in `SPEC.md`, `docs/SPEC.md`, `spec/`; plans in `tasks/`; evidence in a `pr-assets` branch), so agents scatter files and lose track of them.

Separately, the repo is reduced to the three hosts the maintainer uses: **Claude Code, Google Antigravity (`agy`), and OpenAI Codex**.

Users: the maintainer, plus any Claude Code / agy / Codex session that runs these skills in a project.

The work has two parts that can be checked separately. They share one spec because Part B edits the same files as Part A, and splitting them would mean touching those files twice. The plan may still ship them as two PRs.

- **Part A:** align paths to the Option A map
- **Part B:** remove host-specific material for every host except Claude Code, agy, and Codex

## The canonical map (Option A)

```text
repo-root/
├── AGENTS.md                          # canonical, tool-neutral agent instructions
├── CLAUDE.md                          # thin pointer to AGENTS.md + Claude-only notes
├── GLOSSARY.md                        # canonical domain terms (root only)
├── CODING_STANDARDS.md                # conventions (root only)
├── CONSTRAINTS.md                     # quality bar (constraint-driven-development)
├── docs/
│   └── specs/
│       ├── <feature>.md               # one spec per feature (spec-driven-development, /spec)
│       └── <initiative>/              # only for multi-module work (Phase 0)
│           ├── capability-map.md
│           └── <module-id>.md
└── .engineering/
    ├── .gitignore
    ├── INDEX.md                       # navigation; links root files, never copies them
    ├── ARCHITECTURE.md
    ├── OWNERSHIP.md
    ├── decisions/DEC-NNN-<slug>.md    # ADRs (documentation-and-adrs, anti-slop)
    ├── invariants/registry.md         # + optional INV-NNN-<slug>.md
    ├── intent/<topic>.md              # interview-me
    ├── plans/<feature>.md             # plan + task checklist together (planning, /planer, /build)
    ├── changes/CHG-YYYYMMDD-<slug>.md # anti-slop per-change record
    └── artifacts/<pr-or-issue>/       # screenshots, logs, evidence notes (pr-42/, issue-17/)
```

### Old → new path table (what every skill must change)

| Record | Legacy paths that skills write today | Option A path |
|---|---|---|
| Decisions / ADRs | `docs/decisions/`, `docs/adr/`, `ADR-NNN-*.md` | `.engineering/decisions/DEC-NNN-<slug>.md` |
| Spec | `SPEC.md`, `docs/SPEC.md`, `spec/*` | `docs/specs/<feature>.md` |
| Delta spec | root `SPEC-<change>.md` | `docs/specs/<feature>-<change>.md` with `Delta of: docs/specs/<feature>.md` and `Status:` lines |
| Capability map | `spec/capability-map.md`, `spec/SPEC-<module>.md` | `docs/specs/<initiative>/capability-map.md`, `docs/specs/<initiative>/<module-id>.md` |
| Plan | `tasks/plan.md` | `.engineering/plans/<feature>.md` (`Source spec:` line kept) |
| Task checklist | `tasks/todo.md` | `## Task List` checklist inside `.engineering/plans/<feature>.md`; if `AGENTS.md` names a tracker, that section lists issue links instead |
| Intent | `docs/intent/<topic>.md` | `.engineering/intent/<topic>.md` |
| PR evidence | `pr-assets` orphan branch (`blob/pr-assets/<pr-or-issue>/…`) | local `.engineering/artifacts/<pr-or-issue>/` (gitignored), published on the `engineering-artifacts` orphan branch at the same path (Resolved Decision 1) |
| Glossary / standards | root **or** `.engineering/GLOSSARY.md` / `.engineering/CODING_STANDARDS.md` | root `GLOSSARY.md`, `CODING_STANDARDS.md` only |
| Constraints | root `CONSTRAINTS.md` | unchanged |

### Rules every skill follows

1. **Strict writes.** A skill writes a record only to its Option A path. No "match the repo's existing location" fallback.
2. **Legacy reads, then an offer to move.** If a skill finds a record at a legacy path, it reads it for context and offers a **move-only** reorganization (`git mv` plus renaming to the Option A filename, file contents unchanged). It does not move anything without the user's yes. The move rule lives in one place (see "Single owner" below), and other skills link to it.
3. **Exception for external OSS.** When contributing to a repo the user doesn't own, the existing "leave no trace" rule stays: notes go to scratch, the PR body is self-contained, and no `.engineering/` files are committed.
4. **Progressive loading.** Read `.engineering/INDEX.md`, then `GLOSSARY.md`, then `CODING_STANDARDS.md`, then the affected `DEC-*` / `INV-*`. Never bulk-load.
5. **Single owner.** The map, the old→new table, and the move-only rule live in one canonical reference: `references/knowledge-map.md`. It is synced into skills by `scripts/sync-shared-references.js` like the other shared references. Skills link to it rather than repeating the table.

## Part B: host cleanup

**Remove:**
- `docs/cursor-setup.md`, `docs/copilot-setup.md`, `docs/copilot-cli-setup.md`, `docs/gemini-cli-setup.md`, `docs/windsurf-setup.md`, `docs/opencode-setup.md`, `docs/commandcode-setup.md`, `docs/other-hosts.md`, `docs/comparison.md` (decided 2026-12-16: it was upstream's public comparison page, not relevant to this fork)
- `.opencode/` (a single symlink to `skills/`)
- the README install sections for Cursor, Gemini CLI, Windsurf, OpenCode, GitHub Copilot, Kiro, and Command Code, and the "GitHub Copilot CLI adapter" row in the README adapter table
- the OpenCode framing of `AGENTS.md`. Its section becomes a host-neutral "Skill Execution" section, keeping the intent→skill and lifecycle mappings that agy and Codex also read, and line 3 becomes "Claude Code, Antigravity, and Codex"

**Rewrite** (drop host-specific mentions, keep the content), as needed: `docs/getting-started.md`, `docs/agents.md`, `docs/adoption-guide.md`, `docs/advanced-per-agent-configuration.md`, `docs/developer-onboarding.md`, `CONTRIBUTING.md` (its other-hosts rule), `docs/repo-map.md`, `skills/context-engineering/SKILL.md`, `skills/idea-refine/*`, `evals/README.md`.

**Keep:**
- `.agents/plugins/marketplace.json` (Codex marketplace)
- the root `plugin.json`. It is the **Antigravity** adapter (README adapter table) and the version source of truth for `scripts/validate-versions.js`. (Corrected 2026-12-16: an earlier draft listed it for removal.)
- `docs/antigravity-setup.md`, `docs/codex-setup.md`
- the Gemini CLI / Codex CLI cross-model review options in `skills/doubt-driven-development/SKILL.md` (Resolved Decision 2)
- the uses of these words that aren't about hosts: pagination "cursor", database cursors, and the like. Part B only removes **host install/config** material.

**Gitignore:** `.impeccable/`, `.obsidian/` (local tool state; nothing is deleted).

## Commands

```bash
node scripts/validate-skills.js
node scripts/validate-versions.js
node scripts/validate-reference-links.js
node scripts/sync-shared-references.js            # regenerate after editing references/
node scripts/sync-shared-references.js --check
node scripts/validate-artifact-paths.js
node --test scripts/validate-artifact-paths-test.js scripts/validate-reference-links-test.js scripts/sync-shared-references-test.js scripts/lib/skill-lint-test.js scripts/run-evals-test.js
node scripts/run-evals.js --min-rank1 95
bash hooks/session-start-test.sh
claude plugin validate .
```

## Project Structure (this repo, for this change)

```text
references/knowledge-map.md            → NEW canonical map + old→new table + move-only rule
skills/*/references/shared/            → generated copies (sync script only, never hand-edited)
skills/<skill>/SKILL.md                → path references updated, linking the map
scripts/validate-artifact-paths.js     → allowlist becomes the Option A paths; forbids legacy write targets
docs/learning/playbook/reference/knowledge-architecture.html → becomes the published map (Option A)
docs/specs/option-a-knowledge-map.md   → this spec (dogfoods the new map)
```

Files known to need path edits (from `rg` on `main`): `skills/{spec,planer,build,spec-driven-development,planning-and-task-breakdown,documentation-and-adrs,interview-me,anti-slop-engineering,code-review-and-quality}`, `skills/anti-slop-engineering/references/{workflow-protocols,record-templates}.md`, `skills/onboard/SKILL.md`, `agents/code-reviewer.md`, `evals/cases/{spec-driven-development,planning-and-task-breakdown}.json`, `evals/fixtures/anti-slop-audit/README.md`, `docs/{getting-started,adoption-guide,antigravity-setup,developer-onboarding,repo-map}.md`, `.github/workflows/test-plugin-install.yml`, `scripts/validate-reference-links*.js`, and the learning material that names paths.

## Code Style

Skill prose names the Option A path directly and links the map once, rather than listing alternatives:

```markdown
<!-- before -->
Store ADRs in `docs/decisions/` with sequential numbering (unless the project already uses another location — see above):

<!-- after -->
Store ADRs at `.engineering/decisions/DEC-NNN-<slug>.md` (see [knowledge map](references/shared/knowledge-map.md)). If ADRs exist in a legacy folder, read them and offer the move-only reorganization; never write new ADRs there.
```

Every skill keeps the skill-anatomy sections (Overview, When to Use, Process, Common Rationalizations, Red Flags, Verification). The edits change paths and host mentions only.

## Testing Strategy

- `scripts/validate-artifact-paths.js` is the regression guard. Its allowlist becomes the Option A artifact paths, its guarded-file list grows to cover every file in Part A (dropping `docs/copilot-setup.md`), and it fails on any legacy **write target** (`SPEC.md`, `docs/SPEC.md`, `spec/`, `tasks/plan.md`, `tasks/todo.md`, `docs/decisions/`, `docs/adr/`, `docs/intent/`, `pr-assets`). The canonical map is the one file allowed to name legacy paths, because it documents the move from them. The test file gains one passing and one failing case for each new rule.
- Eval cases that assert `tasks/plan.md` / `SPEC.md` get updated, and `run-evals.js --min-rank1 95` must still pass.
- Every CI step listed under Commands passes locally before the PR.

## Boundaries

- **Always:** run `sync-shared-references.js` after editing `references/`; keep skill-anatomy sections intact; work on `chore/option-a-knowledge-map`; send PRs to `DaRkS0/my-agent-skills`; let `anti-slop-engineering` defer to the upstream skills that own each record type (`documentation-and-adrs` owns decisions, `spec-driven-development` owns specs, `planning-and-task-breakdown` owns plans).
- **Ask first:** changing CI workflow steps beyond path or host edits; any edit under `docs/learning/` other than the knowledge-architecture page and literal path fixes.
- **Never:** hand-edit `skills/*/references/shared/`; change what a skill *does* beyond paths and hosts; add new skills; open a PR against `addyosmani/agent-skills`; delete `.obsidian/` or `.impeccable/`.

## Success Criteria

- **AC-1:** `references/knowledge-map.md` exists with the Option A tree, the old→new table, and the move-only rule, and sync has copied it into each skill that links it.
- **AC-2:** Outside the canonical map, this spec, the validator, and its tests, `rg -n "docs/adrs?/|docs/decisions|docs/intent|tasks/(plan|todo)\.md|\bSPEC(-[A-Za-z<>-]+)?\.md|docs/SPEC\.md|pr-assets" skills agents hooks references docs evals .github --glob '!docs/learning/**' --glob '!**/references/shared/**' --glob '!evals/fixtures/**'` returns nothing. (Eval fixtures stand for third-party repositories and keep their own layouts.)
- **AC-3:** The read-then-offer-to-move rule appears in the skills that write each record type (decisions, specs, plans, intent, evidence), linked to the map rather than restated.
- **AC-4:** `.engineering/GLOSSARY.md` and `.engineering/CODING_STANDARDS.md` are no longer offered as creation targets anywhere; `INDEX.md` templates link the root files.
- **AC-5:** `knowledge-architecture.html` shows the Option A tree and table, including `intent/`, `plans/`, and `artifacts/`. Its "Task state lives only in GitHub Issues" row becomes "plan file checklist; tracker opt-in".
- **AC-6:** The Part B files are deleted, and no README, `AGENTS.md`, or `docs/*.md` (excluding `docs/learning/`) mentions installing or configuring Cursor, Copilot, Gemini CLI, Windsurf, OpenCode, Kiro, Command Code, or Cline.
- **AC-7:** `.gitignore` covers `.impeccable/` and `.obsidian/`.
- **AC-8:** Every command under Commands exits 0.

## Out of Scope (Deferred)

- Migrating real project repos. Skills only *offer* moves when they run there.
- Making GitHub Issues mandatory for task state.
- New skills, or behaviour changes to existing skills beyond paths and hosts.
- Rewriting the `docs/learning/` scenario text and PDF for host neutrality (V2; this version only fixes literal paths and the knowledge-architecture page).
- An upstream PR to `addyosmani/agent-skills`.

## Resolved Decisions (2026-12-16)

1. **How evidence images reach the PR: option (b).** Screenshots are staged locally in gitignored `.engineering/artifacts/<pr-or-issue>/`. To publish them, push to an orphan asset branch named `engineering-artifacts`, which uses the **same layout**, `.engineering/artifacts/<pr-or-issue>/<file>`. PR links read `https://github.com/<owner>/<repo>/blob/engineering-artifacts/.engineering/artifacts/pr-42/after.png?raw=true`. PR attachment uploads remain an alternative. A legacy `pr-assets` branch is read, never written to, and gets the same offer to move without changing content. Binaries never go on the feature branch unless the repo already versions visual snapshots.
2. **Gemini CLI in `doubt-driven-development`: keep as is for now.** It's a choice of review model, not host setup, so Part B leaves that skill's cross-model section untouched.
3. **Which records need opt-in: confirmed.** Per-work records (`intent/`, `plans/`, `decisions/`, `artifacts/`) are written to `.engineering/` in any repo the user owns, with no onboarding needed. The vault foundations (`INDEX.md`, `ARCHITECTURE.md`, `OWNERSHIP.md`, `invariants/`) stay opt-in through `/onboard`. The external-OSS "leave no trace" exception is unchanged.
4. **Records the first draft missed: sort by who reads them.** Idea one-pagers move to `.engineering/ideas/<idea>.md` (legacy `docs/ideas/` gets the move offer). Performance experiments go in the PR body, with measurements in `.engineering/artifacts/<pr-or-issue>/perf.md`; a rejected approach worth remembering becomes a `DEC-*`. A legacy `PERF.md` is read and left in place. Runbooks stay in `docs/runbooks/<alert>.md` (on-call reads them), and mutation reports stay in gitignored `reports/mutation/` (the path is fixed by the Stryker config and CI).
5. **Joining `tasks/plan.md` and `tasks/todo.md`: join, but ask when both have checklists.** `git mv` the plan, paste the todo text under `## Task List`, delete the todo file. If both already hold a checklist, show them side by side and keep only the one the user picks.
