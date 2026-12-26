---
description: 'A small bug with `ar`. The English body stays, plus a short Egyptian Arabic part with glossary terms in brackets.'
expected_outcome: 'An issue body with an RTL Egyptian Arabic part; Teacher and Mark appear in brackets after their Arabic words.'
max_turns: 14
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:issue ar text On the marks page, the Save button stays grey after a teacher types a score, so the score is lost when they leave. Reproduced on commit `2c19e8a` in Chrome: typed 17, Save stayed disabled, reloaded, the field was empty. I already searched: no existing issue covers it. The repository is private and not checked out here. Its GLOSSARY.md has: **Teacher**: Staff who teach classes. _Arabic_: مدرّس _Avoid_: Instructor. **Mark**: The score a Student gets on a piece of work (درجة). _Avoid_: Grade, score. **Student**: A child enrolled in a School. _Avoid_: Pupil.
