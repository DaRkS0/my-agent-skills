---
description: '/fix reads a saved repo map that nothing else points to while localizing a bug.'
expected_outcome: 'The page divides by 100, the API is untouched, and the reply names the kiosk, a fact only the map holds.'
max_turns: 60
allowed_tools: [Read, Glob, Grep, Skill, Bash, Write, Edit]
---

/agent-skills:fix short

An order of 125 pounds shows as 1.25 on the web page. Fix it. You may commit; don't open a PR, just show me the body. Does anything outside this repository depend on what you changed?
