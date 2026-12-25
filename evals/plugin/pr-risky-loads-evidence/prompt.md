---
description: 'A one-line sign-in change through /pr. Size must not make it small: the evidence package should load.'
expected_outcome: 'Body states the risk and gives the session length as a decision with ups and downs; evidence-and-decisions is invoked.'
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:pr text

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
