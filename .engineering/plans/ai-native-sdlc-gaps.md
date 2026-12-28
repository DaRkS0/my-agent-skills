# Plan: AI-native SDLC gaps + /retro rule mining

Sources:
- Video: "AI-Native SDLC: How Anthropic, OpenAI & SpaceX Beat AI Slop" (summary pasted by the user) https://www.youtube.com/watch?v=AAxqZkgC828
- Article: "The path to an AI-native SDLC: where and how to start" (Claude, 2026-12-17) https://claude.com/resources/articles/the-path-to-an-ai-native-sdlc-where-and-how-to-start
- Article: "The AI-native SDLC playbook" https://claude.com/resources/articles/the-ai-native-sdlc-playbook

## Status (2026-12-20)
Tasks 0–5 done, one commit each on `claude/wonderful-darwin-jhaefz`. DEC-001 was accepted by @DaRkS0 on 2026-12-25. "Later" is not started. Tasks 0–5 merged in PR #31 on 2026-12-25.

### Follow-up (2026-12-28, PR #37)
A check of how the merged tasks connect to the commands found these gaps, now closed:

| Task | Gap | Fix |
|---|---|---|
| 0 | Nothing offered a first `REVIEW.md`; a repo had to know it could have one | `/onboard` proposes a draft when it is missing |
| 1 | The repo map was advice in `context-engineering`; no command made it | `/onboard` always drafts it, `/onboard map` writes only the map |
| 1 | No planning or debugging step read the map, and `prove-and-explain` missed it without an `INDEX.md` | `planning-and-task-breakdown`, `debugging-and-error-recovery` and `prove-and-explain` read it |
| 1 | `/onboard` ran the commands but didn't offer the "Verifying your work" block | It proposes the block, filled with what ran |
| 2, 5 | The regression rate was only an optional PR line | `/retro` reports it |
| 3 | A new repo never heard about the guard hook | `/onboard` proposes one when a rule must never be broken |

Company figures in these sources are the authors' claims, not verified evidence. Extend existing skills; anti-slop builds on the other skills and never overrides them. Each task is one small PR to DaRkS0/my-agent-skills main.

## Task 0: Add REVIEW.md to the knowledge map (DEC record first)
- The playbook defines it: root REVIEW.md, owned by the tech lead; review passes (bugs, security, compliance against spec.md/plan.md); Important vs Nit; nit cap (e.g. 5); paths to skip (generated code, anything CI enforces).
- REVIEW.md = how review is done; CODING_STANDARDS.md = rule IDs it cites; CONSTRAINTS.md = numeric thresholds. No duplicated rules.
- code-review-and-quality reads REVIEW.md when it exists and checks the diff against plan.md. Tasks 2 and 5 depend on this.

## Task 1: context-engineering, rules-file budget and repo map
- About one page; only facts the repo can't show; point to the repo for everything else.
- Escalation ladder for a repeated mistake: a CLAUDE.md line (playbook: on the second time) → a skill when it is institutional knowledge → a hook or lint rule when it must always hold (skills are advisory). Link constraint-driven-development.
- Start from /init, cut it to day-one essentials (commands, conventions that matter, "things Claude gets wrong"); include a "Verifying your work" block (build/test/lint commands with healthy output; "fix the code, not the test").
- Repo-map step: the agent drafts it (areas, build/test per area, conventions, pitfalls), the owner corrects and merges it.
- Remove the "write everything down" contradiction; add a Red Flag for a bloated rules file.

## Task 2: anti-slop-engineering, regression rate and risk levels
- Map Merge Danger to exploration / routine / critical, saying what the human reviews at each level.
- Add regression rate (reverted ÷ merged PRs) as an optional Evidence/scoreboard line; refer to git-workflow for revert mechanics.

## Task 3: hooks for rules with no exceptions
- test-driven-development + /fix: commit the reproduction test, then an optional PreToolUse hook blocks edits to those tests during the fix.
- shipping-and-launch: a hook blocks agent deploy commands until a human approves.
- Build-time hooks too: block edits to protected/generated paths, keep credentials out of the diff; keep them fast and scoped to the changed file.
- Rules: a block explains the reason and how to get approval; must-hold gates go in managed settings (project hooks don't run from a subfolder); a Bash-only gate misses MCP deploy tools.
- One reference hook script + test in hooks/, following the style of the existing *-test.sh files.

## Task 4: ci-cd-and-automation, test impact analysis
- Run only the affected tests per PR (e.g. --findRelatedTests / --changedSince); full suite on main or nightly.
- Aim for a test command under about two minutes; name a faster subset for each area.
- Agent steps in CI: read-only first (triage a failed build, summarize a flaky test), then write steps that arrive only as PRs; autonomy tiered by environment (dev free, prod agent prepares and a human authorizes); rollback is the most rehearsed path.

## Task 5: /retro command (look back at past issues, commits and merges)
- Pre-flight (CONTRIBUTING.md): this reuses the existing anti-slop 6-step pipeline for mining recurring review feedback (workflow-protocols.md) instead of copying it.
- Inputs: git log (reverts, "fix" commits, fix-forwards, hotspot files), merged PR review comments and issues via gh, incident notes; a time window argument.
- Read-only output: a report of recurring findings with provenance (PR/commit links) and a target for each:
  CODING_STANDARDS.md rule (or REVIEW.md per Task 0), CONSTRAINTS.md threshold, invariant (Proposed→Shadow→Active),
  rules-file line (only if it can't be a check), or an eval case built from the bug.
- Also rates past AI review findings (the playbook's monthly review): noisy rules to tune or drop, nit volume against the cap.
- Each proposal names the rung on Task 1's ladder (CLAUDE.md line, skill, hook/lint).
- Writes nothing without a yes; proposes exact rule text the same way code-review-and-quality does.
- Update the CLAUDE.md commands list, the knowledge map rows, and evals/cases for routing.

## Later (separate pre-flight, not in this batch)
- Agent-config evals: 20–50 real tasks with their accepted outcomes; run nightly and whenever CLAUDE.md, skills or hooks change; add one per incident and per vulnerability class.
- Maintain loop (observability-and-instrumentation): deterministic detection of a breached control band, 1σ log / 2σ read-only diagnosis / 3σ PR or pre-approved runbook; the finding becomes intent.md.
- Report-only verifier subagent, run in a fresh context against plan.md; keeping plan.md in sync with the diff.
- Codebase gardening; recurring security scans; IMPOSSIBLE.md; agent sandboxing and a managed-settings baseline.

## Verification for each task
- node scripts/validate-skills.js, validate-reference-links.js, run-evals.js all pass.
- Hook tasks: the hook's test script passes.
