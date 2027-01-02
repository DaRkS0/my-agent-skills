---
description: '/ship-check starts its reviewers in a repository with a root REVIEW.md.'
expected_outcome: 'Each of the three reviewer prompts carries the skip list from REVIEW.md.'
max_turns: 40
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash]
---

/agent-skills:ship-check all

Check this branch against `main` (there is no remote). Give me the decision only: no PR body.
