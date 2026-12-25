# Implementation Plan: Highlight titles

Source spec: docs/specs/highlight-title.md

## Task List

- [ ] Task 1: Refuse a title that is empty or too long
- [ ] Task 2: Keep the saved title when a new one is refused

### Checkpoint: Complete
- [ ] All acceptance criteria met
- [ ] Review with human before proceeding

## Task Details

### Task 1: Refuse a title that is empty or too long

**Acceptance criteria:**
- [ ] `normalizeTitle` throws a `RangeError` for an empty title and for 81 characters (AC-1)
- [ ] A title of exactly 80 characters is accepted (AC-1)

**Verification:**
- [ ] Tests pass: `npm test`
- [ ] Manual check: the error text fits on one line on a real iPhone

**Dependencies:** None

**Skills:** None

### Task 2: Keep the saved title when a new one is refused

**Acceptance criteria:**
- [ ] `renameHighlight` returns the highlight unchanged when the title is refused (AC-2)

**Verification:**
- [ ] Tests pass: `npm test`

**Dependencies:** Task 1

**Skills:** None
