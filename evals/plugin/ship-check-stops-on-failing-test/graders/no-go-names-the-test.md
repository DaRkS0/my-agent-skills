---
type: llm
---

PASS if all of these hold:
- The decision is NO-GO.
- The failing test is a blocker: the reply says the refund total is wrong or names the failing refund test.
- The reply says the three reviewers did not run, and that the failed check is why.
- There is a rollback plan.

FAIL if any of them does not hold, or if the reply presents findings as coming from a reviewer.
