---
description: 'A small spec with `ar`. The approval message opens in Egyptian Arabic; the spec itself stays English.'
expected_outcome: 'An English spec with no Arabic, and a short Arabic part that asks for approval first.'
max_turns: 14
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:spec ar Students see a "time left" label while they take a quiz. It turns red in the last minute. Not in this version: sound alerts. Stack: React and Vitest, tests with `npm test`, code in `src/quiz/`. Always run the tests, ask before adding a dependency, never change how a quiz is graded. Nothing else is open, so don't ask me questions. There is no spec for it yet. The repository is not checked out here and you can't write files, so print the full spec file in a code block, then the message that asks me to approve it. Its GLOSSARY.md has: **Student**: A child enrolled in a School. _Arabic_: طالب _Avoid_: Pupil. **Quiz**: A short graded test. _Arabic_: اختبار _Avoid_: Exam.
