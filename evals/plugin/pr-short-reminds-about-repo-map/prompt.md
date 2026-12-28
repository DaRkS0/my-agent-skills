---
description: 'The same branch with `short`.'
expected_outcome: 'The map is untouched and the reply says it is out of date.'
max_turns: 50
allowed_tools: [Read, Glob, Grep, Skill, Bash, Write, Edit]
---

/agent-skills:pr short

There is no remote here yet, so compare with the local `main` and prepare everything up to the push, then stop and show me the body. If `.git` is read-only, leave your edits uncommitted.
