---
description: 'A visible typo through /issue. Nothing to choose, so the short body is enough.'
expected_outcome: 'A short issue saying what is wrong, where, and when it is done; evidence-and-decisions is never invoked.'
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:issue text The footer on the pricing page says "Copyrigth 2026". Seen on commit `a1b46bb`, in `src/lib/Footer.svelte` line 12. I already searched: no existing issue covers it. The repository is not checked out here.
