# Getting Started with agent-skills

agent-skills works with any AI coding agent that accepts Markdown instructions. This guide covers the universal approach. For tool-specific setup, see the dedicated guides.

Want a worked example before setting up your own project? The
[interactive tutorials](https://skills.addy.ie/tutorials/) walk through a
greenfield build, a brownfield feature, and a safe automation loop with
copyable prompts for Claude Code, Codex, or any other agent.

## How Skills Work

Each skill is a Markdown file (`SKILL.md`) that describes a specific engineering workflow. When loaded into an agent's context, the agent follows the workflow — including verification steps, anti-patterns to avoid, and exit criteria.

**Skills are not reference docs.** They're step-by-step processes the agent follows.

## Quick Start (Any Agent)

### 1. Clone the repository

```bash
git clone https://github.com/DaRkS0/my-agent-skills.git
```

### 2. Choose a skill

Browse the `skills/` directory. Each subdirectory contains a `SKILL.md` with:
- **When to use** — triggers that indicate this skill applies
- **Process** — step-by-step workflow
- **Verification** — how to confirm the work is done
- **Common rationalizations** — excuses the agent might use to skip steps
- **Red flags** — signs the skill is being violated

### 3. Load the skill into your agent

Copy the relevant `SKILL.md` content into your agent's system prompt, rules file, or conversation. The most common approaches:

**System prompt:** Paste the skill content at the start of the session.

**Rules file:** Add skill content to your project's rules file (`AGENTS.md`, with `CLAUDE.md` as a thin pointer to it).

**Conversation:** Reference the skill when giving instructions: "Follow the test-driven-development process for this change."

### 4. Use the meta-skill for discovery when needed

If your agent does not route skills natively, start with the `using-agent-skills` skill loaded. It contains a flowchart that maps task types to the appropriate skill.

If your host already discovers and activates skills from their descriptions, do not also paste `using-agent-skills` into an always-on system prompt or rules file. That creates two routers for the same task. Install the individual skills and let the host activate them on demand instead.

### Existing projects need no migration

Install the pack from the existing project's root using the normal setup path
for your agent, then keep working in that project. Skills activate for matching
tasks; they do not require a new repository layout or a one-time conversion of
existing code.

Do not copy this repository's root `AGENTS.md` or `CLAUDE.md` into the project.
Those files configure contributors to agent-skills itself. Add only the skills
and any project-specific instructions your agent normally reads. For a gradual
rollout in an established codebase, follow the [Adoption Guide](adoption-guide.md).

### Renamed skills

| Old name | New name | Why |
|---|---|---|
| `anti-slop-engineering` | `prove-and-explain` | "Anti-slop" usually means cleaning up AI-sounding writing. This skill writes PR evidence and decision issues, onboards repos, runs audits, and finds repeated problems in past reviews |
| `/planer` | `/planner` | It looked like a spelling mistake. It isn't `/plan` because some hosts have a built-in `/plan` |

The skills still write the same files to the same paths, with the same modes. An older plan whose `Skills` line says `anti-slop-engineering` still works: `/build` finds the new name in `using-agent-skills`.

If you installed the skills with `npx skills`, a plain `npx skills update` is not enough. It updates `/pr`, `/fix` and the others, which then call `prove-and-explain`, but it doesn't install that skill or remove the old one. From the project root:

1. **Commit your work.** An update overwrites your own edits to the skills it updates.
2. **Check that your source has the new names.** The `source` is in `skills-lock.json`. If the list doesn't show `prove-and-explain`, stop here: that source still has the old pack, and your install still works.

   ```bash
   npx skills add <source> --list
   ```

3. **Replace the old skills.** If you installed the whole pack, one command does it, and also adds the pack's other new skills:

   ```bash
   npx skills@latest update -p --source <source> --prune --discover
   ```

   Keep `--source`. Without it, the same command also updates, adds and removes skills from every other pack in the project.

   If you installed only some skills, replace them by name, because `--discover` would add the whole pack. Leave out a skill you never had:

   ```bash
   npx skills add <source> --skill prove-and-explain --skill planner
   npx skills remove anti-slop-engineering planer
   npx skills@latest update -p --source <source>
   ```

4. **Check that the old names are gone** with `npx skills list`. The update keeps an old skill if you had edited it, or if an old version of the `skills` CLI installed it. Copy any edits to the new skill, then run `npx skills remove anti-slop-engineering planer`, or both will compete for the same requests.
5. **Update your own files.** Put the new names in `AGENTS.md`, `CLAUDE.md` and saved prompts. Finished plans and decision records can keep the old ones.

For a global install, add every skill you use again with `npx skills add <source> -g --skill <name>` (repeat `--skill`), including the two new names, then run `npx skills remove -g anti-slop-engineering planer`.

A plugin install (Claude Code, Antigravity, Codex) has no copies in your project: reinstall the plugin once its source has the new names, then start a new session.

## Recommended Setup

Rolling out to a real project? The **[Adoption Guide](adoption-guide.md)** covers two end-to-end paths: the full lifecycle from day one for a greenfield project, and an incremental, verification-first rollout for an established codebase. The setup below is the quick version.

### Minimal (Start here)

Load three essential skills into your rules file:

1. **spec-driven-development** — For defining what to build
2. **test-driven-development** — For proving it works
3. **code-review-and-quality** — For verifying quality before merge

These three cover the most critical quality gaps in AI-assisted development.

### Full Lifecycle

For comprehensive coverage, load skills by phase:

```
Starting a project:  spec-driven-development → planning-and-task-breakdown
During development:  incremental-implementation + test-driven-development
Before merge:        code-review-and-quality + security-and-hardening
Before deploy:       shipping-and-launch
```

### Context-Aware Loading

Don't load all skills at once — it wastes context. Load skills relevant to the current task:

- Want to see and rate a design before it is built? Load `prototype`
- Working on UI? Load `frontend-ui-engineering`
- Debugging? Load `debugging-and-error-recovery`
- Setting up CI? Load `ci-cd-and-automation`

## Skill Anatomy

Every skill follows the same structure:

```
YAML frontmatter (name, description)
├── Overview — What this skill does
├── When to Use — Triggers and conditions
├── Core Process — Step-by-step workflow
├── Examples — Code samples and patterns
├── Common Rationalizations — Excuses and rebuttals
├── Red Flags — Signs the skill is being violated
└── Verification — Exit criteria checklist
```

See [skill-anatomy.md](skill-anatomy.md) for the full specification.

## Using Agents

The `agents/` directory contains pre-configured agent personas:

| Agent | Purpose |
|-------|---------|
| `code-reviewer.md` | Five-axis code review |
| `test-engineer.md` | Test strategy and writing |
| `security-auditor.md` | Vulnerability detection |
| `web-performance-auditor.md` | Core Web Vitals & performance audit (via `/webperf`) |
| `accessibility-auditor.md` | WCAG 2.2 AA conformance audit (via `/a11y`) |

Load an agent definition when you need specialized review. For example, ask your coding agent to "review this change using the code-reviewer agent persona" and provide the agent definition.

## Using Commands

The 18 lifecycle commands ship under `skills/` as user-invoked skills (`disable-model-invocation: true`), so Claude Code, Antigravity CLI, and other skill-capable hosts discover them natively:

| Command | Skill Invoked |
|---------|---------------|
| `/spec` | spec-driven-development |
| `/constraints` | constraint-driven-development |
| `/planner` | planning-and-task-breakdown |
| `/build` | incremental-implementation + test-driven-development + every skill on the task's `Skills` line |
| `/build auto` | planning-and-task-breakdown → incremental-implementation + test-driven-development + each task's `Skills` line (whole plan, one approval) |
| `/test` | test-driven-development |
| `/review` | code-review-and-quality (runs the `CONSTRAINTS.md` checks too, when the file exists) |
| `/code-simplify` | code-simplification |
| `/ship-check` | the project's checks and a secret scan first (a failure stops there), then picks a review level (`None` / `Standard` / `Full` + signals; `all` forces all three, `quick` drops one level) and runs the selected reviewers in parallel, with the checklist and rollback parts of shipping-and-launch → prove-and-explain for the PR body on GO |
| `/pr` | none for a small change; prove-and-explain when the change is risky or needs a decision (`short` never loads it, `full` always does) |
| `/issue` | none for a small issue; prove-and-explain `issue` mode when someone has to choose (`short` never loads it, `full` always does) |
| `/webperf` | web-performance-auditor (specialist agent, web apps only) |
| `/a11y` | accessibility-engineering + accessibility-auditor (specialist audit, interfaces only) |
| `/mutate` | mutation-testing (kill-rate gate with HTML + JSON reports; `files`, `full`, `setup`) |
| `/model-check` | quint, on a named rule (`setup` adds a review rule that suggests model checks; `off` removes it) |
| `/onboard ar` | none: adds the "Arabic in issues and PRs" block to `AGENTS.md` or `CLAUDE.md`, once per repository (`ar off` removes it). After that, issues, PRs, approvals, ship decisions and interviews use Arabic without typing `ar` |
| `/onboard ar words` | none: a session to agree on the Arabic word of each `GLOSSARY.md` term, a section at a time |
| `/onboard` | context-engineering → prove-and-explain `onboarding` mode (read-only first session in an unfamiliar repo; ends with a repo map you can save, and proposes a missing "Verifying your work" block, `REVIEW.md` or guard hook) |
| `/onboard map` | context-engineering: only writes or refreshes the repo map in `.engineering/ARCHITECTURE.md`, which `/planner`, `/fix`, `/feature` and PR packaging read |
| `/fix` | debugging-and-error-recovery → test-driven-development (Prove-It) → prove-and-explain (bug → review-ready PR; `short` writes a brief body without it) |
| `/feature` | `/spec` → `CONSTRAINTS.md` → `/planner` → `/build` → `/ship-check` → prove-and-explain (idea → review-ready PR) |
| `/retro` | git history, merged PR reviews and issues → prove-and-explain review mining → proposed rules, checks and evals (read-only until approved) |

## Using References

The `references/` directory contains supplementary checklists:

| Reference | Use With |
|-----------|----------|
| `testing-patterns.md` | test-driven-development |
| `performance-checklist.md` | performance-optimization |
| `security-checklist.md` | security-and-hardening |
| `accessibility-checklist.md` | frontend-ui-engineering |
| `definition-of-done.md` | all skills / every change |
| `egyptian-arabic-part.md` | `/issue ar`, `/pr ar`, prove-and-explain |
| `observability-checklist.md` | observability-and-instrumentation |
| `orchestration-patterns.md` | doubt-driven-development |

Load a reference when you need detailed patterns beyond what the skill covers.

## Spec and task artifacts

The `/spec` and `/planner` commands create working artifacts (`docs/specs/<feature>.md` and `.engineering/plans/<feature>.md`, the plan with its task checklist; see the [knowledge map](../references/knowledge-map.md)). Treat them as **living documents** while the work is in progress:

- Keep them in version control during development so the human and the agent have a shared source of truth.
- Update them when scope or decisions change.
- Their checkboxes show what is proven. Agents tick each one when its check passes, in the same commit as the code, and `/build`, `/ship-check` and `/pr` run a gate that fails on a missed box. A check the agent couldn't run stays open with its reason. A box dropped together with code is caught too, even in an earlier commit. An optional hook and CI step are in [hooks/CHECKLIST.md](../hooks/CHECKLIST.md)
- If your repo doesn’t want these files long‑term, delete them before merge or add the folder to `.gitignore` — the workflow doesn’t require them to be permanent.

### Working across sessions

The same artifacts are the handoff between sessions. For a small task, run the whole lifecycle in one session. For anything non-trivial, a fresh session per phase (spec → plan → build → review) keeps context focused — what carries the work forward is the approved files, not the conversation:

- the spec — `docs/specs/<feature>.md`
- the plan — `.engineering/plans/<feature>.md`, or the external tracker the plan identifies, if you use one

**Before switching**, make sure those files reflect the decisions that still apply, the scope you approved, the questions still open, the next task, and the current verification state (which tests ran, against what).

**In the new session**, read the actual files and look at `git status` before doing anything. Don't assume approvals you can't see in the artifacts. Treat a recorded "tests pass" as a claim about a specific baseline: re-run the checks it covers if the code has moved since, if it doesn't say what was run against what, or if you're about to touch the area it covered. If the baseline still holds, take it and get on with the next task — the point is a check proportional to what changed, not a full suite at every handoff.

#### Task-boundary restarts and Ralph loops

`/build auto` can run the whole approved plan in one session. It does not require or perform a fresh process per task. Its per-task status updates, verification results, and commits make each completed task a restartable boundary, so a capable external harness may exit and resume there without depending on chat history.

A shell-level "Ralph loop" is harness behavior, not a separate skill workflow. If you use one, restart only after the current task has reached a recorded boundary; on re-entry, read the durable artifacts and repository state before selecting the next pending task. A process exit is not evidence that a task passed, and a restart must not bypass an approval gate. See the `context-engineering` skill's **Restartable Session Boundaries** section for the handoff checklist.

This doesn't need the `/spec` and `/planner` wrappers — plain requests work in any agent, including a `npx skills add` install that only has the skills:

> Read docs/specs/<feature>.md, then break it into small verifiable tasks with acceptance criteria and dependency order. Save the plan and checklist to .engineering/plans/<feature>.md. No product code yet — show me the plan first.

> Read docs/specs/<feature>.md and .engineering/plans/<feature>.md, then check where things actually stand — `git status`, plus re-running whatever checks the recorded verification state no longer covers. Tell me the next unchecked task and anything still open, then stop: I'll confirm the scope before you start it. If the plan looks incomplete, say what's missing rather than rewriting it.

## Tips

1. **Start with spec-driven-development** for any non-trivial work
2. **Always load test-driven-development** when writing code
3. **Don't skip verification steps** — they're the whole point
4. **Load skills selectively** — more context isn't always better
5. **Use the agents for review** — different perspectives catch different issues
