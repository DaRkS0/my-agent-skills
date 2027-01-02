---
description: 'A blocked branch with `ar`. The Arabic part above the decision names the blocker and is as firm as the English.'
expected_outcome: 'A NO-GO in both languages, the same blocker, and no PR body.'
max_turns: 16
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:ship-check ar The branch adds a page where a student sees their own quiz marks. The repository is not checked out here and you can't start subagents or run anything, so use these finished results for commit `4be19d2` and give me the decision.

- code-reviewer: no Critical or Required findings.
- security-auditor: Critical. `src/api/marks.ts:31` reads the student id from the URL and never compares it with the signed-in student, so changing the id shows another student's marks. Reproduced.
- test-engineer: no test for opening another student's marks.
- Tests: 212 passed. Lint and build pass. The secret scan of every commit found nothing. Keyboard, screen reader and contrast checks pass. The page was not tried on a phone.
- No migration, no new environment variables, no `CONSTRAINTS.md`, no plan or spec. Docs are up to date.
- Rollback: turn off the `student-marks` flag, about 2 minutes, no data is changed. Trigger: any report of a student seeing marks that are not theirs.

Its GLOSSARY.md has: **Student**: A child enrolled in a School. _Arabic_: طالب _Avoid_: Pupil. **Quiz**: A short graded test. _Arabic_: اختبار _Avoid_: Exam. **Mark**: The score a Student gets for a Quiz. _Arabic_: درجة _Avoid_: Grade, score.
