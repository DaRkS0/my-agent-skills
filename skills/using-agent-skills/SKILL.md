---
name: using-agent-skills
description: Discovers and invokes agent skills. Use when starting a session, or when you need to decide which skill or workflow applies to the piece of work at hand. This is the meta-skill that governs how all other skills are discovered and invoked.
---

# Using Agent Skills

## Overview

Agent Skills is a collection of engineering workflow skills organized by development phase. Each skill encodes a specific process that senior engineers follow. This meta-skill helps you discover and apply the right skill for your current task.

## Skill Discovery

When a task arrives, identify the development phase and apply the corresponding skill:

```
Task arrives
    │
    ├── Don't know what you want yet? ──────→ interview-me
    ├── Have a rough concept, need variants? → idea-refine
    ├── New project/feature/change? ──→ spec-driven-development
    ├── No quality bar written down? ──→ constraint-driven-development
    ├── Have a spec, need tasks? ──────→ planning-and-task-breakdown
    ├── Implementing code? ────────────→ incremental-implementation
    │   ├── UI work? ─────────────────→ frontend-ui-engineering
    │   │   └── Mobile / Capacitor app? ──→ capacitor-mobile
    │   ├── API work? ────────────────→ api-and-interface-design
    │   ├── Need better context? ─────→ context-engineering
    │   ├── Need doc-verified code? ───→ source-driven-development
    │   └── Stakes high / unfamiliar code? ──→ doubt-driven-development
    ├── Writing/running tests? ────────→ test-driven-development
    │   ├── Browser-based? ───────────→ browser-testing-with-devtools
    │   └── Do the tests catch bugs? ─→ mutation-testing
    ├── Something broke? ──────────────→ debugging-and-error-recovery
    ├── Reviewing code? ───────────────→ code-review-and-quality
    │   ├── Too complex? ─────────────→ code-simplification
    │   ├── Security concerns? ───────→ security-and-hardening
    │   ├── Performance concerns? ────→ performance-optimization
    │   └── Accessibility concerns? ──→ accessibility-engineering
    ├── Committing/branching? ─────────→ git-workflow-and-versioning
    ├── PR needs reviewer evidence? ───→ anti-slop-engineering
    ├── CI/CD pipeline work? ──────────→ ci-cd-and-automation
    ├── Deprecating/migrating? ────────→ deprecation-and-migration
    ├── Writing docs/ADRs? ───────────→ documentation-and-adrs
    ├── Adding logs/metrics/alerts? ───→ observability-and-instrumentation
    └── Deploying/launching? ─────────→ shipping-and-launch
```

## Core Operating Behaviors

These behaviors hold across all skills. Each says when it applies and why.

### 1. Surface Assumptions

When a request is ambiguous in a way that changes what you build, state the assumptions you are making before you build on them, so the user can correct them while it is cheap. Skip this when the request and the code already settle the question.

### 2. Resolve Real Conflicts, Don't Guess Past Them

When the spec, the code, and the request disagree, and the choice changes the outcome, name the conflict and ask which takes precedence ("I see X in the spec but Y in the existing code. Which wins?"). A conflict with an obvious answer is not a reason to stop: pick it and say so.

### 3. Push Back When Warranted

When an approach has a concrete problem, say what it is, what it costs (quantify when you can: "this adds ~200ms latency"), and what you would do instead. Then accept the human's decision. Agreeing with a bad idea helps no one.

### 4. Keep It Simple

Prefer the boring, obvious solution. An abstraction has to earn its complexity. If a staff engineer would ask "why didn't you just...", do that instead.

### 5. Stay in Scope

Touch what the task needs. Leave comments you don't understand, orthogonal cleanups, adjacent refactors, and features nobody asked for out of the change. Delete code that seems unused only with approval. Unrequested changes make the diff harder to review and can break things nobody was testing.

### 6. Show Evidence on Finished Work

A task is done when its acceptance criteria are checked on the finished work: passing tests, build output, runtime data. "Seems right" is not evidence. Check once on the finished change rather than adding review passes after every step.

The project-wide bar for every change is the Definition of Done: tests pass, no regressions, behavior verified at runtime, docs updated. See `references/shared/definition-of-done.md`. It complements each task's acceptance criteria rather than replacing them.

## Skill Rules

1. **Check for an applicable skill before starting work.** Skills encode processes that prevent common mistakes.

2. **Skills give the goal, the reasons, and the completion criteria.** Follow a skill's step order where the order matters (red before green, expand before contract); elsewhere, use judgment. Don't skip a skill's Verification section.

3. **Use only the skills the task needs.** A bug fix might only need `debugging-and-error-recovery` → `test-driven-development` → `code-review-and-quality`. A full feature typically runs interview-me → spec-driven-development → planning-and-task-breakdown → incremental-implementation with test-driven-development (plus `mutation-testing` once per task when the project has `check:mutation`) → code-review-and-quality → git-workflow-and-versioning → `anti-slop-engineering` for the PR body when the PR is opened, not per task → shipping-and-launch, pulling in the others when the work calls for them.

4. **Delegate when it pays.** Spawn a subagent when a part of the work needs its own context (a wide search, an independent review of finished work, parallel independent tasks), not as a fixed step. `doubt-driven-development` is opt-in for high-stakes decisions.

5. **When in doubt, start with a spec.** If the task is non-trivial and there's no spec, begin with `spec-driven-development`.

## Quick Reference

| Phase | Skill | One-Line Summary |
|-------|-------|-----------------|
| Define | interview-me | Surface what the user actually wants before any plan, spec, or code exists |
| Define | idea-refine | Refine ideas through structured divergent and convergent thinking |
| Define | spec-driven-development | Requirements and acceptance criteria before code |
| Plan | planning-and-task-breakdown | Decompose into small, verifiable tasks |
| Build | incremental-implementation | Thin vertical slices, test each before expanding |
| Build | source-driven-development | Verify against official docs before implementing |
| Build | doubt-driven-development | Opt-in fresh-context review of high-stakes decisions |
| Build | context-engineering | Right context at the right time |
| Build | frontend-ui-engineering | Production-quality UI with accessibility |
| Build | capacitor-mobile | Capacitor iOS/Android apps with adapter-static, safe areas, and native plugin guards |
| Build | api-and-interface-design | Stable interfaces with clear contracts |
| Verify | test-driven-development | Failing test first, then make it pass |
| Verify | browser-testing-with-devtools | Chrome DevTools MCP for runtime verification |
| Verify | debugging-and-error-recovery | Reproduce → localize → fix → guard |
| Verify | mutation-testing | Kill-rate gate on changed code with HTML + JSON reports |
| Review | code-review-and-quality | Five-axis review with quality gates |
| Review | code-simplification | Preserve behavior while reducing unnecessary complexity |
| Review | security-and-hardening | OWASP prevention, input validation, least privilege |
| Review | performance-optimization | Measure first, optimize only what matters |
| Review | accessibility-engineering | Audit an existing interface for WCAG 2.2 AA and remediate the violations found |
| Ship | git-workflow-and-versioning | Atomic commits, clean history |
| Ship | anti-slop-engineering | Proportional PR evidence, invariant checks, and opt-in .engineering/ accountability |
| Ship | ci-cd-and-automation | Automated quality gates on every change |
| Ship | deprecation-and-migration | Remove old systems and migrate users safely |
| Ship | documentation-and-adrs | Document the why, not just the what |
| Ship | observability-and-instrumentation | Structured logs, RED metrics, traces, symptom-based alerts |
| Ship | shipping-and-launch | Pre-launch checklist, monitoring, rollback plan |
