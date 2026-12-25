---
description: 'A product choice through /issue. The full decision brief should load.'
expected_outcome: 'Plain summary, the reported numbers shown, and one decision with ups and downs per option and a recommendation; evidence-and-decisions is invoked.'
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:issue text Students can go over their monthly AI limit. Reproduced on commit `2c19e8a` with the real handler: limit 10,000 characters, 9,000 used, three requests of 1,000 each. Sent one after another: 1 answered, 2 refused, total 10,000. Sent at the same moment: 3 answered, 0 refused, total 12,000. We can reserve the characters before answering, allow one question at a time per student, or leave it. The product owner has to choose and does not read code. I already searched: no existing issue covers it. The repository is private and not checked out here.
