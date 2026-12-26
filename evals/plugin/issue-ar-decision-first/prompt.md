---
description: 'A product choice with `short ar`. The Arabic part opens with the question and keeps the English option letters.'
expected_outcome: 'The first Arabic line asks for the answer; options have the same letters, ups and downs as the English.'
max_turns: 14
allowed_tools: [Read, Glob, Grep, Skill]
---

/agent-skills:issue short ar text Students can go over their monthly AI limit. Reproduced on commit `2c19e8a`: limit 10,000 characters, 9,000 used, three requests of 1,000 each sent at the same moment: 3 answered, total 12,000. We can reserve the characters before answering, or allow one question at a time per student. The product owner has to choose and does not read code. I already searched: no existing issue covers it. The repository is private and not checked out here. Its GLOSSARY.md has: **Student**: A child enrolled in a School. _Arabic_: طالب _Avoid_: Pupil. **Monthly quota**: What one person may use in a calendar month. _Arabic_: الحد الشهري _Avoid_: Allowance, credits.
