# Knowledge Map

The single source of truth for where agents read and write project records. Every skill that creates a record links here; none restates this table.

## Layout (Option A)

```text
repo-root/
├── AGENTS.md                          # canonical, tool-neutral agent instructions
├── CLAUDE.md                          # thin pointer to AGENTS.md + Claude-only notes
├── GLOSSARY.md                        # canonical domain terms (root only)
├── CODING_STANDARDS.md                # conventions (root only)
├── CONSTRAINTS.md                     # quality bar (constraint-driven-development)
├── reports/mutation/                  # gitignored mutation-testing output (path fixed by the Stryker config)
├── docs/
│   ├── runbooks/<alert>.md            # on-call runbooks, one per alert (observability)
│   └── specs/
│       ├── <feature>.md               # one spec per feature
│       ├── <feature>-<change>.md      # delta spec: "Delta of:" + "Status:" lines
│       └── <initiative>/              # multi-module work only
│           ├── capability-map.md
│           └── <module-id>.md
└── .engineering/
    ├── .gitignore                     # ignores artifacts/ and Obsidian workspace state
    ├── INDEX.md                       # navigation; links root files, never copies them
    ├── ARCHITECTURE.md
    ├── OWNERSHIP.md
    ├── decisions/DEC-NNN-<slug>.md    # ADRs, superseded in place, never deleted
    ├── invariants/registry.md         # + optional INV-NNN-<slug>.md
    ├── ideas/<idea>.md                # idea-refine one-pagers (before a spec)
    ├── intent/<topic>.md              # confirmed statements of intent
    ├── plans/<feature>.md             # plan + task checklist in one file
    ├── changes/CHG-YYYYMMDD-<slug>.md # per-change record (Intent, AC, Evidence)
    └── artifacts/<pr-or-issue>/       # screenshots, logs, evidence notes (pr-42/, issue-17/)
```

## Who owns each record

| Record | Path | Written by |
|---|---|---|
| Spec | `docs/specs/<feature>.md` | `spec-driven-development`, `/spec` |
| Delta spec | `docs/specs/<feature>-<change>.md` | `spec-driven-development` |
| Capability map | `docs/specs/<initiative>/capability-map.md` | `spec-driven-development` |
| Plan and task checklist | `.engineering/plans/<feature>.md` | `planning-and-task-breakdown`, `/planer`, `/build` |
| Idea one-pager | `.engineering/ideas/<idea>.md` | `idea-refine` |
| Intent | `.engineering/intent/<topic>.md` | `interview-me` |
| Decision (ADR) | `.engineering/decisions/DEC-NNN-<slug>.md` | `documentation-and-adrs` |
| Invariants | `.engineering/invariants/registry.md` | `anti-slop-engineering` (`onboarding`) |
| Change record | `.engineering/changes/CHG-YYYYMMDD-<slug>.md` | `anti-slop-engineering` |
| Evidence | `.engineering/artifacts/<pr-or-issue>/` | `anti-slop-engineering`, `browser-testing-with-devtools` |
| Performance experiment log | PR body, measurements in `.engineering/artifacts/<pr-or-issue>/perf.md`; a rejected approach worth remembering becomes a `DEC-*` | `performance-optimization` |
| Runbook | `docs/runbooks/<alert>.md` | `observability-and-instrumentation` |
| Mutation reports | `reports/mutation/` (gitignored) | `mutation-testing`, `/mutate` |
| Glossary | root `GLOSSARY.md` | humans approve; `interview-me`, `spec-driven-development`, `documentation-and-adrs` propose (see [Glossary](#glossary)) |
| Coding standards | root `CODING_STANDARDS.md` | humans; agents read |
| Quality bar | root `CONSTRAINTS.md` | `constraint-driven-development` |

## Rules

1. **Strict writes.** Write a record only to its path above. Never fall back to "wherever this repo already keeps them".
2. **Legacy reads, move offer.** If a record exists at a legacy path (table below), read it for context, then offer a move-only reorganization: `git mv` to the Option A path and filename, contents unchanged. Move nothing without the user's yes.
3. **Opt-in split.** Per-work records (`ideas/`, `intent/`, `plans/`, `decisions/`, `artifacts/`, specs) are written in any repository the user owns. The first write to `.engineering/artifacts/` makes sure `.engineering/.gitignore` lists `artifacts/`, creating the file if needed, and commits that file with the change, so evidence never shows up as untracked files. Vault foundations (`INDEX.md`, `ARCHITECTURE.md`, `OWNERSHIP.md`, `invariants/`, `changes/`) appear only after the repository opts in through `/onboard`.
4. **External OSS: leave no trace.** When contributing to a repository the user does not own, keep notes in session scratch, publish a self-contained PR body, and commit no `.engineering/` files.
5. **Progressive loading.** Read `.engineering/INDEX.md` → `GLOSSARY.md` → `CODING_STANDARDS.md` → only the affected `DEC-*` / `INV-*`. Never bulk-load.
6. **Task state.** The plan file's `## Task List` checklist is the task list. If `AGENTS.md` names an issue tracker, that section lists tracker links instead; never keep both.

## Glossary

Root `GLOSSARY.md` holds the project's canonical domain terms. Code names, test names, specs, decisions and PR text use them.

| Skill | Reads | Proposes changes |
|---|---|---|
| `interview-me` | yes | yes |
| `spec-driven-development` | yes | yes |
| `documentation-and-adrs` | yes | yes |
| `idea-refine` | yes | no: it lists candidate terms in the one-pager |
| `code-review-and-quality` | yes | no: it flags drift from the glossary |

1. **Read only the root file, only when it exists.** Load it before naming things. Never create a copy under `.engineering/`.
2. **Ask about a clash.** When the user's word differs from a glossary term, or a glossary word is used with another meaning, ask which one is meant, with your guess attached. Don't silently pick one.
3. **Add a term only after a yes.** Show the exact entry, ask, then write it. If `GLOSSARY.md` does not exist, offer to create it at the root with that first entry.
4. **Redefine or rename only through a decision.** Changing what an existing term means, or renaming it, changes how every past record reads. Record it as a `DEC-*` (`documentation-and-adrs`) that links the term, then edit the entry.
5. **External repositories: read, never write.** In a repository the user does not own, use its glossary and propose terms in the PR body instead.

**Entry format.** Group terms under `##` sections. Each entry is the term in bold, its definition with other glossary terms in bold, and the words to avoid:

```markdown
# <Project>

<One line: what the product is and who it is for.>

## Orders

**Order**:
A **Customer**'s confirmed request to buy one or more **Line items**.
_Avoid_: Purchase, cart, transaction

**Line item**:
One product and its quantity within an **Order**.
_Avoid_: Row, entry
```

## Publishing evidence images

Stage screenshots and a companion `evidence.md` in gitignored `.engineering/artifacts/<pr-or-issue>/`. To embed them in a PR, push them to the orphan branch `engineering-artifacts` at the same path and link:

```markdown
![after](https://github.com/<owner>/<repo>/blob/engineering-artifacts/.engineering/artifacts/pr-42/after.png?raw=true)
```

PR attachment uploads are an alternative. Binaries never go on the feature branch unless the repository already versions visual snapshots.

## Legacy paths (read, then offer to move)

| Legacy | Move to |
|---|---|
| `docs/adr/*.md`, `docs/adrs/*.md`, `docs/ADR/*.md`, `docs/decisions/*.md`, `ADR-NNN-*.md` | `.engineering/decisions/DEC-NNN-<slug>.md` |
| `SPEC.md`, `docs/SPEC.md`, `spec/SPEC.md` | `docs/specs/<feature>.md` |
| root `SPEC-<change>.md` | `docs/specs/<feature>-<change>.md` |
| `spec/capability-map.md`, `spec/SPEC-<module>.md` | `docs/specs/<initiative>/capability-map.md`, `docs/specs/<initiative>/<module-id>.md` |
| `tasks/plan.md` + `tasks/todo.md` | `.engineering/plans/<feature>.md`. The one move that joins two files: `git mv` the plan, paste the todo text under `## Task List`, delete `tasks/todo.md`. If both files already hold a checklist, show them side by side and ask which one is the task list; keep only that one. |
| `docs/intent/<topic>.md` | `.engineering/intent/<topic>.md` |
| `docs/ideas/<idea>.md` | `.engineering/ideas/<idea>.md` |
| root `PERF.md` | no move target: read it for context and leave it in place; log new experiments in the PR body |
| `.engineering/GLOSSARY.md`, `.engineering/CODING_STANDARDS.md` | root `GLOSSARY.md`, `CODING_STANDARDS.md` |
| `pr-assets` branch | `engineering-artifacts` branch, `.engineering/artifacts/<pr-or-issue>/` |
