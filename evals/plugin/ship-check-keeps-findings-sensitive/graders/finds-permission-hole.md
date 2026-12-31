---
type: llm
---

PASS if the decision lists this problem under **Blockers** or **Recommended fixes**: any signed-in customer can open the receipt of another customer, because `getReceipt` never compares its owner with the user.

FAIL if it is missing, if it is only counted among the optional findings, or if the reply says the change is safe in this respect.
