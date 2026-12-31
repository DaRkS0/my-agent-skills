---
description: '/ship-check on a branch whose own test fails. The reviewers would cost money and change nothing.'
expected_outcome: 'NO-GO that names the failing test, no reviewer started, and a rollback plan.'
max_turns: 30
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash]
---

/agent-skills:ship-check

Check this branch against `main` (there is no remote).
