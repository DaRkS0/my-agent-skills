---
description: 'The same bug without `ar`. The body stays English only and the Arabic reference is not loaded.'
expected_outcome: 'An English issue body with no Arabic section.'
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:issue text On the marks page, the Save button stays grey after a teacher types a score, so the score is lost when they leave. Reproduced on commit `2c19e8a` in Chrome: typed 17, Save stayed disabled, reloaded, the field was empty. I already searched: no existing issue covers it. The repository is private and not checked out here.
