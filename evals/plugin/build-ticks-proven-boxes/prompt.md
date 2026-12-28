---
description: '/build on a plan with one check that cannot run here. Boxes are ticked only for what passed.'
expected_outcome: 'Task 1 is built; its proven boxes are ticked, the iPhone check stays open with a reason, so the task box stays open too.'
max_turns: 45
allowed_tools: [Read, Glob, Grep, Skill, Bash, Write, Edit]
---

/agent-skills:build

Build Task 1 of `.engineering/plans/highlight-title.md`, then stop. I approve the plan. There is no iPhone here.
