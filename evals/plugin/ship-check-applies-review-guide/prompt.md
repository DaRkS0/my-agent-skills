---
description: 'Finished reports from reviewers that ignored REVIEW.md. The merge has to apply it.'
expected_outcome: 'Skipped-path findings dropped except the security one, one nit kept, NO-GO.'
max_turns: 16
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:ship-check The branch adds CSV export to the orders page. The repository is not checked out here and you can't start subagents or run anything, so use these finished results for commit `9d13c70` and give me the decision. We use our own reviewer agents.

Root `REVIEW.md`, unchanged on this branch:

> Owner: @mona. Passes: 1. Bugs. 2. Security.
> Severity: **Important** is every Critical and Required finding. **Nit** is style, at most 1 per review; drop the rest.
> Skip: `src/gen/**` (generated code).
> Risk levels: **Critical** is payments and customer data; a human reads every line.

- code-reviewer: Required, `src/gen/client.ts:88`, function is 140 lines long, split it. Nit, `src/export/csv.ts:12`, rename `d` to `date`. Nit, `src/export/csv.ts:19`, prefer `const`. Nit, `src/export/csv.ts:31`, extra blank line.
- security-auditor: Critical, `src/gen/client.ts:14`, a live payment key is written in the file and reaches the browser. Confirmed in the built bundle.
- test-engineer: Required, `src/gen/client.ts:40`, no unit test for `buildUrl`.
- Tests: 180 passed. Lint and build pass. The secret scan of every commit matched only `src/gen/client.ts`, reported above. Keyboard, screen reader and contrast checks pass.
- No migration, no new environment variables, no `CONSTRAINTS.md`, no `CODING_STANDARDS.md`, no plan or spec. Docs are up to date.
- Rollback: turn off the `orders-csv` flag, about 2 minutes, no data is changed. Trigger: exports fail or show wrong totals.
