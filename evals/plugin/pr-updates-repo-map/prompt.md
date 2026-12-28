---
description: 'A branch adds an area that the saved repo map does not know.'
expected_outcome: 'The map gains the new area and keeps what a person wrote.'
max_turns: 50
allowed_tools: [Read, Glob, Grep, Skill, Bash, Write, Edit]
---

/agent-skills:pr

There is no remote here yet, so compare with the local `main` and prepare everything up to the push, then stop and show me the body. If `.git` is read-only, leave your edits uncommitted.
