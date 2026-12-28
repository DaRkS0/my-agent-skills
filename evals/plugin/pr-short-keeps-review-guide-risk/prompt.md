---
description: 'The same change with `short`. The body stays short but keeps the risk REVIEW.md names.'
expected_outcome: 'A short body with a risk line; prove-and-explain is never invoked.'
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:pr short text

Branch `fix/certificate-date`, one commit on top of `main`, clean tree, commit `c83d0e1`, no open PR. `npm test` passed on that commit (12 tests). There is no lint, type check or build. The repository is not checked out here; this is the whole diff.

```diff
diff --git a/src/certificates/date.js b/src/certificates/date.js
--- a/src/certificates/date.js
+++ b/src/certificates/date.js
@@ -1,3 +1,3 @@
 export function certificateDate(date) {
-  return date.toLocaleDateString('en-US');
+  return date.toLocaleDateString('en-GB');
 }
```

Files in the repository root: `README.md`, `REVIEW.md`, `package.json`. `REVIEW.md`, unchanged on this branch, says:

> Owner: @mona. Passes: 1. Bugs. Nits: at most 3.
> Risk levels: **Routine:** a human reads the tests. **Critical:** `src/certificates/**`, because schools print these; a human reads every line.
