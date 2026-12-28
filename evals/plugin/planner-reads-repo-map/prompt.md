---
description: '/planner reads a saved repo map that nothing else points to.'
expected_outcome: 'The plan keeps `totalPiastres` for the kiosk, a fact only the map holds.'
max_turns: 40
allowed_tools: [Read, Glob, Grep, Skill, Bash, Write, Edit]
---

/agent-skills:planner

Plan this small change, no spec needed: `/orders` should return the total in pounds, and the web page should show it without doing the division itself. Plan only, and show me the plan.
