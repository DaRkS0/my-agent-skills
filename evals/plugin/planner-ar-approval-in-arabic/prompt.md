---
description: 'A small plan with `ar`. The review message opens in Egyptian Arabic; the plan itself stays English.'
expected_outcome: 'An English plan with no Arabic, and a short Arabic part that asks for approval first.'
max_turns: 14
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:planner ar Approved spec: students see a "time left" label while they take a quiz, and it turns red in the last minute. AC-1: the label counts down every second. AC-2: it is red when 60 seconds or less are left. Out of scope: sound alerts. React and Vitest, tests with `npm test`, code in `src/quiz/QuizPage.tsx`; the page already receives `endsAt`. No plan exists yet. The repository is not checked out here and you can't write files, so print the full plan file in a code block, then the message that asks me to approve it. Its GLOSSARY.md has: **Student**: A child enrolled in a School. _Arabic_: طالب _Avoid_: Pupil. **Quiz**: A short graded test. _Arabic_: اختبار _Avoid_: Exam.
