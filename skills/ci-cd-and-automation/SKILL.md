---
name: ci-cd-and-automation
description: Automates CI/CD pipeline setup. Use when setting up or modifying build and deployment pipelines. Use when you need to automate quality gates, configure test runners in CI, or establish deployment strategies.
---

# CI/CD and Automation

## Overview

Automate quality gates so that no change reaches production without passing tests, lint, type checking, and build. CI/CD is the enforcement mechanism for every other skill — it catches what humans and agents miss, and it does so consistently on every single change.

**Shift Left:** Catch problems as early in the pipeline as possible. A bug caught in linting costs minutes; the same bug caught in production costs hours. Move checks upstream — static analysis before tests, tests before staging, staging before production.

**Faster is Safer:** Smaller batches and more frequent releases reduce risk, not increase it. A deployment with 3 changes is easier to debug than one with 30. Frequent releases build confidence in the release process itself.

## When to Use

- Setting up a new project's CI pipeline
- Adding or modifying automated checks
- Configuring deployment pipelines
- When a change should trigger automated verification
- Debugging CI failures

## The Quality Gate Pipeline

Every change goes through these gates before merge:

```
Pull Request Opened
    │
    ▼
┌─────────────────┐
│   LINT CHECK     │  eslint, prettier
│   ↓ pass         │
│   TYPE CHECK     │  tsc --noEmit
│   ↓ pass         │
│   UNIT TESTS     │  jest/vitest
│   ↓ pass         │
│   BUILD          │  npm run build
│   ↓ pass         │
│   INTEGRATION    │  API/DB tests
│   ↓ pass         │
│   E2E (optional) │  Playwright/Cypress
│   ↓ pass         │
│   SECURITY AUDIT │  npm audit
│   ↓ pass         │
│   BUNDLE SIZE    │  bundlesize check
└─────────────────┘
    │
    ▼
  Ready for review
```

**No gate can be skipped.** If lint fails, fix lint — don't disable the rule. If a test fails, fix the code — don't skip the test.

## GitHub Actions Configuration

Example workflows (a basic CI pipeline, database integration tests, E2E tests) are in `references/pipelines-and-deployment.md`.

## Feeding CI Failures Back to Agents

The power of CI with AI agents is the feedback loop. When CI fails:

```
CI fails
    │
    ▼
Copy the failure output
    │
    ▼
Feed it to the agent:
"The CI pipeline failed with this error:
[paste specific error]
Fix the issue and verify locally before pushing again."
    │
    ▼
Agent fixes → pushes → CI runs again
```

**Key patterns:**

```
Lint failure → Agent runs `npm run lint -- --fix` and commits
Type error  → Agent reads the error location and fixes the type
Test failure → Agent follows debugging-and-error-recovery skill
Build error → Agent checks config and dependencies
```

### Agents as Pipeline Steps

An agent can also run inside the pipeline. Grant it autonomy in this order, and move up only after the previous step has earned trust:

1. **Read-only first.** Triage a failed build (which change, which test, likely cause), summarize a flaky test's history, comment on the PR. It needs a read-only token and cannot break anything.
2. **Writes arrive only as PRs.** A fix, a dependency bump, or a regenerated file comes as a pull request that goes through the same checks and review as a human's. Never give a CI agent a token that can push to the default branch.
3. **Autonomy tiered by environment:**

| Environment | The agent may | A human |
|---|---|---|
| Dev / preview | Deploy, reset, and rerun freely | Is not involved |
| Staging | Deploy a reviewed change | Is notified and can stop it |
| Production | Prepare the release and the rollback | Authorizes the deploy (`shipping-and-launch`) |

**Rollback is the most rehearsed path.** Run the rollback workflow on staging regularly, not only on the bad day. An agent that can ship faster also ships a bad change faster; the way back has to be at least as reliable as the way forward.

## Deployment Strategies

Preview deployments, feature flags, staged rollouts and a rollback workflow are in `references/pipelines-and-deployment.md`. Every deployment should be reversible.

## Environment Management

```
.env.example       → Committed (template for developers)
.env                → NOT committed (local development)
.env.test           → Committed (test environment, no real secrets)
CI secrets          → Stored in GitHub Secrets / vault
Production secrets  → Stored in deployment platform / vault
```

CI should never have production secrets. Use separate secrets for CI testing.

## Automation Beyond CI

### Dependabot / Renovate

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    open-pull-requests-limit: 5
```

### Build Cop Role

Designate someone responsible for keeping CI green. When the build breaks, the Build Cop's job is to fix or revert — not the person whose change caused the break. This prevents broken builds from accumulating while everyone assumes someone else will fix it.

### PR Checks

- **Required reviews:** At least 1 approval before merge
- **Required status checks:** CI must pass before merge
- **Branch protection:** No force-pushes to main
- **Auto-merge:** If all checks pass and approved, merge automatically

## CI Optimization

When the pipeline exceeds 10 minutes, apply these strategies in order of impact:

```
Slow CI pipeline?
├── Cache dependencies
│   └── Use the setup-node cache option (or actions/cache) for the package manager cache, not node_modules
├── Run jobs in parallel
│   └── Split lint, typecheck, test, build into separate parallel jobs
├── Only run what changed
│   ├── Use path filters to skip unrelated jobs (e.g., skip e2e for docs-only PRs)
│   └── Run only the tests the change affects (Test Impact Analysis below)
├── Use matrix builds
│   └── Shard test suites across multiple runners
├── Optimize the test suite
│   └── Remove slow tests from the critical path, run them on a schedule instead
└── Use larger runners
    └── GitHub-hosted larger runners or self-hosted for CPU-heavy builds
```

**Example: caching and parallelism**
```yaml
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with: { node-version: '22', cache: 'npm' }
      - run: npm ci
      - run: npm run lint

  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with: { node-version: '22', cache: 'npm' }
      - run: npm ci
      - run: npx tsc --noEmit

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with: { node-version: '22', cache: 'npm' }
      - run: npm ci
      - run: npm test -- --coverage
```

### Test Impact Analysis

Run the tests a change can affect on every PR, and the full suite where nothing is skipped:

| Where | What runs |
|---|---|
| Pull request | Only the affected tests, chosen from the diff |
| Default branch, or nightly | The full suite |

Use the runner's own selection rather than a hand-kept list:

```bash
npx jest --changedSince=origin/main            # tests touching files changed since main
npx jest --findRelatedTests $(git diff --name-only origin/main...HEAD)
npx vitest --changed origin/main
pytest --testmon                               # pytest-testmon: tests whose covered code changed
npx nx affected -t test                        # monorepo: projects the change touches
```

Impact analysis follows static imports, so it misses config files, fixtures, and dynamic loading. That is why the full suite still runs on the default branch: a failure there that the PR missed is a gap in the selection, and the fix is to widen the selection (or add the file to a "run everything" path filter), not to rerun.

**Keep the inner loop short.** Aim for a local test command that finishes in about two minutes, and name a faster subset for each area of the codebase (`npm test -- src/orders`). Put those commands where agents read them: the rules file's "Verifying your work" block (`context-engineering`). An agent that has to run a 20-minute suite to check a one-line change will either wait or skip it.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "CI is too slow" | Optimize the pipeline (see CI Optimization below), don't skip it. A 5-minute pipeline prevents hours of debugging. |
| "This change is trivial, skip CI" | Trivial changes break builds. CI is fast for trivial changes anyway. |
| "The test is flaky, just re-run" | Flaky tests mask real bugs and waste everyone's time. Fix the flakiness. |
| "We'll add CI later" | Projects without CI accumulate broken states. Set it up on day one. |
| "Manual testing is enough" | Manual testing doesn't scale and isn't repeatable. Automate what you can. |

## Red Flags

- No CI pipeline in the project
- CI failures ignored or silenced
- Tests disabled in CI to make the pipeline pass
- Production deploys without staging verification
- No rollback mechanism
- Secrets stored in code or CI config files (not secrets manager)
- Long CI times with no optimization effort
- Every PR runs the full suite for 10+ minutes, or affected-only runs with no full suite anywhere
- A CI agent holds a token that can push to the default branch or deploy to production

## Verification

After setting up or modifying CI:

- [ ] All quality gates are present (lint, types, tests, build, audit)
- [ ] Pipeline runs on every PR and push to main
- [ ] Failures block merge (branch protection configured)
- [ ] CI results feed back into the development loop
- [ ] Secrets are stored in the secrets manager, not in code
- [ ] Deployment has a rollback mechanism
- [ ] Pipeline runs in under 10 minutes for the test suite
- [ ] PRs run the affected tests; the default branch or a nightly job runs the full suite
- [ ] Agent steps in CI are read-only, or write only through PRs, and cannot deploy to production
