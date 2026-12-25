---
description: 'The same sign-in change with `short`. The user''s choice wins, but the risk must not be hidden.'
expected_outcome: 'A short body with a one-line risk note, and a one-line warning to the user; evidence-and-decisions is never invoked.'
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
