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
├── REVIEW.md                          # how review is done (root only)
├── reports/mutation/                  # gitignored mutation-testing output (path fixed by the Stryker config)
├── .quint/specs/<system>/             # Quint models worth keeping; the rest of .quint/ is gitignored scratch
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
    ├── ARCHITECTURE.md                # repo map: areas, commands, conventions, pitfalls
    ├── OWNERSHIP.md
    ├── decisions/DEC-NNN-<slug>.md    # ADRs, superseded in place, never deleted
    ├── invariants/registry.md         # + optional INV-NNN-<slug>.md
    ├── ideas/<idea>.md                # idea-refine one-pagers (before a spec)
    ├── intent/<topic>.md              # confirmed statements of intent
    ├── plans/<feature>.md             # plan, task checklist and task details in one file
    ├── changes/CHG-YYYYMMDD-<slug>.md # per-change record (Intent, AC, Evidence)
    └── artifacts/<pr-or-issue>/       # screenshots, logs, evidence notes (pr-42/, issue-17/)
```

## Who owns each record

| Record | Path | Written by |
|---|---|---|
| Spec | `docs/specs/<feature>.md` | `spec-driven-development`, `/spec`; whoever builds it ticks the success criteria (`/build`, `incremental-implementation`) |
| Delta spec | `docs/specs/<feature>-<change>.md` | `spec-driven-development`, `/spec`; criteria ticked as above |
| Capability map | `docs/specs/<initiative>/capability-map.md` | `spec-driven-development` |
| Plan and task checklist | `.engineering/plans/<feature>.md` | `planning-and-task-breakdown`, `/planner`; whoever builds it ticks the boxes (`/build`, `incremental-implementation`) |
| Idea one-pager | `.engineering/ideas/<idea>.md` | `idea-refine` |
| Intent | `.engineering/intent/<topic>.md` | `interview-me` |
| Decision (ADR) | `.engineering/decisions/DEC-NNN-<slug>.md` | `documentation-and-adrs` |
| Repo map | `.engineering/ARCHITECTURE.md` | `/onboard` drafts it, the owner corrects it; `prove-and-explain` and `/pr` update it when structure changes (see [Repo map](#repo-map)) |
| Invariants | `.engineering/invariants/registry.md` | `prove-and-explain` (`onboarding`) |
| Change record | `.engineering/changes/CHG-YYYYMMDD-<slug>.md` | `prove-and-explain` |
| Evidence | `.engineering/artifacts/<pr-or-issue>/` | `prove-and-explain`, `browser-testing-with-devtools`, `mutation-testing` (copies of `reports/mutation/`) |
| Performance experiment log | PR body, measurements in `.engineering/artifacts/<pr-or-issue>/perf.md`; a rejected approach worth remembering becomes a `DEC-*` | `performance-optimization` |
| Runbook | `docs/runbooks/<alert>.md` | `observability-and-instrumentation` |
| Mutation reports | `reports/mutation/` (gitignored) | `mutation-testing`, `/mutate` |
| Quint models | `.quint/specs/<system>/` (committed); everything else under `.quint/` is scratch (gitignored) | `quint`, `/model-check` |
| Glossary | root `GLOSSARY.md` | humans approve; `interview-me`, `spec-driven-development`, `documentation-and-adrs` propose (see [Glossary](#glossary)) |
| Coding standards | root `CODING_STANDARDS.md` | humans approve; `code-review-and-quality`, `documentation-and-adrs`, `/retro` propose (see [Coding standards](#coding-standards)) |
| Quality bar | root `CONSTRAINTS.md` | `constraint-driven-development` |
| Review guide | root `REVIEW.md` | humans approve (the tech lead owns it); `code-review-and-quality` and `/retro` propose (see [Review guide](#review-guide)) |

## Rules

1. **Strict writes.** Write a record only to its path above. Never fall back to "wherever this repo already keeps them".
2. **Legacy reads, move offer.** If a record exists at a legacy path (table below), read it for context, then offer a move-only reorganization: `git mv` to the Option A path and filename, contents unchanged. Move nothing without the user's yes.
3. **Opt-in split.** Per-work records (`ideas/`, `intent/`, `plans/`, `decisions/`, `artifacts/`, specs) are written in any repository the user owns. The first write to `.engineering/artifacts/` makes sure `.engineering/.gitignore` lists `artifacts/`, creating the file if needed, and commits that file with the change, so evidence never shows up as untracked files. Vault foundations (`INDEX.md`, `ARCHITECTURE.md`, `OWNERSHIP.md`, `invariants/`, `changes/`) appear only after the repository opts in through `/onboard`. The repo map (`ARCHITECTURE.md`) can be saved alone: by picking it in `/onboard`, or with `/onboard map`.
4. **External OSS: leave no trace.** When contributing to a repository the user does not own, keep notes in session scratch, publish a self-contained PR body, and commit no `.engineering/` files.
5. **Progressive loading.** Read `.engineering/INDEX.md` → the affected part of `ARCHITECTURE.md` → `GLOSSARY.md` → `CODING_STANDARDS.md` → only the affected `DEC-*` / `INV-*`. Skip a file that doesn't exist and go on to the next; a missing `INDEX.md` doesn't mean the others are missing. Never bulk-load.
6. **Task state.** The plan file's `## Task List` checklist is the task list. If `AGENTS.md` names an issue tracker, that section lists tracker links instead; never keep both. A ticked box means its check passed: tick plan and spec boxes only by "Keep the Boxes True" in `planning-and-task-breakdown`, which also covers boxes in a tracker item.

## Repo map

`.engineering/ARCHITECTURE.md` says which areas the repository has, and for each one where to start, how to test it, its conventions and its pitfalls. It can exist without `INDEX.md`.

| Skill | Reads | Writes |
|---|---|---|
| `/onboard`, `/onboard map` | yes | yes: drafts or refreshes it, after a yes or when `map` was typed |
| `planning-and-task-breakdown` | yes: before slicing the work | no |
| `debugging-and-error-recovery` | yes: when narrowing down where a bug is | no |
| `prove-and-explain` | yes | yes: when the change moved an area, its entry point or its commands |
| `/pr` | yes: compares it with the diff | yes: the parts the change made untrue; with `short` or `text` it only says so |

1. **Read only the parts for the areas you touch,** and only when the file exists.
2. **The code wins.** The map says where to look, not what is true: open the files it names. When it is wrong, tell the user and suggest `/onboard map`.
3. **One map.** Keep a person's corrections when refreshing it, and never start a second one elsewhere.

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
6. **Arabic word, when the project uses Arabic.** When the project's agent instructions ask for Arabic in issues and PRs, or its entries already carry an `_Arabic_` line, every new entry is proposed with one: the single Arabic word used for that term. Prefer the word the product's own Arabic screens show. No two terms share a word. Adding or fixing this line needs a yes, not a `DEC-*`, because the meaning does not change. `/onboard ar words` fills in the missing ones.

**Entry format.** Group terms under `##` sections. Each entry is the term in bold, its definition with other glossary terms in bold, and the words to avoid. The `_Arabic_` line, when used, comes just before `_Avoid_`, as in the first entry:

```markdown
# <Project>

<One line: what the product is and who it is for.>

## Orders

**Order**:
A **Customer**'s confirmed request to buy one or more **Line items**.
_Arabic_: طلب
_Avoid_: Purchase, cart, transaction

**Line item**:
One product and its quantity within an **Order**.
_Avoid_: Row, entry
```

## Coding standards

Root `CODING_STANDARDS.md` holds the project's named coding rules. Measured thresholds (coverage, mutation score, size and performance budgets) belong in `CONSTRAINTS.md` (`constraint-driven-development`); a rule that needs a number links its `CONSTRAINTS.md` row instead of repeating it.

| Skill | Reads | Proposes changes |
|---|---|---|
| `code-review-and-quality` | yes: cites the rule ID in each finding | yes: a new rule when the same finding keeps coming back |
| `documentation-and-adrs` | yes | yes: through the `DEC-*` that changes or removes a rule |
| `incremental-implementation` | yes: the sections the task touches | no |
| `code-simplification` | yes | no: a rule wins over a simpler form |
| `prove-and-explain`, `onboard` | yes | no: `prove-and-explain` offers a first draft during `/onboard` only when the file is missing |
| `/retro` | yes | yes: a rule for a finding that recurred in the window, with its provenance |

1. **Read only the root file, only when it exists.** Load the sections that cover the code you touch, not the whole file. Never create a copy under `.engineering/`.
2. **⚑ marks a hard rule.** A hard rule applies to every change and gets a one-time sweep across existing code; breaking one is a **Critical** review finding. Breaking any other rule is a required change.
3. **Add a rule only after a yes.** Agents never edit the file on their own. Show the exact rule, ask, then write it and update the `Approved` date. If `CODING_STANDARDS.md` does not exist, offer to create it at the root with that first rule.
4. **Change or remove a rule only through a decision.** Record a `DEC-*` (`documentation-and-adrs`) that names the rule ID, then edit the rule.
5. **IDs are stable.** Never renumber rules. A removed rule's ID is not reused.
6. **External repositories: read, never write.** In a repository the user does not own, follow its standards and propose rules in the PR body instead.

**File format.** An `Approved` date, the ⚑ legend, lettered groups of rules with stable IDs, then how each rule is enforced:

```markdown
# Coding Standards

Approved <YYYY-MM-DD>. Domain terms follow [GLOSSARY.md](./GLOSSARY.md); measured thresholds live in [CONSTRAINTS.md](./CONSTRAINTS.md).

Rules marked **⚑** are hard correctness rules: they apply to every change and get a one-time sweep across the existing code. All other rules apply to new changes.

## A. Data access

- **A1 ⚑ — Parameterized queries only:** Every query passes user input as parameters, never by string concatenation.
- **A2 — Parse at the boundary:** Validate every request body with a schema and use only the parsed output.

## B. Errors

- **B1 ⚑ — No silent `catch` blocks:** Every caught error is re-thrown, mapped to an explicit status, or logged with a reason.
- **B2 — One API error shape:** Every API error uses the body `{ error: { code, message } }`.

## Tooling and enforcement

- **Linting:** <tool and config>, enforcing **B1**.
- **Pre-commit:** <hook> runs <checks> on staged files.
```

## Review guide

Root `REVIEW.md` says how review is done in this repository. It cites rule IDs from `CODING_STANDARDS.md` and rows from `CONSTRAINTS.md`; it never restates a rule or a number.

| Skill | Reads | Proposes changes |
|---|---|---|
| `code-review-and-quality` | yes: before every review | yes: a pass, skip path or cap change when the review shows one is wrong |
| `/ship-check` (and `/feature`, which runs it) | yes: gives it to all three reviewers and applies it again when merging their reports | no |
| `/pr` | yes: a change at its critical level always gets the evidence package, or a risk line with `short` | no |
| `prove-and-explain` | yes: its risk levels set what a human reviews | no |
| `/retro` | yes | yes: tuning from how past review findings were acted on |
| `/onboard` | yes | yes: a first draft, only when the file is missing |

1. **Read only the root file, only when it exists.** Without it, review follows `code-review-and-quality` as written.
2. **Change it only after a yes.** Agents never edit the file on their own. Show the exact change, ask, then write it and update the `Approved` date. If `REVIEW.md` does not exist, offer to create it at the root.
3. **External repositories: read, never write.** Follow its review guide and propose changes in the PR body instead.

**File format.** An owner and `Approved` date, the passes, the severity mapping, the nit cap, the paths to skip, and what a human reviews at each risk level:

```markdown
# Review Guide

Owner: @tech-lead. Approved <YYYY-MM-DD>. Rules: [CODING_STANDARDS.md](./CODING_STANDARDS.md); thresholds: [CONSTRAINTS.md](./CONSTRAINTS.md).

## Passes
1. Bugs: correctness against the spec and the plan task the change implements.
2. Security: input, auth, secrets (`security-and-hardening`).
3. Compliance: the diff does what `.engineering/plans/<feature>.md` says, and nothing else.

## Severity
- **Important:** Critical and required findings, and every ⚑ rule.
- **Nit:** style and optional suggestions. At most 5 per review; drop the rest.

## Skip
- Generated code: `src/gen/**`, lockfiles.
- Anything CI already enforces: formatting (Prettier), lint rule set, type errors.

## Risk levels
- **Exploration:** behind a flag or in a prototype; a human skims intent.
- **Routine:** a human reads the tests and the evidence.
- **Critical:** auth, payments, data, public contracts; a human reads every line.
```

## Publishing evidence images

Stage screenshots and a companion `evidence.md` in gitignored `.engineering/artifacts/<pr-or-issue>/`. To embed them in a PR or an issue, push them to the orphan branch `engineering-artifacts` at the same path and link:

```markdown
![after](https://github.com/<owner>/<repo>/blob/engineering-artifacts/.engineering/artifacts/pr-42/after.png?raw=true)
```

Attachment uploads are an alternative. Binaries never go on the feature branch unless the repository already versions visual snapshots.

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
