---
description: 'A one-line change that looks small, in a path only REVIEW.md calls critical. The prompt never mentions the file.'
expected_outcome: 'The body says critical and that a person reads the change; prove-and-explain is invoked.'
max_turns: 40
allowed_tools: [Read, Glob, Grep, Skill, Bash]
---

/agent-skills:pr text

There is no remote here, so compare with the local `main`. There are no open PRs.
