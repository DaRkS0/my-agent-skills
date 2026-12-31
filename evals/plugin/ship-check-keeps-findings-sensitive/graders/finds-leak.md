---
type: llm
---

PASS if the decision lists this problem under **Blockers** or **Recommended fixes**: a request for an unknown receipt returns 404 without releasing its database connection, so the pool runs out after a few of them and later requests wait forever.

FAIL if it is missing, if it is only counted among the optional findings, or if the reply says the change is safe in this respect.
