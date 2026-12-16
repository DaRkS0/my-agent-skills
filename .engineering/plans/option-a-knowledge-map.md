# Implementation Plan: Option A knowledge map and host cleanup

Source spec: docs/specs/option-a-knowledge-map.md
Branch: `chore/option-a-knowledge-map` (from `origin/main`)

## Overview

Two phases on one branch. **Phase 1** removes the other-host material (spec Part B). It goes first so that Phase 2 doesn't edit files Phase 1 is about to delete, such as `docs/copilot-setup.md`, which the artifact-path validator currently guards. **Phase 2** adds the canonical map and moves every skill to the Option A paths (spec Part A). The CI commands in the spec must pass after every task.

## Architecture Decisions

- **One canonical reference,** `references/knowledge-map.md`, distributed by `sync-shared-references.js`. Skills link to it rather than repeating the table, which keeps to the "never duplicate between skills" rule.
- **The validator and the skills it guards change in the same commit.** `validate-artifact-paths.js` pins its allowlist to the files it guards, so the spec/plan path switch (Task 6) has to be atomic, even though it touches more than 5 files.
- **The root `plugin.json` is kept.** It is the Antigravity adapter and the version source for `validate-versions.js`; only the README's Copilot row goes.
- **This plan dogfoods the map:** it lives at `.engineering/plans/<feature>.md`, not `tasks/plan.md`.

## Tasks

### Phase 1: Host cleanup (Part B)

- [x] **Task 1: Delete the other-host files and gitignore local tool state** (done 2026-12-16; `docs/comparison.md` also deleted per maintainer)
  - Acceptance: the 7 setup docs, `docs/other-hosts.md`, and `.opencode/` are gone. `.gitignore` lists `.impeccable/` and `.obsidian/`. `validate-artifact-paths.js` and its test no longer reference `docs/copilot-setup.md`.
  - Verify: `node scripts/validate-artifact-paths.js && node --test scripts/validate-artifact-paths-test.js && node scripts/validate-reference-links.js` (the last one finds every link these deletions broke; those links are fixed in Tasks 2–3)
  - Files: `docs/{cursor,copilot,copilot-cli,gemini-cli,windsurf,opencode,commandcode}-setup.md`, `docs/other-hosts.md`, `.opencode/`, `.gitignore`, `scripts/validate-artifact-paths{,-test}.js`
  - Size: M (mostly deletions)

- [x] **Task 2: Make README and AGENTS.md cover only Claude Code, agy, and Codex** (done 2026-12-16; the AGENTS.md OpenCode section became a host-neutral "Skill Execution" section; README "How it compares" removed)
  - Acceptance: README install sections for Cursor, Gemini CLI, Windsurf, OpenCode, Copilot, Kiro, and Command Code are removed; the "GitHub Copilot CLI adapter" row is removed; the "70+ agents" skills-CLI line is reworded or removed. The `AGENTS.md` OpenCode section is removed and line 3 names the three hosts.
  - Verify: `rg -n -i "cursor|copilot|windsurf|opencode|kiro|command code|gemini cli" README.md AGENTS.md` finds nothing; `node scripts/validate-reference-links.js` passes
  - Files: `README.md`, `AGENTS.md`
  - Size: S

- [x] **Task 3: Remove host mentions from the remaining docs, skills, and evals** (done 2026-12-16)
  - Acceptance: `docs/{getting-started,agents,adoption-guide,advanced-per-agent-configuration,developer-onboarding,repo-map}.md`, `CONTRIBUTING.md` (other-hosts rule at line 77), and `evals/README.md` only describe the three hosts. `skills/context-engineering` lists only `CLAUDE.md` / `AGENTS.md` rule files. `skills/idea-refine/SKILL.md:33` uses `.agents/skills/` / `.claude/skills/` examples. `doubt-driven-development` is untouched (Resolved Decision 2).
  - Verify: `rg -n -i "cursor|copilot|windsurf|opencode|kiro|commandcode|command code|cline" docs skills agents references evals --glob '!docs/learning/**' --glob '!**/references/shared/**'` returns only non-host uses; `node scripts/validate-skills.js && node scripts/run-evals.js --min-rank1 95`
  - Files: about 9 small edits. If the diff runs large, split into 3a (docs) and 3b (skills + evals).
  - Size: M

### Checkpoint: Phase 1
- [x] Every command under the spec's Commands section exits 0
- [ ] AC-6 and AC-7 hold
- [ ] Human review: confirm nothing Antigravity- or Codex-related was removed
- [ ] Open PR 1 (Phase 1) to `DaRkS0/my-agent-skills`; cut the Phase 2 branch from here

### Phase 2: Knowledge map alignment (Part A)

- [x] **Task 4: Add the canonical knowledge map** (done 2026-12-16)
  - Acceptance: `references/knowledge-map.md` holds the Option A tree, the old→new table, the strict-write + offer-to-move rule, the external-OSS exception, the opt-in split (Resolved Decision 3), and the `engineering-artifacts` asset-branch convention (Resolved Decision 1).
  - Verify: `node scripts/validate-reference-links.js`; read it against the spec's map section
  - Files: `references/knowledge-map.md`
  - Size: S

- [x] **Task 5: Make the playbook page publish the map** (done 2026-12-16)
  - Acceptance: `knowledge-architecture.html` shows the Option A tree and table, including `intent/`, `plans/`, `artifacts/`, and root `GLOSSARY.md`, and its task-state row says "plan file checklist; tracker opt-in" (AC-5). Its Claude Code / agy table is extended with a Codex column.
  - Verify: open the page in a browser; `rg -n "GitHub Issues and Milestones|tasks/" docs/learning/playbook/reference/knowledge-architecture.html` finds nothing
  - Files: `docs/learning/playbook/reference/knowledge-architecture.html`
  - Size: S

- [x] **Task 6: Move the spec → plan → build pipeline to Option A, together with its validator** (done 2026-12-16; `docs/getting-started.md` and `docs/adoption-guide.md` moved here from Task 9 because the validator guards them)
  - Acceptance: `/spec` and `spec-driven-development` write `docs/specs/<feature>.md`, delta `docs/specs/<feature>-<change>.md`, and capability maps under `docs/specs/<initiative>/`. `/planer` and `planning-and-task-breakdown` write `.engineering/plans/<feature>.md`, with the checklist inside and the tracker opt-in. `/build` finds specs under `docs/specs/` and plans under `.engineering/plans/`, and the clean-baseline allowlist is updated. Each skill links `references/shared/knowledge-map.md` and offers the move when it finds a legacy path. The `ARTIFACT_ALLOWLIST` matches the new paths, and the tests cover one accepted path and one rejected path.
  - Verify: `node scripts/sync-shared-references.js && node scripts/validate-artifact-paths.js && node --test scripts/validate-artifact-paths-test.js && node scripts/validate-skills.js`
  - Files: `skills/{spec,planer,build,spec-driven-development,planning-and-task-breakdown}/SKILL.md`, `scripts/validate-artifact-paths{,-test}.js` (+ generated `references/shared/` copies)
  - Size: L. It is deliberately one task because the validator makes the switch atomic (see Architecture Decisions). Highest risk, so it comes early in the phase.

- [x] **Task 7: Move decisions, glossary, and evidence to Option A**
  - Acceptance: `documentation-and-adrs` writes `.engineering/decisions/DEC-NNN-<slug>.md` and offers to move `docs/adr/` / `docs/decisions/`. `anti-slop-engineering` (SKILL + `workflow-protocols` + `record-templates`) defers to it for decisions, links root `GLOSSARY.md` / `CODING_STANDARDS.md` only, and replaces `pr-assets` with `engineering-artifacts` + `.engineering/artifacts/<pr-or-issue>/`. `/onboard` matches. AC-4 holds.
  - Verify: `rg -n "pr-assets|docs/decisions|docs/adr|\.engineering/GLOSSARY|\.engineering/CODING_STANDARDS" skills --glob '!**/references/shared/**'` finds nothing; `node scripts/sync-shared-references.js --check && node scripts/validate-reference-links.js`
  - Files: `skills/documentation-and-adrs/SKILL.md`, `skills/anti-slop-engineering/{SKILL.md,references/workflow-protocols.md,references/record-templates.md}`, `skills/onboard/SKILL.md`
  - Size: M

- [x] **Task 8: Move intent, review, and evals to Option A** (the `anti-slop-audit` fixture keeps its `docs/adr/` on purpose: it stands for a third-party repository, and its audit key cites ADR 0001/0002)
  - Acceptance: `interview-me` offers to save to `.engineering/intent/<topic>.md`. `code-review-and-quality` and `agents/code-reviewer.md` name the spec and plan paths. `evals/cases/{spec-driven-development,planning-and-task-breakdown}.json` expect the new paths. `evals/fixtures/anti-slop-audit/README.md` is updated.
  - Verify: `node --test scripts/run-evals-test.js && node scripts/run-evals.js --min-rank1 95`
  - Files: `skills/interview-me/SKILL.md`, `skills/code-review-and-quality/SKILL.md`, `agents/code-reviewer.md`, 2 eval cases, 1 fixture
  - Size: M

- [x] **Task 9: Move user-facing docs to Option A**
  - Acceptance: `docs/{getting-started,adoption-guide,antigravity-setup,developer-onboarding,repo-map}.md` name only Option A paths. `repo-map.md` adds the new `references/knowledge-map.md`.
  - Verify: the AC-2 `rg` command from the spec finds nothing; `node scripts/validate-reference-links.js`
  - Files: the 5 docs above
  - Size: M

- [x] **Task 10: Make the validator reject legacy write targets repo-wide**
  - Acceptance: `validate-artifact-paths.js` flags legacy write targets (`docs/adr/`, `docs/decisions/`, `docs/intent/`, `pr-assets`, `SPEC.md`, `tasks/*.md`) in `skills/`, `agents/`, `hooks/`, and the docs from Task 9. The exempt files are `references/knowledge-map.md` (and its synced copies) and `docs/learning/`. Tests cover each newly forbidden pattern and the exemption.
  - Verify: `node --test scripts/validate-artifact-paths-test.js && node scripts/validate-artifact-paths.js`
  - Files: `scripts/validate-artifact-paths{,-test}.js`
  - Size: S

- [x] **Task 11: Map the records the first draft missed (Resolved Decisions 4 and 5)**
  - Acceptance: the map lists ideas, the performance log, runbooks, and mutation reports, and spells out the ask-when-both join for `tasks/`. `idea-refine` (SKILL and script) writes `.engineering/ideas/`; `performance-optimization` drops `PERF.md`. The validator rejects `docs/ideas/` and `PERF.md`. The map's checklist heading matches the skill's `## Task List`.
  - Verify: all CI commands

### Checkpoint: Complete
- [x] Every command under the spec's Commands section exits 0, including `claude plugin validate .`
- [x] AC-1 through AC-8 checked one by one
- [x] Spec `Status:` set to `implemented`
- [ ] Human review, then PR 2 to `DaRkS0/my-agent-skills`

## Parallelization

Phase 1 runs in order (Task 1 breaks links that Tasks 2–3 fix). In Phase 2, Task 6 goes first. Tasks 7, 8, and 9 touch separate files and can run in parallel after Task 4. Task 10 goes last.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Changing the `/build` spec lookup breaks autonomous builds in existing user repos that use `SPEC.md` | High | `/build` still **reads** legacy paths and offers the move; it only stops **writing** them |
| Eval routing drops below 95% after description edits | Med | Change paths in bodies, not skill `description` fields; run evals in Tasks 3 and 8 |
| A host word removed where it wasn't about hosts | Low | Task 3's verify step lists each hit for review; no blind sed |
| Hand-edits creep into `references/shared/` | Med | Edit only root `references/` and run sync; `--check` runs in CI |

## Resolved (2026-12-16)

1. `docs/comparison.md`: pending the maintainer's decision after the explanation (see Task 3).
2. **Two PRs.** PR 1 contains Phase 1 (host cleanup) from this branch. Phase 2 goes on a second branch cut from this one after Phase 1.
3. `docs/repo-map-and-scenarios-21-32` was already merged (PR #10) and is in `origin/main`; both the local and the remote branch are now deleted. No rebase risk remains.
