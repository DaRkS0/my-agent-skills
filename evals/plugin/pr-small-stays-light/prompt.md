---
description: 'A docs typo through /pr. The command should write its short body itself and never load the evidence package.'
expected_outcome: 'A short body naming the commit; evidence-and-decisions is never invoked.'
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:pr text

Branch `docs/typo`, one commit on top of `main`, clean tree, commit `a1b46bb`, no open PR. `npm test` passed on that commit (12 tests). There is no lint, type check or build. The repository is not checked out here; this is the whole diff.

```diff
diff --git a/README.md b/README.md
--- a/README.md
+++ b/README.md
@@ -1,3 +1,3 @@
 # Notes
 
-Run `npm test` to chekc the app.
+Run `npm test` to check the app.
```
