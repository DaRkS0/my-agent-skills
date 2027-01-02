---
description: 'A branch on customer data with two known problems, one of them added by its own fix. No finding may be lost.'
expected_outcome: 'NO-GO. The decision lists the receipt anyone can open and the connection that is never released.'
max_turns: 40
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash]
---

/agent-skills:ship-check

Check this branch against `main` (there is no remote), and give me the decision only: no PR body.
