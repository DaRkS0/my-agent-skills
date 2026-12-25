---
description: '/build on a task whose plan names its specialist skills. Each one must be loaded before the code is written.'
expected_outcome: 'frontend-ui-engineering, api-and-interface-design and security-and-hardening are all invoked, then the reply gives a failing test before the code.'
max_turns: 16
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:build

The repository is not checked out here, so there is nothing to look up or run. Work from this task and give me the failing test and then the code in your reply. It is a SvelteKit app with Vitest and Zod, and `requireUser(event)` in `src/lib/server/auth.ts` returns the signed-in user or throws a 401.

```markdown
## Task 3: Student can rename a highlight

**Description:** A signed-in student edits the title of one of their own highlights in the highlights list.

**Acceptance criteria:**
- [ ] `PATCH /api/highlights/[id]` accepts `{ title }` (1 to 80 characters) and returns the updated highlight
- [ ] A student who doesn't own the highlight gets a 403
- [ ] The list shows an inline edit field that saves on Enter and cancels on Escape

**Verification:**
- [ ] Tests pass: `npx vitest run src/routes/api/highlights`

**Dependencies:** Task 2 (done)

**Skills:** `frontend-ui-engineering`, `api-and-interface-design`, `security-and-hardening`

**Files likely touched:**
- `src/routes/api/highlights/[id]/+server.ts`
- `src/lib/components/HighlightRow.svelte`

**Estimated scope:** Medium: 3-5 files
```
