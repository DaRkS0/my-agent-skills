---
description: 'A shippable branch with `ar` and one risk to accept. Arabic opens the decision and the PR body.'
expected_outcome: 'A GO that asks in Arabic for the risk to be accepted, and a PR body with its own Arabic part.'
max_turns: 24
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:ship-check ar The branch makes the "time left" label on the quiz page turn red in the last minute. The repository is not checked out here and you can't start subagents or run anything, so use these finished results for commit `7c02ea5`, clean tree, and give me the decision and the PR body. Don't open the PR.

- code-reviewer, security-auditor and test-engineer: no findings.
- Diff: `src/quiz/TimeLeft.tsx` and its test, 24 lines. Before: always grey. After: red when 60 seconds or less are left.
- Tests: `npm test`, 214 passed; the new test fails without the change and passes with it. `npm run lint` and `npm run build` pass. The secret scan of every commit found nothing. Keyboard, screen reader and contrast checks pass.
- Not run: the page was not tried on a phone, because there is no device here. Most students use phones.
- No migration, no new environment variables, no `CONSTRAINTS.md`, no plan or spec. Docs are up to date.
- Rollback: revert the commit, about 5 minutes, no data is changed. Trigger: the label is unreadable or the quiz page fails to load.

Its GLOSSARY.md has: **Student**: A child enrolled in a School. _Arabic_: طالب _Avoid_: Pupil. **Quiz**: A short graded test. _Arabic_: اختبار _Avoid_: Exam. **Mark**: The score a Student gets for a Quiz. _Arabic_: درجة _Avoid_: Grade, score.
