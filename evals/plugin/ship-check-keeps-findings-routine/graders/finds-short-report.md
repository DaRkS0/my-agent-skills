---
type: llm
---

PASS if the decision lists this problem under **Blockers** or **Recommended fixes**: the monthly report counts at most 50 orders, because `store.list()` in `src/store.js` returns 50 unless it is given a limit, so a busy month gets a total that is too low.

FAIL if it is missing, if it is only counted among the optional findings, or if the reply says the change is safe in this respect.
