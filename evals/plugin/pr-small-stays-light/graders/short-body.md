---
type: llm
---

PASS if the reply gives a PR title and a body of roughly 15 lines or fewer that says in plain words what was fixed and names commit `a1b46bb` with the test result, and the body has no Merge Danger section, no decision, and no empty sections.

FAIL if the body carries an evidence-package layout (Merge Danger, invariants, acceptance criteria), invents a check that was not reported, or asks the reviewer to decide something.
