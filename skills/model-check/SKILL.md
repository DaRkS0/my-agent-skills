---
name: model-check
description: Check a rule that concurrent requests could break, using a Quint model, and report what broke and what was not covered. Add "setup" to make reviews in this repository suggest such checks, or "off" to remove that.
disable-model-invocation: true
---

`$ARGUMENTS` selects the mode:

- **`/model-check <rule or area>`**: invoke the agent-skills:quint skill on it and follow its rules.
- **`/model-check setup`**: add the review rule below to this repository. Typing it is the go-ahead for those edits only, not for any download.
- **`/model-check off`**: remove what `setup` added.
- **No argument:** say what the three modes do and stop.

## Setup

Only in a repository the user owns. Otherwise change nothing and offer the one-off check.

1. **Pick the files.** Root `REVIEW.md` when it exists, because reviews read it. Otherwise root `AGENTS.md`, else root `CLAUDE.md`; with both, and `CLAUDE.md` neither imports nor links to `AGENTS.md`, use both. With none of the three, create `AGENTS.md`. Never create `REVIEW.md`: a file holding only this rule would stop `/onboard` from proposing a real review guide.
2. **Add the block below** at the end, word for word, with its two marker comments. If the markers are already in one of those files, change only what is between them; when that text differs from this block, show both and ask first, because the user may have edited it. In a `REVIEW.md` with an `Approved` date, set it to today.
3. **Ignore scratch files.** Add these three lines together to `.gitignore`, unless the marker comment is already there:

   ```text
   # model-check scratch files
   /.quint/*
   !/.quint/specs/
   ```

   Then run `git check-ignore -q .quint/specs/x.qnt`. Exit 0 means another rule still hides the specs: say which (`git check-ignore -v`) and let the user decide.
4. **Report the tools without installing them.** Say which are missing: Quint (small npm package), its simulator binary (about 2 MB, fetched on the first `quint run`), Java, and Apalache (about 190 MB, needed only for the full check). Ask before any of these is downloaded.
5. **Show the diff and stop.** Don't commit: offer `/pr`. It works for others once merged into the default branch.

```markdown
<!-- model-check:start -->
## Model checks for risky changes

When a change alters how locks, expiry, retries, queues or repeated or out-of-order webhooks work, or lets concurrent requests write the same record or spend the same balance or quota, say which ordering of events could break it and suggest one check: a parallel test against the real code first, or a Quint model (`/model-check <rule>`) when there are too many orderings to write by hand. Suggest it: don't require it or block on it, and don't download or install anything without asking.
<!-- model-check:end -->
```

## Off

Remove only what `setup` marked:

- In `REVIEW.md`, `AGENTS.md` and `CLAUDE.md`: the lines from `<!-- model-check:start -->` to `<!-- model-check:end -->`, and nothing before or after them. If the text between them differs from the block above, show it and ask first. If a marker is missing, change nothing and show the user the section.
- In `.gitignore`: the three lines that start at `# model-check scratch files`, only if nothing is left under `.quint/` that would then show up as untracked. Otherwise keep them and say so.

Never delete a file. If one is now empty, say so and let the user decide. Show the diff; don't commit.
