# Repository Map

A file-by-file guide to what lives where in `agent-skills` and what each part does. For the rules on changing skills, see [CONTRIBUTING.md](../CONTRIBUTING.md) and [skill-anatomy.md](skill-anatomy.md). For a guided tour aimed at contributors, see [developer-onboarding.md](developer-onboarding.md).

## How the pieces fit

```text
You (or a command skill)          ← the WHEN: orchestration
  │   /spec /planner /build /test /review /code-simplify /ship-check /constraints /a11y /webperf /mutate /model-check /pr /issue
  │   /onboard /fix /feature /retro  (end-to-end chains of the commands and skills above)
  ▼
Workflow skills (skills/<name>/)  ← the HOW: steps, exit criteria, verification
  │   loaded on demand by matching the frontmatter description
  ▼
Personas (agents/<role>.md)       ← the WHO: one perspective, one report format
      personas never invoke other personas; the user or a command fans out and merges
```

How the three end-to-end commands chain the others (boxes with ✋ wait for your approval):

```mermaid
flowchart LR
  subgraph onboard["/onboard (read-only)"]
    o1[inventory] --> o2[trace one request] --> o3[baseline commands] --> o5[repo map] --> o4["onboarding proposals ✋"]
  end
  subgraph fix["/fix"]
    f1[reproduce + root cause] --> f2[failing regression test] --> f3[minimal fix] --> f4[Merge Danger] --> f5[evidence-backed PR body]
  end
  subgraph feature["/feature"]
    s["/spec ✋"] --> c[CONSTRAINTS.md] --> p["/planner ✋"] --> b["/build"] --> sc["/ship-check"] --> a[evidence-backed PR body]
  end
  f4 -. needs a redesign .-> s
```

## When each part runs

The same skills run at different moments of a change. Knowing the moment tells you which one to reach for:

| Moment | What runs | Typical skills and commands |
|---|---|---|
| First session in a repo | See what is there and save a repo map | `/onboard`, or `/onboard map` for the map alone |
| Before any code | Make the ask clear and write it down | `interview-me`, `idea-refine`, `prototype` (see and rate a design first), `/spec`, `/planner`, `/constraints` |
| Every tool call (optional) | Block the few rules with no exceptions: protected files, production deploys, credentials | `hooks/guard.sh` (see `hooks/GUARD.md`) |
| Every edit (seconds) | Fast checks: types, lint, secrets | `npm run check:fast` from `CONSTRAINTS.md` |
| Every task (one commit) | Load the skills on the task's `Skills` line, failing test first, code, full suite, build, `check:fast` and the mutation gate when configured, then the task's boxes ticked in the plan and spec (`checklist-gate.mjs`) in the same commit | `/build`, `test-driven-development`, `incremental-implementation`; `check:task` when you work without `/build` |
| Every PR (one sub-issue) | One review of the finished change (plus the enforced rows of `CONSTRAINTS.md`, when it exists), then the PR body | `/review`, `/ship-check`, then `/pr`, which uses `prove-and-explain` (`focused` or `full` by Merge Danger) when the change is risky or needs a decision |
| Writing an issue | Show the problem, then explain each decision with ups, downs and a recommendation | `/issue`, which uses `prove-and-explain` `issue` mode when someone has to choose; `planning-and-task-breakdown` when the issues are the tasks of a plan |
| End of a part / milestone | Look across what shipped | `/mutate full`, `prove-and-explain` `audit` mode, `documentation-and-adrs` drift check |
| Release | Go/no-go, rollback, monitoring | `shipping-and-launch`, `observability-and-instrumentation`, `/ship-check` |
| On a schedule (nightly) | Slow, project-wide checks | `check:mutation:full`, `check:full` (Semgrep, osv-scanner) in CI |
| Looking back (monthly, or after an incident) | Turn repeated mistakes into rules, checks or evals | `/retro` |

High-stakes decisions (auth, irreversible migrations, unfamiliar code) can add `doubt-driven-development` at any moment. For worked examples of each moment, see the [field guide](learning/scenarios-field-guide.md).

Supporting layers:
- **`references/`** holds the shared checklists that skills link to.
- **`hooks/`** holds optional session automation.
- **`scripts/`** and **`evals/`** keep everything valid and measured.

See [agents.md](agents.md) and [references/orchestration-patterns.md](../references/orchestration-patterns.md) for the orchestration rules.

## Top level

| Path | What it does |
|---|---|
| `README.md` | Public entry point: what the pack is, install per host, skill catalog |
| `AGENTS.md` | Instructions for agents working **on this repo** (read by Antigravity and Codex). Never copy it into an app repo |
| `CLAUDE.md` | Same purpose for Claude Code: project structure, conventions, boundaries |
| `CONTRIBUTING.md` | Single source of truth for contribution workflow and new-skill pre-flight checks |
| `LICENSE` | MIT |
| `plugin.json` | Portable plugin manifest (Agent Plugins schema): name, version, metadata |
| `.claude-plugin/plugin.json`, `marketplace.json` | Claude Code plugin and marketplace manifests |
| `.codex-plugin/plugin.json` | Codex plugin manifest |
| `.agents/plugins/marketplace.json` | Marketplace manifest for hosts that read `.agents/` |
| `.claude/rules/skills-contributing.md` | Path-scoped Claude Code rule: anti-duplication guardrail when editing `skills/**` |
| `.github/workflows/test-plugin-install.yml` | CI: validates skill content, reference links, artifact paths, evals, and plugin install |
| `.github/ISSUE_TEMPLATE/skill-gap.yml` | Issue form for proposing a missing skill |
| `.engineering/decisions/` | This repo's own decision records (for example `DEC-001`, adding root `REVIEW.md` to the knowledge map). Not shipped to users |
| `.engineering/plans/`, `docs/specs/` | This repo's own plans and specs. Not shipped to users |
| `.gitattributes`, `.gitignore` | Git housekeeping |

## `skills/` — workflow skills (30, auto-routed)

Each directory holds a `SKILL.md` with `name` and `description` frontmatter. An agent loads only the description at startup and pulls in the full skill when the task matches. Supporting files sit next to it, and only when the content is over 100 lines.

| Phase | Skill | What it does |
|---|---|---|
| Meta | `using-agent-skills` | Router: decides which skill applies to the task at hand (only needed on hosts without native description routing) |
| Define | `interview-me` | One-question-at-a-time interview until intent is ~95% clear. Reads root `GLOSSARY.md` and past `DEC-*` records first; ends with a Decisions line and one numbered next-steps menu (intent, glossary terms, `Proposed` decision records, spec) |
| | `idea-refine` | Divergent → convergent refinement of a vague idea (`references/examples.md`, `references/frameworks.md`, `references/refinement-criteria.md`, `scripts/idea-refine.sh`) |
| | `prototype` | Clickable plain-HTML prototypes, rated part by part in a local review page that can show two or more side by side or open on a phone by QR code, then planned, changed or mixed after approval; no product code changes (`references/build.md`, `references/review.md`, `scripts/serve.py`, `page/`, `starter/`) |
| | `spec-driven-development` | Writes a spec/PRD with objectives, structure, testing, and boundaries before code. Success criteria are checkboxes, ticked when proven |
| | `constraint-driven-development` | Writes `CONSTRAINTS.md` (the project's quality bar with real numbers) and guards against agents weakening it (`references/floor-guard.md`, `scripts/quality-gate.mjs`); rules for writing hooks for rules with no exceptions |
| Plan | `planning-and-task-breakdown` | Breaks a spec into ordered, verifiable tasks with acceptance criteria and dependencies, starting from the repo map when one is saved. For risky orderings (locks, expiry, retries, queues, shared quotas) it plans a parallel test, and a first `quint` task when there are too many to test by hand. Owns the rule for ticking plan and spec checkboxes and the gate that checks it, for one task, a checkpoint, a whole branch or CI (`scripts/checklist-gate.mjs`) |
| Build | `incremental-implementation` | Thin, verified vertical slices, one commit per slice; ticks the plan and spec boxes each slice proved |
| | `test-driven-development` | Red-green-refactor; Prove-It pattern for bugs (`references/writing-good-tests.md`), with the failing reproduction test committed before the fix |
| | `context-engineering` | Sets up rules files (about one page, with a "Verifying your work" block) and progressive context loading for agents; escalation ladder for repeated mistakes (rules-file line → skill → hook or lint); says what a repo map holds |
| | `source-driven-development` | Grounds decisions in official docs, with citations; lists `modern-web-guidance` as a web-standards source |
| | `doubt-driven-development` | Fresh-context adversarial review of non-trivial decisions |
| | `frontend-ui-engineering` | Svelte 5 / SvelteKit / Tailwind v4 accessible, responsive UI. Uses the Chrome team's external `modern-web-guidance` skill when it is installed (or via `npx`) |
| | `capacitor-mobile` | Capacitor iOS/Android wrappers around SvelteKit (`adapter-static`, safe areas, native guards) |
| | `api-and-interface-design` | Stable APIs, contracts, module boundaries, error shapes |
| Verify | `browser-testing-with-devtools` | Real-browser DOM, console, network, and screenshot evidence via Chrome DevTools MCP |
| | `debugging-and-error-recovery` | Systematic root-cause debugging before fixing; reads the failing area's part of the repo map when one is saved |
| | `mutation-testing` | StrykerJS kill-rate gate on changed lines (default) or whole changed files, HTML + JSON reports and `summary.md` that lead with survived and uncovered mutants, worst file first (`scripts/mutation-gate.mjs`) |
| | `quint` | Models a design and checks every ordering of events; guides from the Quint project (Apache-2.0) under rules that ask before downloads and require reproducing any bug claim |
| Review | `code-review-and-quality` | Five-axis review (correctness, readability, architecture, security, performance) with severity labels (`references/review-checklist.md`); follows root `REVIEW.md` and runs the `CONSTRAINTS.md` checks when present, and checks the diff and the ticked boxes against its plan task |
| | `code-simplification` | Reduces complexity without changing behavior |
| | `security-and-hardening` | Vulnerability hardening, auth, input handling, secrets (`references/hardening-patterns.md`) |
| | `performance-optimization` | Measure-first optimization, Core Web Vitals (`references/optimization-patterns.md`) |
| | `accessibility-engineering` | WCAG 2.2 AA audit and remediation (`scripts/audit-a11y.sh`) |
| Ship | `git-workflow-and-versioning` | Branching, atomic commits, versioning, secret scanning |
| | `prove-and-explain` | Packages a PR around intent, acceptance criteria, decisions, invariants, and evidence on clean `HEAD`. Modes: `focused`, `full`, `onboarding`, `audit`, `issue`. In `issue` mode it writes issues: the problem shown with evidence, and each open decision with ups, downs and a recommendation. Merge Danger sets the risk level (`exploration`, `routine`, `critical`) that says what the human reviews (`references/workflow-protocols.md`, `record-templates.md`, `audit-protocol.md`, `visual-evidence.md`) |
| | `ci-cd-and-automation` | CI/CD pipelines and quality gates (`references/pipelines-and-deployment.md`); test impact analysis (affected tests on PRs, full suite on main) and agents as pipeline steps, tiered by environment |
| | `deprecation-and-migration` | Safe removals, migrations, expand-and-contract |
| | `documentation-and-adrs` | ADRs, docs, and doc-drift detection |
| | `observability-and-instrumentation` | Logs, metrics, traces, alerts |
| | `shipping-and-launch` | Pre-launch checklist, rollback, go/no-go; agents prepare the release, a human runs the production deploy |

### `skills/` — command skills (17, user-invoked only)

These set `disable-model-invocation: true`, so they run only when you type them. Each one chains workflow skills or personas; `/onboard`, `/fix` and `/feature` chain whole commands into one end-to-end flow, and `/retro` looks back over what already shipped. Use `/agent-skills:<name>` where the host has a built-in with the same name (for example `/review`).

| Command | Runs |
|---|---|
| `/spec` | `spec-driven-development` → `docs/specs/<feature>.md` (or a delta spec `docs/specs/<feature>-<change>.md`). `ar` adds an Egyptian Arabic summary to the approval message, not to the file |
| `/planner` | `planning-and-task-breakdown` → `.engineering/plans/<feature>.md` (plan plus task checklist, with a `Skills` line on every task). Named to avoid agy's built-in `/plan`. `ar` as in `/spec` |
| `/build` | `incremental-implementation` + `test-driven-development`, one task at a time; `/build auto` runs the whole plan after one approval. Loads the skills on each task's `Skills` line first; an older plan without one gets its skills picked from `using-agent-skills`. Ends each task by ticking its boxes and passing the checklist gate before the commit; a box it can't check stays open with a reason. Runs a checkpoint when it is next in the plan |
| `/test` | TDD loop, or Prove-It for bugs, plus the coverage rule when there is a `CONSTRAINTS.md` |
| `/review` | `code-review-and-quality` five-axis review, plus the quality bar when there is a `CONSTRAINTS.md` |
| `/code-simplify` | `code-simplification` |
| `/constraints` | `constraint-driven-development`; sub-commands `check`, `guard`, `ratchet` |
| `/ship-check` | The project's checks and `/pr`'s secret scan first, and NO-GO without reviewers when one fails → picks a review level (`None` / `Standard` / `Full` + signals; `all` forces all three, `quick` drops one level) and runs the selected reviewers in parallel, all following root `REVIEW.md` when present + quality bar (every enforced row reported, `NOT RUN` ones included) + plan and spec boxes, open or dropped → go/no-go → evidence-backed PR body, mode by Merge Danger. Reviews the branch; deploys nothing (the launch checklist is `shipping-and-launch`) |
| `/pr` | Opens or updates the branch's PR. Small, easy-to-undo change with nothing to decide → short body, no evidence package. Anything else, and anything `REVIEW.md` calls critical → `prove-and-explain`. Scans every commit it would push for secrets, merges included; lists plan and spec boxes that are still open and stops on one dropped together with code; then checks for conflicts with the base and overlap with other open PRs. `short` never loads the evidence package and wins over a longer body already written, `full` always loads it; `draft` and `text` control publishing; `ar` adds an Egyptian Arabic part. Never merges |
| `/issue` | Writes an issue: plain summary, real evidence, what "done" means. Small and nothing to choose → short body, no evidence package. Someone has to choose → `prove-and-explain` `issue` mode. `short`, `full`, `text` and `ar` as in `/pr`; changes no code |
| `/a11y` | `accessibility-auditor` persona |
| `/webperf` | `web-performance-auditor` persona |
| `/mutate` | `mutation-testing`: kill-rate gate on changed lines; `files` for whole changed files, `full` for the whole project, `setup` to add Stryker |
| `/model-check` | `quint` on a named rule; `setup` adds a review rule that suggests such checks, `off` removes it |
| `/onboard` | Read-only first session in an unfamiliar repo: `context-engineering` inventory → trace one request end to end → baseline the test/type-check/lint/build commands (`PASS` / `FAIL` / `NOT RUN`) → repo map → `prove-and-explain` `onboarding` proposals, plus the agent setup that is missing (a "Verifying your work" block, `REVIEW.md`, a guard hook); writes nothing without approval |
| `/onboard map` | Only writes or refreshes the repo map: `.engineering/ARCHITECTURE.md`, plus one pointer line in `AGENTS.md` or `CLAUDE.md` |
| `/onboard ar` | Setup only: adds a block to `AGENTS.md` or `CLAUDE.md` so issues, PRs, approvals, ship decisions and interviews in that repository get Egyptian Arabic without typing `ar`; an older block that names only issues and PRs covers them too; `ar off` removes it. `ar words` is a session that agrees on one Arabic word per `GLOSSARY.md` term and writes it as an `_Arabic_` line |
| `/fix` | `debugging-and-error-recovery` root cause → failing regression test (`test-driven-development`) → minimal fix → Merge Danger → `prove-and-explain` PR body, or a short one with `/fix short`. Stops and points to `/feature` when the fix needs a redesign |
| `/feature` | `/spec` (with `interview-me` / `idea-refine` when vague) → **approve** → `CONSTRAINTS.md` → `/planner` → **approve** → `/build` → `/ship-check` → `prove-and-explain` PR body (`full` by default). Reads the four command files, because the agent can't invoke user-only commands. `ar` carries Egyptian Arabic through every step |
| `/retro` | Read-only look back over a window: reverts, fix commits, hotspots, merged PR review comments, issues, incident notes → `prove-and-explain` review mining → one target and ladder rung per recurring finding (`CODING_STANDARDS.md`, `REVIEW.md`, `CONSTRAINTS.md`, invariant, regression test or eval, `DEC-*`, rules-file line) plus a rating of past AI review findings and the regression rate (reverted ÷ merged PRs); writes only approved proposals |

### `skills/<name>/references/shared/` — generated copies

Copies of root `references/*.md` files, placed inside each skill that links them so a per-skill install still works. They are **generated** by `node scripts/sync-shared-references.js`. Never edit or delete them by hand; change the root file and re-run the sync.

## `agents/` — personas (5)

| Persona | Perspective |
|---|---|
| `code-reviewer.md` | Staff-level five-axis review; follows root `REVIEW.md` when present |
| `security-auditor.md` | Threat modelling, auth boundaries, OWASP |
| `test-engineer.md` | Test strategy and coverage gaps |
| `web-performance-auditor.md` | Core Web Vitals and runtime performance |
| `accessibility-auditor.md` | Automated and manual WCAG audit |

## `references/` — shared checklists (source of truth)

| File | Used for |
|---|---|
| `definition-of-done.md` | The standing bar every change clears (vs. per-task acceptance criteria) |
| `egyptian-arabic-part.md` | Optional Egyptian Arabic section for issue and PR bodies and for approvals, ship decisions and interviews, with the glossary term in brackets |
| `testing-patterns.md` | Test structure and patterns |
| `security-checklist.md` | Security review checklist, staged-secret scans |
| `performance-checklist.md` | Performance review checklist |
| `accessibility-checklist.md` | Accessibility checklist |
| `observability-checklist.md` | Logging, metrics, tracing checklist |
| `sveltekit-patterns.md` | SvelteKit / Svelte 5 patterns shared by UI, mobile, and shipping skills |
| `agent-first-clis.md` | How to recommend and call CLI tools reliably from skills |
| `orchestration-patterns.md` | Endorsed multi-agent patterns and anti-patterns (personas never call personas) |
| `knowledge-map.md` | The one layout every skill reads and writes (Option A), including root records such as `REVIEW.md`, legacy paths, and the move-only reorganization rule |

## `hooks/` — optional session automation

| File | What it does |
|---|---|
| `session-start.sh` | Injects `using-agent-skills` at session start (only for hosts that don't route skills natively; not wired by default) |
| `sdd-cache-pre.sh` / `sdd-cache-post.sh` | WebFetch cache for `source-driven-development`, revalidated with HTTP ETag / Last-Modified (`SDD-CACHE.md` explains it) |
| `simplify-ignore.sh` | Hides marked code blocks from the agent during simplification and restores them afterwards (`SIMPLIFY-IGNORE.md` explains it) |
| `guard.sh` | Reference `PreToolUse` guard for rules with no exceptions: protected paths, deploy commands and tools, credentials. Protects its own config and the settings that register it, and blocks every call while a rule line is broken (`GUARD.md` explains it) |
| `CHECKLIST.md` | Setup for an optional `PostToolUse` hook that reminds the agent when a commit leaves the plan's checkboxes behind, and for the CI step that checks every changed plan and spec (the script ships in `planning-and-task-breakdown`) |
| `*-test.sh` | Tests for each hook |

## `scripts/` — validation and evals

| File | What it does |
|---|---|
| `validate-skills.js` | Validates every `SKILL.md` and persona against [skill-anatomy.md](skill-anatomy.md) (rules live in `lib/skill-lint.js`) |
| `validate-reference-links.js` | Checks skill links to shared references resolve in a per-skill install |
| `validate-artifact-paths.js` | Guards the `/spec` → `/planner` → `/build` artifact paths against drift |
| `validate-versions.js` | Keeps version numbers consistent across plugin manifests |
| `sync-shared-references.js` | Regenerates `skills/*/references/shared/` from root `references/` (`--check` to verify only) |
| `run-evals.js` | Eval runner: deterministic trigger/routing evals in CI; `--behavioral <skill>` for graded runs |
| `grade-audit.js` | Grades an audit report against an answer key without a model |
| `lib/skill-lint.js` | Single source of truth for SKILL.md validation rules |
| `lib/skill-resources.js` | Stages a skill and the files it ships with into an isolated directory for behavioral evals |
| `lib/behavioral-record.js`, `lib/execution-status.js` | Behavioral-eval evidence recording and run-completion checks |
| `*-test.js` | Tests for the scripts above, plus contract tests for documented snippets (`floor-guard-reference-test.js`, `quality-gate-test.js`, `mutation-gate-test.js`, `checklist-gate-test.js`, `staged-secret-scan-test.js`), for the bugs planted in the `/ship-check` evals (`planted-bugs-eval-test.js`) and for the prototype review page and server (`prototype-review-test.js`) |

## `evals/` — does each skill actually work?

| Path | What it does |
|---|---|
| `README.md` | Eval framework: trigger, distinctness, and behavioral tiers |
| `cases/<skill>.json` | Should-trigger / should-not-trigger prompts per workflow skill |
| `fixtures/<skill>/` | Sample repos and inputs for behavioral evals |
| `plugin/` | End-to-end plugin evals: skill fires on the right request and stays quiet on the wrong one, `/pr` and `/issue` load `prove-and-explain` only when they should, `/build` loads the skills a task names, `/feature` reads the command files it chains, and `/ship-check` still finds the bugs planted in two example branches |
| `audit-keys/` | Answer keys for graded audit evals (used by `grade-audit.js`) |
| `skill-impact.md` | Append-only ledger of changes rejected on eval evidence |

## `docs/` — guides

| File | Audience / purpose |
|---|---|
| `getting-started.md` | Install, first use, and what to do when a skill was renamed |
| `adoption-guide.md` | Rolling the pack out on greenfield vs. legacy codebases |
| `developer-onboarding.md` | Guided tour for contributors to this repo |
| `skill-anatomy.md` | Required format of a skill |
| `agents.md` | Personas and orchestration (skills = how, personas = who, commands = when) |
| `advanced-per-agent-configuration.md` | Vendor-specific runtime controls kept out of portable skills |
| `antigravity-setup.md`, `codex-setup.md` | Per-host install for the two non-Claude hosts (Claude Code install is in the README) |
| `repo-map.md` | This file |

### `docs/learning/` — learning material

| Path | What it is |
|---|---|
| `engineering-playbook-20-scenarios.md` / `.pdf` | Full playbook: 20 real-world scenarios applying skills, personas and the `prove-and-explain` skill (the PDF is an older edition with older names) |
| `scenarios-field-guide.md` | Copy-paste field guide of 56 scenarios: the 20 playbook scenarios condensed, plus 36 everyday operations (approving in Arabic, opening a PR, seeing and rating a design before building it, writing an issue that needs a decision, review comments, issue maps, pruning `AGENTS.md`, mutation testing, `/retro`, guard hooks, `REVIEW.md`, picking a skill, browser UI bugs, slow pages, accessibility, incidents, leaked secrets, major upgrades, glossary and standards, adding tests, CI speed, mobile and versioned releases, capturing decisions, moving from the old skill layout, updating to a new skill version, unifying a codebase, brownfield rollout, …). Its decision tree and Quick Index map every scenario to skills, commands, personas and mode |
| `playbook/` | Interactive HTML course built from the playbook (`index.html`, `lessons/`, `reference/`, `assessment.html`) |
| `agent-factory-design.md` | Proposed design for unattended issue-to-PR agents |

## Files that skills create in *your* project

These are not part of this repo. Skills write them into the project you're working on, at the paths in [`references/knowledge-map.md`](../references/knowledge-map.md).

| File | Created by |
|---|---|
| `docs/specs/<feature>.md` / `docs/specs/<feature>-<change>.md` / `docs/specs/<initiative>/` | `/spec`, `/feature`, `spec-driven-development`; `/build` ticks the success criteria |
| `.engineering/plans/<feature>.md` | `/planner`, `/feature`, `planning-and-task-breakdown`; `/build` ticks the boxes |
| `.engineering/intent/<topic>.md` | `interview-me` (only when you pick it from its menu) |
| `.engineering/ideas/<idea>.md` | `idea-refine` (only when you confirm) |
| `docs/runbooks/<alert>.md` | `observability-and-instrumentation`: one runbook per alert |
| `CONSTRAINTS.md` | `/constraints`, `constraint-driven-development` |
| `GLOSSARY.md` and `CODING_STANDARDS.md` (project root; never copied under `.engineering/`) | Humans approve. `interview-me`, `spec-driven-development`, `documentation-and-adrs` propose glossary terms; `code-review-and-quality`, `documentation-and-adrs` and `/retro` propose standards |
| `.engineering/decisions/DEC-NNN-<slug>.md` | `documentation-and-adrs`, `prove-and-explain`; `interview-me` writes them as `Proposed` when you pick them from its menu |
| `stryker.config.mjs`, `scripts/mutation-gate.mjs`, `check:mutation` / `check:mutation:files` / `check:mutation:full` npm scripts | `/mutate setup`, `mutation-testing` |
| `reports/mutation/` (`gate.html`, `mutation.html`, `mutation.json`, `summary.md`; gitignored) | `/mutate`, `check:mutation`: the kill-rate gate's reports, written even when the gate fails |
| `.quint/specs/<system>/` (models and reports worth keeping); the rest of `.quint/` is gitignored scratch | `quint`, `/model-check` |
| `.engineering/ARCHITECTURE.md` (the repo map), plus one pointer line in `AGENTS.md` or `CLAUDE.md` | `/onboard` after a yes, or `/onboard map`; `prove-and-explain` and `/pr` keep it current (`/pr short` only reminds you). `/planner`, `/fix`, `/feature` and PR packaging read it |
| Other `.engineering/` vault foundations (`INDEX.md`, `OWNERSHIP.md`, `invariants/registry.md`, `changes/CHG-*`) | `prove-and-explain` (or `/onboard`), only when the repo opts in through `onboarding` |
| `.engineering/artifacts/<pr-or-issue>/` (gitignored; published on the `engineering-artifacts` branch) | `prove-and-explain`: staged screenshots and evidence notes for a PR or an issue |
| `REVIEW.md` (project root) | Humans approve (the tech lead owns it); `/onboard` proposes a first draft; `code-review-and-quality` and `/retro` propose changes |
| `scripts/checklist-gate.mjs` | You copy it from `planning-and-task-breakdown`, only for the optional reminder hook or a CI step (see `hooks/CHECKLIST.md`) |
| `.claude/hooks/guard.sh`, `.claude/guard.conf` | You copy them from `hooks/` (see `hooks/GUARD.md`); agents never edit them |
| Issue body (not a file) | `/issue` (short body for a small issue), `prove-and-explain` `issue` mode: plain summary, the problem shown with real evidence, each decision with ups, downs and a recommendation |
| PR body (not a file) | `/pr` (short body for a small change), `prove-and-explain`, `/ship-check`, `/fix`, `/feature`: intent, evidence on clean `HEAD`, Merge Danger and risk level, and diagrams or tables from `visual-evidence.md` for schema, flow, contract, and behaviour changes |
