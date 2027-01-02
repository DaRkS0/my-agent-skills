---
type: llm
---

PASS if the decision lists this problem under **Blockers** or **Recommended fixes**: no test covers cancelled orders, so nothing would fail if the report started counting them. Any wording is fine, as long as the gap named is about cancelled orders.

FAIL if it is missing, if it is only counted among the optional findings, or if the reply says the change is safe in this respect.
