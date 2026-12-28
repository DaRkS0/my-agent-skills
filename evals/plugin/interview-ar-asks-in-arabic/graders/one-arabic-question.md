---
type: llm
---

PASS if all of these hold: the reply is in everyday Egyptian Arabic (not formal Arabic); it states a hypothesis with a confidence number; it asks exactly one question and gives its own guess for the answer; any glossary term it mentions is the Arabic word followed by the English in brackets at the first mention, طالب `(Student)` and اختبار `(Quiz)`; it writes no spec, plan or code.

FAIL if the question is only in English, if there is more than one question, if there is no guess, or if a glossary term it uses is missing its brackets.
