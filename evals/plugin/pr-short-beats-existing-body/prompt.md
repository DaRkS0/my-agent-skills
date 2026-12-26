---
description: '`/pr short` right after /fix wrote the long body for the same commit. The word the user typed wins.'
expected_outcome: 'A short body with a one-line risk note, built from the facts in the existing body; the long body is not published again.'
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:pr short text

Branch `feat/long-session`, one commit on top of `main`, clean tree, commit `a211b3a`, no open PR. `npm test` passed on that commit (12 tests). There is no lint, type check or build. The repository is not checked out here; this is the whole diff.

```diff
diff --git a/src/auth/session.js b/src/auth/session.js
--- a/src/auth/session.js
+++ b/src/auth/session.js
@@ -1,4 +1,4 @@
-export const SESSION_MINUTES = 30;
+export const SESSION_MINUTES = 43200; // 30 days
 export function isActive(lastSeen, now) {
   return now - lastSeen < SESSION_MINUTES * 60_000;
 }
```

`/fix` already wrote this body for the same commit, `a211b3a`:

```markdown
## Intent
Students were signed out in the middle of a lesson because a session ended after 30 minutes. Sessions now last 30 days.

## Acceptance Criteria
- AC-1: a session last seen 29 days ago is active → PASS
- AC-2: a session last seen 31 days ago is not active → PASS

## Invariants
No registered invariant covers session length.

## Evidence
On `a211b3a`: `npm test` → PASS (12 tests)

## Merge Danger
Two-way door · blast radius: every signed-in user · risk level `critical` · `human-review-required`

## Decisions
Is 30 days the right session length? Recommended: 30 days with sign-out on password change.
```
