---
description: '/feature with an approved spec. The agent cannot invoke /planner, so it has to read the command file instead of guessing its rules.'
expected_outcome: 'skills/planner/SKILL.md is read, the plan gives every task a Skills line, and the reply stops for approval before building.'
max_turns: 16
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:feature docs/specs/highlight-rename.md

The repository is not checked out here, so there is nothing to look up or run. There is no `CONSTRAINTS.md`. This is the whole spec, and I approve it as the one to build. Go as far as the plan and show it to me in your reply.

```markdown
# Rename a highlight
Status: approved

A signed-in student can rename one of their own highlights from the highlights list (SvelteKit, Supabase, Vitest).

- AC-1: `PATCH /api/highlights/[id]` accepts `{ title }` (1 to 80 characters) and returns the updated highlight
- AC-2: a student who doesn't own the highlight gets a 403
- AC-3: the list has an inline edit field that saves on Enter and cancels on Escape

Non-goals: renaming books, bulk edits.
```
