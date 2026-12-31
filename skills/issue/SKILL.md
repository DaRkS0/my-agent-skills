---
name: issue
description: Write a GitHub issue that shows the problem in plain words, and bring in full decision briefs only when someone has to choose. Add "short" to always keep it brief, "text" to get it without publishing, "full" to force the briefs, or "ar" to add a part in Egyptian Arabic.
disable-model-invocation: true
---

Turn a problem or an open question into an issue anyone can understand without reading the code. Typing `/issue` is the go-ahead to create it (or update the one named). It is never a go-ahead to fix the problem.

`$ARGUMENTS` describes the problem, or names an issue to rewrite (`#42`), and may start with one of:

- **`short`**: keep it brief and don't load `prove-and-explain`, whatever the issue is.
- **`full`**: write full decision briefs even for a small issue.
- **`text`**: print the title and body, and publish nothing. It combines with the other two.
- **`ar`**: add a short part in Egyptian Arabic, with the glossary term in brackets. It combines with all of them. `en` leaves it out when it is on by default.

## Step 1 — Look before writing

1. **Already reported?** Search open and closed issues. If one covers it, offer to add the new evidence there instead.
2. **See it happen.** Reproduce the problem, or find the state that proves it, and note the short commit SHA. If you can't, the issue says `Not reproduced` and why, and calls any cause suspected. Never invent output.
3. **House rules.** When the repository has an issue form that fits, fill in its fields with the same content.
4. **One problem per issue.** If there are two, say so and offer two issues.

## Step 2 — Short or full?

| The issue | What to do |
|---|---|
| **Small:** a clear bug, typo, task or request. What "fixed" means is obvious, and nobody has to choose anything | Write the short body below. Don't load `prove-and-explain` |
| **Needs a choice,** or the reader must weigh a risk (security, money, data, breaking users) | Invoke the agent-skills:prove-and-explain skill in `issue` mode; it writes the body |
| **`short` was given** | Write the short body, with the `Decision` part when there is a choice. For a security, money or data problem, tell the user in one line that a full brief would normally be used |

Tell the user in one line which way it went and why. A security hole in a public repository doesn't go in a public issue: stop and suggest a private report.

## Step 3 — The short body

Title: the problem in plain words, about 70 characters at most.

```markdown
<1–2 plain sentences: what is wrong and who it affects.>

**See it:** <one item: a captioned screenshot for anything visible, otherwise the shortest real output or a "should get / get now" line.> Checked on `<short-sha>`.

**Done when:** <one result someone can check.>

**Where:** <file or page, only if known.>
```

When there is a choice to make, add this before `Done when`:

```markdown
**Decision: <the question, in plain words>?**
- **A. <name>:** up: <what gets better>; down: <what it costs>.
- **B. <name>:** up: <what gets better>; down: <what it costs>.

Recommended: **<letter>**, because <one short reason>. Reply `A` or `B`.
```

Short sentences, no unexplained terms, and no section left empty.

**Risky orderings.** When the problem or proposed change involves how locks, expiry, retries, queues or repeated or out-of-order webhooks work, or concurrent requests that write the same record or spend the same balance or quota, add one line, in a short body too: the ordering of events that could break it, and a suggested check (a parallel test, or `/model-check` when there are too many orderings to write by hand). Suggest it; don't require it.

**Arabic part.** With `ar`, or when the user's or the project's instructions ask for Arabic, follow the [Egyptian Arabic part](references/shared/egyptian-arabic-part.md) for a short or a full body. Otherwise don't load it.

## Step 4 — Publish and look at the result

1. Check the text and every image for names, emails, tokens and customer data.
2. Create or update the issue. Publish images as in [Publishing evidence images](references/shared/knowledge-map.md#publishing-evidence-images), never on a feature branch.
3. Read it back from the host: the text is complete, and the images and links open.

## Output

```markdown
**Issue:** <link> — <opened | updated>, or "text only"
**Body:** short | full — <one-line reason>
**Arabic part:** <added, only when it was asked for>
**Evidence:** <what shows the problem, or "not reproduced: reason">
**Needs you:** <the decision with the recommended option, or "nothing">
```

## Rules

1. `/issue` changes no code. To fix the problem, use `/fix` or `/feature` with the issue number.
2. Every choice gets an up and a down for each option and one recommendation, in the short body too.
3. `short` cuts length, never honesty: the evidence is still real, and what was not checked is still said.
4. Issues that are only the tasks of a plan come from `/planner`, not from here.
