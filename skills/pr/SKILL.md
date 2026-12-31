---
name: pr
description: Open or update the pull request for this branch with a short, plain body, and bring in the full evidence package only when the change needs it. Add "short" to always keep it brief, "draft" to open it as a draft, "text" to get the body without publishing, "full" to force the evidence package, or "ar" to add a part in Egyptian Arabic.
disable-model-invocation: true
---

Turn the finished branch into a pull request a reviewer can understand without reading the code first. Typing `/pr` is the go-ahead to push this branch and open or update its PR. It is never a go-ahead to merge.

`$ARGUMENTS` may hold a base branch, an issue to close (`#42`), and any of these (`short` and `full` don't combine):

- **`short`**: write the short body and don't load `prove-and-explain`, whatever the change is.
- **`draft`**: open it as a draft.
- **`text`**: print the title and body, and publish nothing.
- **`full`**: use the evidence package whatever the size.
- **`ar`**: add a short part in Egyptian Arabic, with the glossary term in brackets. `en` leaves it out when it is on by default.

## Step 1 — Look before writing

1. **Branch and tree.** On the default branch, stop and offer to create a branch. With uncommitted changes, list them and ask whether they belong in this PR.
2. **Existing PR.** If this branch already has an open PR, update that one. Keep what a person wrote in its body; replace only what the new commits made untrue. If its PR was already merged, say so and ask before opening another.
3. **Base.** Use the base the user named, else the default branch. If this branch is built on another open PR, use that PR's branch as the base and say so in the body, so the diff shows only this change.
4. **The diff.** Read the commits and the full diff against that base. If it holds two unrelated changes, say so and offer to split it (`git-workflow-and-versioning`).
5. **Secrets.** Fetch the base, then scan every commit this push would publish, merges included, not only the final diff: a secret added and later removed is still in the history.

   ```bash
   git log origin/<base>..HEAD --cc --format=%h --name-only -i -G'password|passwd|passphrase|secret|token|credential|bearer |(api|access|account|auth|encryption|master|private|signing)[_-]?key|[_-](pass|pwd)"? *[:=]|-----BEGIN |://[^/ :]*:[^/ @]+@|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|gh[pousr]_|github_pat_|glpat-|npm_[A-Za-z0-9]{20}|SG\.[A-Za-z0-9_-]{16}|xox[abprs]-|hooks\.slack\.com/services/|(^|[^a-z])[rs]k[_-](live|test|proj|ant)[_-]|eyJ[A-Za-z0-9_-]{10}'
   ```

   It names commits and files, never values. Most hits are harmless words, so read the added lines of each one. An added `.env`, key or keystore file (`.pem`, `.p12`, `.jks`) needs the same look even when nothing matched. No output means the pattern found nothing, not that there is nothing. Stop only for a real secret value: push nothing, report the file and line without the value, and tell the user it has to come out of the history and be replaced. If the project has its own secret scanner, run that over the same commits too.
6. **Review guide.** When the repository has a root `REVIEW.md`, read its risk levels, in the base's version if this branch changes the file. A change it puts at its critical level is never small in Step 2.
7. **Repo map.** When `.engineering/ARCHITECTURE.md` exists, compare it with the diff. If the change adds, moves or removes an area, or changes an area's entry file or commands, the map is out of date:
   - Update only those parts, from the code, and keep what a person wrote. Commit it on its own before Step 3 (typing `/pr` covers that commit) and name it in the body.
   - With `short` or `text`, or in a repository the user doesn't own, don't edit it: tell the user in one line which part is out of date and suggest `/onboard map`.
   - A change inside an area that the map still describes correctly needs nothing.
8. **House rules.** Use the repository's PR template when it has one, and match the title style of its recent merged PRs.

## Step 2 — Does it need the evidence package?

| The change | What to do |
|---|---|
| **Small:** docs, comments, formatting, a rename, tests only, or a fix of about 30 lines or fewer inside one module. Easy to undo, and nobody has to decide anything | Write the short body below. Don't load `prove-and-explain` |
| **Everything else,** and always: auth, payments, data or schema, security, a public contract, CI or deploy settings, anything root `REVIEW.md` puts at its critical level, anything hard to undo, or an open decision | Invoke the agent-skills:prove-and-explain skill. It picks `focused` or `full` and writes the body |
| **`short` was given** | Write the short body. If the change would normally get the package, tell the user in one line what makes it risky, and keep the `Risk` line in the body so the reviewer knows too |

When unsure, use the package. Tell the user in one line which way it went and why. If `/ship-check`, `/fix` or `/feature` already wrote a body for the current `HEAD`, publish that one instead of writing a second. The exception is a `short` or `full` the user typed: it wins. If the existing body is the other kind, write the kind they asked for and take the facts from the existing one.

## Step 3 — Check, without repeating work

Reuse a check result from this session only when it ran on the current `HEAD` with a clean tree. Run the rest: the project's own tests, lint, type check and build, as far as the change can affect them (a docs-only change needs the docs checks, not the full suite). A failing check stops the PR: report it, and offer a draft that says what fails.

When the branch implements a plan or spec, also run the gate from "Keep the Boxes True" in agent-skills:planning-and-task-breakdown twice: `--changed origin/<base>` for every commit of the branch, then `<plan> --task <n>` for each task it covers, or `<plan> <spec>` when it finishes them. A task ticked over an open box, or a box dropped together with code, stops the PR until the file is right. A box open with its reason goes in the body as **NOT DONE**, and you offer a draft; one open without a reason gets its check run now, or its reason written. When the gate notes a box dropped in a commit of its own, name it in the body so the reviewer sees it. Exit `2` means no boxes: check the criteria by hand and say so. Exit `3` means the gate could not run: fix what it names, never skip it.

## Step 4 — The short body

```markdown
## What and why
<2–3 plain sentences: what was wrong or missing, and what is different now.>

## See it
<One item, when it makes the change clearer: a before/after screenshot for anything visible, or a two-row before/after table. Otherwise leave this section out.>

## Checked on `<short-sha>`
- `<command>` → **PASS** (<result>)
- <anything not run> → **NOT RUN** (<reason>)
- <any plan or spec box still open> → **NOT DONE** (<reason>)

**Risk:** <only with `short` on a risky change: what it touches, and that the full evidence was skipped on request.>

Closes #<issue>
```

**Risky orderings.** When the change alters how locks, expiry, retries, queues or repeated or out-of-order webhooks work, or lets concurrent requests write the same record or spend the same balance or quota, add one line, in a short body too: the ordering of events that could break it, and a suggested check (a parallel test, or `/model-check` when there are too many orderings to write by hand). Suggest it; don't require it.

Write for someone who has not seen the code: short sentences, no unexplained terms. If a question for the reviewer comes up while writing, the change is no longer small: go back to Step 2, which gives the question ups, downs and a recommendation. With `short`, stay here and add the question as a `Decision` block, in the format of the `/issue` command's short body: one line per option with its up and down, then the recommendation.

**Arabic part.** With `ar`, or when the user's or the project's instructions ask for Arabic, follow the [Egyptian Arabic part](references/shared/egyptian-arabic-part.md) for a short or an evidence body, including one another command already wrote. Otherwise don't load it.

## Step 5 — Publish and look at the result

1. Push the branch. Publish any images as in [Publishing evidence images](references/shared/knowledge-map.md#publishing-evidence-images), never on this branch.
2. Open or update the PR, then read it back from the host:
   - **Merges cleanly?** If it conflicts with its base, say which files, and offer to resolve it.
   - **Collides with another open PR?** Compare changed files. Name the PR and the shared files, and suggest which should merge first.
   - **Images and links open?**
   - **CI state?** Tell a real failure from checks that never started (for example, a spending limit).
3. Report what the host shows, not what you expect it to show.

## Output

```markdown
**PR:** <link> — <opened | updated>, into `<base>`
**Body:** short | short (requested) | evidence `focused` | evidence `full` — <one-line reason>
**Arabic part:** <added, only when it was asked for>
**Checks:** <passed> passed, <not run, with reason>
**Merge state:** clean | conflicts in <files> — <overlap with other open PRs, or "no overlap">
**Repo map:** <updated: which part | out of date: which part, run `/onboard map`; leave this line out otherwise>
**Needs you:** <decisions with the recommended option, or "nothing">
```

## Rules

1. `/pr` never merges, never approves a decision for a person, and never force-pushes a branch someone else may be using.
2. One PR per branch: update the open one, don't open a second.
3. Size alone never makes a change small: a one-line auth fix still gets the evidence package, unless the user typed `short`.
4. No result goes in the body unless it ran on the commit being reviewed.
