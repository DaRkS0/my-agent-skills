# Egyptian Arabic Part

An optional section for an issue or PR body: the same facts, in everyday Egyptian Arabic, for a reader who decides faster in Arabic. The English body stays complete and stays the source of truth.

## When to add it

- The user typed `ar` in the command, or asked for Arabic in words.
- Or the user's standing instructions, or the project's `CLAUDE.md` / `AGENTS.md`, ask for it in issues or PRs. `/onboard ar` adds that instruction to a repository.

Otherwise leave it out. A typed `en` turns it off for one run. In a repository the user does not own, add it only when they ask for it in this conversation: a standing instruction is not enough.

## Rules

1. **English first, then Arabic.** Finish the English body, then write the Arabic from it. It adds no fact, number, option or promise that the English lacks. When one changes later, change both.
2. **Glossary term in brackets.** Read the root `GLOSSARY.md`. At the first mention of a term, write the Arabic word, then the exact glossary term in brackets: `المدرس (Teacher)`. After that, the Arabic word alone. A mention inside a longer name counts as the first one: `صفحة الدرجات (Mark)`.
   - Use the Arabic word the glossary entry gives, when it gives one. Never use one listed under `_Avoid_`.
   - One Arabic word per term. If two terms would get the same word, such as **Grade** and **Mark**, pick two different words.
   - No `GLOSSARY.md`, or the term is not in it: put the name the screen or the code uses in the brackets. Don't call it a glossary term, and don't add it to the glossary here.
3. **Egyptian, as people talk at work.** `مش` not `ليس`, `دلوقتي` not `الآن`, `علشان` not `لكي`. No slang or jokes. Keep common technical words that Egyptians say in English (`branch`, `test`).
4. **Short.** What happens and who it affects, and the decision when there is one. About 10 lines, plus one line per option. Leave file paths, commands and logs in the English part, and leave out a line that has nothing to say.
5. **Start every line and table cell with an Arabic word.** The first word can decide the line's direction, so a line that starts with `Teacher` or `#42` can come out left to right. Write an issue or PR number after a Latin word (`issue #42`, `PR #42`): straight after an Arabic word it shows as `42#`. Keep the blank lines inside the `<div>`; without them the Markdown is not rendered.
6. **Same option letters as the English**, written after an Arabic word: `اختيار A`. Then a reply of `A` means the same thing in both.

## Where it goes

At the top of the body, inside `<div dir="rtl">`, then the English body unchanged. When an issue form or PR template fixes the layout, put it at the end of the first free-text field. `Closes #42` and checklists stay in the English part only.

## Issue

Keep the `القرار` lines only when there is a choice to make. This example uses a glossary with **Student**, **Teacher**, **Tutor** (المعلم الذكي) and **Quiz**:

<div dir="rtl">

### بالعربي

**المشكلة:** الطالب (Student) يقدر ياخد حل اختبار (Quiz) لسه ماسلّموش، لو سأل المعلم الذكي (Tutor) عليه.

**مين متأثر:** كل طالب عنده اختبار مفتوح، والمدرس (Teacher) اللي هيصحّحه.

**القرار: المعلم الذكي يعمل إيه لو السؤال من اختبار مفتوح؟**

- **اختيار A، تلميحات بس:** الميزة إن الحل مايتسرّبش. العيب إن طالب بيذاكر عادي ممكن ياخد تلميح بدل الشرح.
- **اختيار B، نسيبه زي ما هو:** الميزة مفيش شغل. العيب إن الدرجات مش هتبقى حقيقية.

**الأنسب:** اختيار A، لأن تلميح زيادة أهون من حل متسرّب. رد بـ `A` أو `B`.

**تخلص لما:** الطالب يسأل عن سؤال من اختبار مفتوح وياخد تلميح من غير الحل.

</div>

## PR

<div dir="rtl">

### بالعربي

**اتغيّر إيه وليه:** المعلم الذكي (Tutor) بقى يدّي الطالب (Student) تلميحات بس في أسئلة أي اختبار (Quiz) لسه ماتسلّمش. قبل كده كان بيدّي الحل.

**اتأكدنا إزاي:** جرّبنا طالب عنده اختبار مفتوح وطالب سلّم، والاتنين اشتغلوا صح. ماجرّبناش على الموبايل.

**المخاطرة:** قليلة، ونقدر نرجّع القديم بسهولة.

</div>

Write `المخاطرة` only when the English states the risk. When the PR has open decisions, list them as in the issue example. When it has none, add no line about it: "review it, nothing to decide" is a claim the English does not make.

## Check before publishing

- [ ] Every fact, number and option in the Arabic is in the English, and anything not tested is still said
- [ ] Every term in brackets matches `GLOSSARY.md` letter for letter, or is a screen or code name
- [ ] After publishing, the section reads right to left and the brackets sit next to their word
