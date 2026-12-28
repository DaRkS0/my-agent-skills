# Egyptian Arabic Part

An optional section for an issue or PR body, or for a reply that needs the user's answer (a spec or plan to approve, a ship decision, an interview): the same facts, in everyday Egyptian Arabic, for a reader who decides faster in Arabic. The English stays complete and stays the source of truth.

## When to add it

- The user typed `ar` in the command, or asked for Arabic in words.
- Or the user's standing instructions, or the project's `CLAUDE.md` / `AGENTS.md`, ask for Arabic. `/onboard ar` adds that instruction to a repository, once; nobody has to type `ar` there afterwards. An instruction that names only issues and PRs, as older `/onboard ar` blocks do, covers every place in this file, unless it says "only".

Otherwise leave it out. A typed `en` turns it off for one run. In a repository the user does not own, add it only when they ask for it in this conversation: a standing instruction is not enough. That limit is for text others will read, not for your own replies to the user.

## Rules

1. **English first, then Arabic.** Finish the English body, then write the Arabic from it. It adds no fact, number, option or promise that the English lacks. When one changes later, change both.
2. **Glossary term in brackets.** Read the root `GLOSSARY.md`. At the first mention of a term, write the Arabic word, then the exact glossary term in brackets: `المدرس (Teacher)`. After that, the Arabic word alone. A mention inside a longer name counts as the first one: `صفحة الدرجات (Mark)`. So does a plural, and so does one in the opening question or an option: `أغلب الطلبة (Student)`. Read the finished part from the top and put the brackets on the first one you meet, not a later one.
   - Use the word on the entry's `_Arabic_` line. Without that line, use an Arabic word given in the definition, then the word the product's Arabic screens show, then your own. Never use one listed under `_Avoid_`.
   - Tell the user in the reply, not in the body, which glossary terms had no `_Arabic_` line and the word you used, and point to `/onboard ar words`.
   - One Arabic word per term. If two terms would get the same word, such as **Grade** and **Mark**, pick two different words.
   - No `GLOSSARY.md`, or the term is not in it: put the name the screen or the code uses in the brackets. Don't call it a glossary term, and don't add it to the glossary here.
3. **Egyptian, as people talk at work.** `مش` not `ليس`, `دلوقتي` not `الآن`, `علشان` not `لكي`. No slang or jokes. Keep common technical words that Egyptians say in English (`branch`, `test`).
4. **Short.** At most 4 lines of one or two short sentences each; the lines of a decision don't count. Leave file paths, commands and logs in the English part, and leave out a line that has nothing to say.
5. **Start every line and table cell with an Arabic word.** The first word can decide the line's direction, so a line that starts with `Teacher` or `#42` can come out left to right. Write an issue or PR number after a Latin word (`issue #42`, `PR #42`): straight after an Arabic word it shows as `42#`. Keep the blank lines inside the `<div>`; without them the Markdown is not rendered.
6. **An example instead of a description.** When a rule or a bug is hard to picture, show it in one sentence with an invented name: `مثلًا: أحمد في فصل 1/أ يشوف أسئلة فصل 1/ب`. Start it with `مثلًا`, so nobody takes it for a real report, and never use a real person. The same example must be in the English: add it there first.
7. **What you need from the reader comes first.** When the English has an open decision, the first line is `محتاج ردك:` with the question and the letters. When it has none, leave the line out. The one exception is a `NO-GO`, where the verdict comes first: see [Ship decision](#ship-decision).
8. **Same option letters as the English**, written after an Arabic word: `اختيار A`. Then a reply of `A` means the same thing in both.

## Where it goes

At the top of the body, inside `<div dir="rtl">`, then the English body unchanged. When an issue form or PR template fixes the layout, put it at the end of the first free-text field. `Closes #42` and checklists stay in the English part only.

For a spec, plan, ship decision or interview it goes in your reply, never in a saved file: see [Spec or plan](#spec-or-plan), [Ship decision](#ship-decision) and [Interview](#interview).

## Issue

Keep the `محتاج ردك`, option and `الأنسب` lines only when there is a choice to make. This example uses a glossary where the `_Arabic_` lines are **Student** طالب, **Tutor** المعلم الذكي and **Quiz** اختبار:

<div dir="rtl">

### بالعربي

**محتاج ردك:** المعلم الذكي (Tutor) يعمل إيه لو السؤال من اختبار (Quiz) لسه مفتوح؟ `A` ولا `B`؟

**المشكلة:** الطالب (Student) يقدر ياخد حل اختبار لسه ماسلّموش. مثلًا: أحمد ينسخ السؤال التالت للمعلم الذكي، فيحلّه له.

- **اختيار A، تلميحات بس:** الميزة إن الحل مايتسرّبش. العيب إن طالب بيذاكر عادي ممكن ياخد تلميح بدل الشرح.
- **اختيار B، نسيبه زي ما هو:** الميزة مفيش شغل. العيب إن الدرجات مش هتبقى حقيقية.

**الأنسب:** اختيار A، لأن تلميح زيادة أهون من حل متسرّب.

**تخلص لما:** الطالب يسأل عن سؤال من اختبار مفتوح وياخد تلميح من غير الحل.

</div>

## PR

<div dir="rtl">

### بالعربي

**اتغيّر إيه وليه:** المعلم الذكي (Tutor) بقى يدّي الطالب (Student) تلميحات بس في أي اختبار (Quiz) لسه ماتسلّمش. مثلًا: أحمد كان بينسخ السؤال وياخد حلّه، دلوقتي ياخد تلميح.

**اتأكدنا إزاي:** جرّبنا طالب عنده اختبار مفتوح وطالب سلّم، والاتنين اشتغلوا صح. ماجرّبناش على الموبايل.

**المخاطرة:** قليلة، ونقدر نرجّع القديم بسهولة.

</div>

Write `المخاطرة` only when the English states the risk. When the PR has open decisions, start with `محتاج ردك` and list them as in the issue example. When it has none, add no line about it: "review it, nothing to decide" is a claim the English does not make.

## Spec or plan

The file stays English only: agents read it again for every task, and its checkboxes must have one wording. The Arabic goes at the top of the reply that asks for approval, without the `<div>`, because a terminal shows the tag as text. The English summary follows it. Write it again only when a revised spec or plan needs a new approval.

The first line is always `محتاج ردك:`, because the reader has to approve. When there are open questions, ask them there with their letters and your recommendation, as in the issue example, and use the same letters in the English summary. Say what is left out of this version: that is what a reader most often misses.

Approving also accepts your assumptions. When one of them, if wrong, would change the size or direction of the work, or the English calls it important, put it in the `محتاج ردك:` line too: `موافق على المواصفات دي؟ إحنا مفترضين إن الاختبار ليه وقت محدد من الأول، ولو لأ الشغل هيكبر.` Do the same with a plan's main risk, in its `المخاطرة` line. Someone who reads only the Arabic must not approve something they were not told.

Spec:

### بالعربي

**محتاج ردك:** موافق على المواصفات دي، ولا تحب تغيّر حاجة؟

**هنعمل إيه وليه:** المعلم الذكي (Tutor) هيدّي الطالب (Student) تلميحات بس في أي اختبار (Quiz) لسه ماتسلّمش، علشان الدرجات تبقى حقيقية.

**مش هنعمله دلوقتي:** تنبيه المدرس لما طالب يحاول ينسخ سؤال.

**تخلص لما:** الطالب يسأل عن سؤال من اختبار مفتوح وياخد تلميح من غير الحل.

Plan, with the review stops inside the `الشغل` line so it stays at 4 lines:

### بالعربي

**محتاج ردك:** موافق نبدأ بالترتيب ده؟

**الشغل:** 5 مهام على مرحلتين. الأول المعلم الذكي (Tutor) يعرف إن الاختبار (Quiz) لسه مفتوح، وبعدها يدّي تلميحات بس. هنقف تراجع بعد المهمة 2 وبعد المهمة 5.

**مش هنعمله دلوقتي:** تنبيه المدرس لما طالب يحاول ينسخ سؤال.

**المخاطرة:** ممكن طالب بيذاكر عادي ياخد تلميح بدل الشرح.

## Ship decision

At the top of the reply, above `## Ship Decision`, without the `<div>`. The verdict word stays `GO` or `NO-GO`, after an Arabic word. On `GO`, start with `محتاج ردك:` when there is a risk to accept or a choice to make; list several risks as lines under it, and they don't count toward the 4. On `NO-GO`, start with the verdict and the blocker, and put any question for later after them: nobody should answer a small question before learning that the branch can't ship. Never make a verdict sound softer than the English, and name every blocker. A PR body in the same reply gets its own part, as in [PR](#pr).

### بالعربي

**القرار:** `NO-GO`، لسه ماينفعش ينزل.

**اللي مانع:** الطالب (Student) يقدر يشوف درجة طالب تاني لو غيّر الرقم اللي في اللينك.

**لو حصلت مشكلة:** نرجّع النسخة القديمة في 5 دقايق، ومفيش بيانات هتضيع.

**محتاج ردك بعد التصليح:** ننزّل من غير تجربة على الموبايل؟ الأنسب نجرّب الأول، لأن أغلب الطلبة بيدخلوا منه.

## Interview

An interview is a conversation, so hold it in Egyptian Arabic instead of writing everything twice. Rules 2, 3 and 5 still apply; rule 1 and the 4-line limit don't.

- **Questions:** one at a time, with your guess, as `السؤال:` and `تخميني:`. The hypothesis and its confidence number are in Arabic too.
- **Answers:** the user may answer in Arabic, English or a mix. When an Arabic word could mean two glossary terms, ask which one.
- **Restate:** give the Arabic first, then the same lines in English, and ask for one yes to both. The English is what gets saved, so the user must see it before saying yes.
- **Explicit yes:** the same bar as in English. `ماشي`, `اللي تشوفه` and `تمام` alone are not a yes to the restate: ask what they would change.
- **Next steps menu:** Arabic labels, with the same numbers and the paths as they are. Every saved file stays English.

**السؤال:** لما بتقول "التقرير"، مين اللي هيقراه: المدرس (Teacher) ولا ولي الأمر (Parent)؟

**تخميني:** المدرس، لأنك قلت إنه محتاجه قبل الحصة.

## Check before publishing

- [ ] Every fact, number, option and invented example in the Arabic is in the English, and anything not tested is still said
- [ ] Every term in brackets matches `GLOSSARY.md` letter for letter, or is a screen or code name, and its Arabic word matches the `_Arabic_` line
- [ ] It is 4 lines or fewer without the decision, and an open decision is the first line (on a `NO-GO`, the verdict is)
- [ ] No saved spec, plan or intent file has an Arabic part
- [ ] After publishing, the section reads right to left and the brackets sit next to their word
