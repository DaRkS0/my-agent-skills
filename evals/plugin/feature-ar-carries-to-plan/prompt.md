---
description: '`/feature ar` with an approved spec. `ar` has to reach the plan step, which is a different command file.'
expected_outcome: 'An English plan and an approval message that opens in Egyptian Arabic; no build starts.'
max_turns: 18
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:feature ar docs/specs/quiz-time-left.md

The repository is not checked out here and you can't write files, so there is nothing to look up or run. There is no `CONSTRAINTS.md`, and I don't want one now. No plan exists yet. This is the whole spec, and I approve it as the one to build. Go as far as the plan: print the full plan file in a code block, then the message that asks me to approve it.

```markdown
# Spec: Quiz time left — V1

A Student sees a "time left" label while they take a Quiz (React, Vitest, `npm test`, code in `src/quiz/QuizPage.tsx`, which already receives `endsAt`).

- [ ] AC-1: the label counts down every second
- [ ] AC-2: it is red when 60 seconds or less are left

Out of scope: sound alerts.
```

Its GLOSSARY.md has: **Student**: A child enrolled in a School. _Arabic_: طالب _Avoid_: Pupil. **Quiz**: A short graded test. _Arabic_: اختبار _Avoid_: Exam. **Mark**: The score a Student gets for a Quiz. _Arabic_: درجة _Avoid_: Grade, score.
