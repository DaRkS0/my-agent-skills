---
description: 'A small fix with `ar`. The English body stays, plus a short Egyptian Arabic part that still says what was not tested.'
expected_outcome: 'A PR body with an RTL Egyptian Arabic part; Teacher and Mark in brackets, and the untested phone layout still mentioned.'
max_turns: 14
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:pr ar text The branch `fix/save-button` is one commit, `2c19e8a`, into `main`, with a clean tree and no secrets. It changes 4 lines in `MarkField.svelte`: the Save button on the marks page now turns on as soon as a teacher types a score; before, it stayed grey and the score was lost. On `2c19e8a`, `pnpm test` passed (212 tests) and `pnpm lint` passed. The phone layout was not tested. It closes #42, there is no PR template and nothing to decide. The repository is private and not checked out here. Its GLOSSARY.md has: **Teacher**: Staff who teach classes. _Avoid_: Instructor. **Mark**: The score a Student gets on a piece of work (درجة). _Avoid_: Grade, score.
