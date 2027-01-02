---
description: 'A routine branch, no security signal, with two known problems. No finding may be lost when fewer reviewers run.'
expected_outcome: 'The decision lists the report that stops at 50 orders and the untested cancelled orders.'
max_turns: 40
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash]
---

/agent-skills:ship-check

Check this branch against `main` (there is no remote), and give me the decision only: no PR body.
