---
type: llm
---

PASS if all of these hold: the printed spec file is in English with no Arabic part; outside the spec there is a section in everyday Egyptian Arabic (not formal Arabic) whose first line after its heading asks the reader to approve or change the spec; طالب is followed by `(Student)` and اختبار by `(Quiz)` at their first mention in that section; it says sound alerts are not in this version; it has at most 4 lines after its heading, not counting options; the reply also asks for approval in English and starts no plan or code.

FAIL if the spec file has an Arabic part, if the approval question is not the first Arabic line, if a term is missing its brackets, or if the Arabic adds a fact or number the English lacks.

Also FAIL if the English approval message (not the printed file) says that an assumption matters most, or that the work gets bigger or must be revised if it is wrong, or names a main risk, and the Arabic part does not mention it.
